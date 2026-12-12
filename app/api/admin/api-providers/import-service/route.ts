import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;

  if (!token) return null;

  const session = await verifySession(token);

  if (!session?.userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true },
  });

  if (!user || user.role !== "ADMIN") return null;

  return user;
}

export async function POST(request: Request) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const providerId = Number(body.providerId);
    const serviceId =
      typeof body.serviceId === "string"
        ? body.serviceId.trim()
        : String(body.serviceId ?? "").trim();

    const markupPercent = Number(body.markupPercent);
    const autoSync = Boolean(body.autoSync);

    if (!Number.isInteger(providerId) || providerId <= 0) {
      return NextResponse.json(
        { error: "Valid providerId is required." },
        { status: 400 }
      );
    }

    if (!serviceId) {
      return NextResponse.json(
        { error: "Service ID is required." },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(markupPercent) ||
      markupPercent < 0 ||
      markupPercent > 1000
    ) {
      return NextResponse.json(
        { error: "Markup must be between 0 and 1000." },
        { status: 400 }
      );
    }

    const providerRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT
        "id",
        "name",
        "apiUrl",
        "apiKey",
        "type",
        "enabled"
       FROM "ApiProvider"
       WHERE "id" = $1
       LIMIT 1`,
      providerId
    );

    const provider = providerRows[0];

    if (!provider) {
      return NextResponse.json(
        { error: "API provider not found." },
        { status: 404 }
      );
    }

    if (!provider.enabled) {
      return NextResponse.json(
        { error: "This API provider is disabled." },
        { status: 400 }
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch(provider.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          key: provider.apiKey,
          action: "services",
        }).toString(),
        signal: controller.signal,
        cache: "no-store",
      });

      const text = await response.text();

      let data: unknown;

      try {
        data = JSON.parse(text);
      } catch {
        return NextResponse.json(
          { error: "Provider returned invalid JSON." },
          { status: 502 }
        );
      }

      if (!response.ok) {
        return NextResponse.json(
          { error: `Provider returned HTTP ${response.status}.` },
          { status: 502 }
        );
      }

      if (!Array.isArray(data)) {
        return NextResponse.json(
          {
            error:
              typeof data === "object" &&
              data !== null &&
              "error" in data
                ? String((data as { error: unknown }).error)
                : "Provider did not return a services array.",
          },
          { status: 502 }
        );
      }

      const providerService = data.find(
        (item: any) =>
          String(item?.service ?? item?.id ?? "") === serviceId
      );

      if (!providerService) {
        return NextResponse.json(
          {
            error: `Service ${serviceId} was not found on ${provider.name}.`,
          },
          { status: 404 }
        );
      }

      const providerRate = Number(providerService.rate);

      if (!Number.isFinite(providerRate) || providerRate < 0) {
        return NextResponse.json(
          { error: "Provider returned an invalid service rate." },
          { status: 502 }
        );
      }

      const sellingRate =
        providerRate * (1 + markupPercent / 100);

      const name =
        typeof providerService.name === "string" &&
        providerService.name.trim()
          ? providerService.name.trim()
          : `${provider.name} Service ${serviceId}`;

      const platform =
        typeof providerService.platform === "string" &&
        providerService.platform.trim()
          ? providerService.platform.trim()
          : provider.type || "SMM";

      const category =
        typeof providerService.category === "string"
          ? providerService.category.trim() || null
          : null;

      const description =
        typeof providerService.description === "string"
          ? providerService.description.trim() || null
          : null;

      const min = Number(providerService.min);
      const max = Number(providerService.max);

      if (
        !Number.isInteger(min) ||
        !Number.isInteger(max) ||
        min < 0 ||
        max < min
      ) {
        return NextResponse.json(
          { error: "Provider returned invalid min/max values." },
          { status: 502 }
        );
      }

      const refill = Boolean(providerService.refill);

      const averageTime =
        typeof providerService.average_time === "string"
          ? providerService.average_time
          : typeof providerService.averageTime === "string"
            ? providerService.averageTime
            : null;

      const existing = await prisma.service.findFirst({
        where: {
          apiProviderId: provider.id,
          providerId: serviceId,
        },
      });

      const service = existing
        ? await prisma.service.update({
            where: { id: existing.id },
            data: {
              name,
              platform,
              category,
              description,
              rate: sellingRate,
              min,
              max,
              enabled: true,
              refill,
              providerId: serviceId,
              providerName: provider.name,
              providerRate,
              markupPercent,
              autoSync,
              averageTime,
            },
          })
        : await prisma.service.create({
            data: {
              name,
              platform,
              category,
              description,
              rate: sellingRate,
              min,
              max,
              enabled: true,
              refill,
              providerId: serviceId,
              providerName: provider.name,
              providerRate,
              markupPercent,
              autoSync,
              averageTime,
              apiProviderId: provider.id,
            },
          });

      if (existing) {
        await prisma.$executeRawUnsafe(
          `UPDATE "Service"
           SET "apiProviderId" = $1
           WHERE "id" = $2`,
          provider.id,
          service.id
        );
      }

      return NextResponse.json({
        success: true,
        message: existing
          ? "Service updated successfully."
          : "Service imported successfully.",
        service: {
          id: service.id,
          name: service.name,
          platform: service.platform,
          providerId: service.providerId,
          providerName: service.providerName,
          providerRate: service.providerRate?.toString(),
          markupPercent: service.markupPercent?.toString(),
          rate: service.rate.toString(),
          min: service.min,
          max: service.max,
          refill: service.refill,
          autoSync: service.autoSync,
          apiProviderId: provider.id,
        },
      });
    } finally {
      clearTimeout(timeout);
    }
  } catch (error: any) {
    console.error("GENERIC API PROVIDER IMPORT ERROR:", error);

    return NextResponse.json(
      {
        error:
          error?.name === "AbortError"
            ? "Provider request timed out."
            : error instanceof Error
              ? error.message
              : "Unable to import provider service.",
      },
      { status: 500 }
    );
  }
}
