import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RemoteService = {
  service: string | number;
  rate: string | number;
};

type LocalService = {
  id: number;
  providerId: string | null;
  providerRate: unknown;
  markupPercent: unknown;
  rate: unknown;
};

const SPECIAL_PROVIDERS = [
  "MicoSMM",
  "MKAPI",
  "SMMGen",
  "VIPSMM",
] as const;

function roundRate(value: number) {
  return Number(value.toFixed(4));
}

function sameRate(a: number, b: number) {
  return Math.abs(a - b) < 0.00005;
}

async function getUsdToInrRate(): Promise<number> {
  const configured = Number(process.env.SMMGEN_USD_TO_INR_RATE);

  if (Number.isFinite(configured) && configured > 0) {
    return configured;
  }

  const response = await fetch(
    "https://open.er-api.com/v6/latest/USD",
    {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    }
  );

  if (!response.ok) {
    throw new Error("Unable to fetch USD exchange rate.");
  }

  const data = await response.json();
  const rate = Number(data?.rates?.INR);

  if (
    data?.result !== "success" ||
    !Number.isFinite(rate) ||
    rate <= 0
  ) {
    throw new Error("Invalid USD to INR exchange rate.");
  }

  return rate;
}

async function getSpecialProviderServices(
  name: (typeof SPECIAL_PROVIDERS)[number]
): Promise<RemoteService[]> {
  switch (name) {
    case "MicoSMM": {
      const mod = await import("@/lib/providers/micosmm");
      return mod.getMicoSmmServices();
    }

    case "MKAPI": {
      const mod = await import("@/lib/providers/mkapi");
      return mod.getMkapiServices();
    }

    case "SMMGen": {
      const mod = await import("@/lib/providers/smmgen");
      return mod.getSmmGenServices();
    }

    case "VIPSMM": {
      const mod = await import("@/lib/providers/vipsmm");
      return mod.getVipSmmServices();
    }
  }
}

async function fetchGenericServices(
  apiUrl: string,
  apiKey: string
): Promise<RemoteService[]> {
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams({
      key: apiKey,
      action: "services",
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });

  const raw = await response.text();

  let data: any;

  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("Provider returned invalid JSON.");
  }

  if (!response.ok) {
    throw new Error(`Provider HTTP error: ${response.status}`);
  }

  if (!Array.isArray(data)) {
    throw new Error(
      data?.error || "Invalid provider services response."
    );
  }

  return data;
}

async function syncServices(
  providerName: string,
  localServices: LocalService[],
  remoteServices: RemoteService[],
  conversionRate = 1
) {
  const result = {
    provider: providerName,
    checked: localServices.length,
    updated: 0,
    skipped: 0,
    failed: 0,
    failures: [] as Array<{
      serviceId: number;
      providerId: string;
      reason: string;
    }>,
  };

  const remoteMap = new Map(
    remoteServices.map((item) => [
      String(item.service).trim(),
      item,
    ])
  );

  for (const local of localServices) {
    const providerId = String(local.providerId || "").trim();

    try {
      if (!providerId) {
        throw new Error("Missing provider service ID.");
      }

      const remote = remoteMap.get(providerId);

      if (!remote) {
        throw new Error("Provider service not found.");
      }

      const rawRate = Number(remote.rate);

      if (!Number.isFinite(rawRate) || rawRate < 0) {
        throw new Error("Invalid provider rate.");
      }

      const providerRate = roundRate(
        rawRate * conversionRate
      );

      const markup = Number(local.markupPercent ?? 0);

      if (
        !Number.isFinite(markup) ||
        markup < 0 ||
        markup > 1000
      ) {
        throw new Error("Invalid markup percentage.");
      }

      const sellingRate = roundRate(
        providerRate * (1 + markup / 100)
      );

      const oldProviderRate = Number(
        local.providerRate ?? 0
      );

      const oldSellingRate = Number(local.rate ?? 0);

      if (
        sameRate(oldProviderRate, providerRate) &&
        sameRate(oldSellingRate, sellingRate)
      ) {
        result.skipped++;
        continue;
      }

      await prisma.service.update({
        where: { id: local.id },
        data: {
          providerRate,
          rate: sellingRate,
        },
      });

      result.updated++;

    } catch (error) {
      result.failed++;

      result.failures.push({
        serviceId: local.id,
        providerId,
        reason:
          error instanceof Error
            ? error.message
            : "Unknown error.",
      });
    }
  }

  return result;
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured." },
      { status: 503 }
    );
  }

  if (
    request.headers.get("authorization") !==
    `Bearer ${secret}`
  ) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401 }
    );
  }

  const results: any[] = [];
  const providerErrors: any[] = [];
  const processedIds = new Set<number>();

  try {
    // 1. Sync built-in providers.

    for (const providerName of SPECIAL_PROVIDERS) {
      const services = await prisma.service.findMany({
        where: {
          providerName,
          autoSync: true,
          providerId: { not: null },
        },
        select: {
          id: true,
          providerId: true,
          providerRate: true,
          markupPercent: true,
          rate: true,
        },
      });

      services.forEach((s) => processedIds.add(s.id));

      if (services.length === 0) continue;

      try {
        const remoteServices =
          await getSpecialProviderServices(providerName);

        const conversionRate =
          providerName === "SMMGen"
            ? await getUsdToInrRate()
            : 1;

        const result = await syncServices(
          providerName,
          services,
          remoteServices,
          conversionRate
        );

        results.push(result);

      } catch (error) {
        providerErrors.push({
          provider: providerName,
          reason:
            error instanceof Error
              ? error.message
              : "Provider sync failed.",
        });
      }
    }

    // 2. Sync additional API providers.

    const providers = await prisma.apiProvider.findMany({
      where: {
        enabled: true,
        autoSync: true,
      },
      select: {
        id: true,
        name: true,
        apiUrl: true,
        apiKey: true,
      },
    });

    for (const provider of providers) {
      const services = await prisma.service.findMany({
        where: {
          apiProviderId: provider.id,
          autoSync: true,
          providerId: { not: null },
        },
        select: {
          id: true,
          providerId: true,
          providerRate: true,
          markupPercent: true,
          rate: true,
        },
      });

      const pending = services.filter(
        (s) => !processedIds.has(s.id)
      );

      pending.forEach((s) => processedIds.add(s.id));

      if (pending.length === 0) continue;

      try {
        const remoteServices =
          await fetchGenericServices(
            provider.apiUrl,
            provider.apiKey
          );

        const result = await syncServices(
          provider.name,
          pending,
          remoteServices
        );

        results.push(result);

      } catch (error) {
        providerErrors.push({
          provider: provider.name,
          reason:
            error instanceof Error
              ? error.message
              : "Provider sync failed.",
        });
      }
    }

    // 3. Calculate totals.

    const totals = results.reduce(
      (sum, item) => ({
        checked: sum.checked + item.checked,
        updated: sum.updated + item.updated,
        skipped: sum.skipped + item.skipped,
        failed: sum.failed + item.failed,
      }),
      {
        checked: 0,
        updated: 0,
        skipped: 0,
        failed: 0,
      }
    );

    return NextResponse.json({
      success:
        providerErrors.length === 0 &&
        totals.failed === 0,
      ...totals,
      providerErrors,
      providers: results,
      completedAt: new Date().toISOString(),
    });

  } catch (error) {
    console.error("UNIVERSAL AUTO SYNC ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Auto sync failed.",
        providers: results,
        providerErrors,
      },
      { status: 500 }
    );
  }
}