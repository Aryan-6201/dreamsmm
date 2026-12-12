import { NextResponse } from "next/server";
import { getUsdInrRate } from "@/lib/providers/usd-inr";
import { cookies } from "next/headers";

import { prisma } from "@/lib/prisma";
import { ensureServiceCategory } from "@/lib/admin/ensure-service-category";
import { verifySession } from "@/lib/auth";
import { getSmmGenService } from "@/lib/providers/smmgen";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;

  if (!token) return null;

  const session = await verifySession(token);

  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true },
  });

  if (!user || user.role !== "ADMIN") return null;

  return user;
}


function cleanEncoding(text: string) {
  return text
    .replace(/Ã/g, "")
    .replace(/Â/g, "")
    .replace(/â€™/g, "'")
    .replace(/â€“/g, "-")
    .trim();
}
function getPlatform(service: {
  name?: string;
  category?: string;
  type?: string;
}) {
  const value =
    `${service.name || ""} ${service.category || ""} ${service.type || ""}`
      .toLowerCase();

  if (value.includes("instagram")) return "Instagram";
  if (value.includes("youtube")) return "YouTube";
  if (value.includes("facebook")) return "Facebook";
  if (value.includes("tiktok")) return "TikTok";
  if (value.includes("telegram")) return "Telegram";
  if (value.includes("spotify")) return "Spotify";
  if (value.includes("reddit")) return "Reddit";
  if (value.includes("twitter") || value.includes(" x ")) return "X";

  return "Other";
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
    const action = body.action === "import" ? "import" : "fetch";
    const serviceId = String(body.serviceId || "").trim();

    if (!serviceId) {
      return NextResponse.json(
        { error: "SMMGen service ID is required." },
        { status: 400 }
      );
    }

    const provider = await getSmmGenService(serviceId);

    // SMMGen rate is USD per 1k.
    // Convert it to INR once.
    const usdInrRate = await getUsdInrRate();

        const providerRateUsd = Number(provider.rate);

    if (!Number.isFinite(providerRateUsd) || providerRateUsd < 0) {
      return NextResponse.json(
        { error: "SMMGen returned an invalid rate." },
        { status: 400 }
      );
    }

    const providerRate = Number((providerRateUsd * usdInrRate).toFixed(4));

    if (!Number.isFinite(providerRate) || providerRate < 0) {
      return NextResponse.json(
        { error: "SMMGen returned an invalid rate." },
        { status: 400 }
      );
    }

    const service = {
      service: String(provider.service),
      name: cleanEncoding(provider.name),
      type: provider.type || "",
      category: cleanEncoding(provider.category || ""),
      description: cleanEncoding(provider.description || ""),
      rate: String(providerRate),
      min: Number(provider.min),
      max: Number(provider.max),
      refill:
        provider.refill === true || provider.refill === "true",
    };

    if (action === "fetch") {
      return NextResponse.json({
        success: true,
        service,
      });
    }

    const markupPercent = Number(body.markupPercent);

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

    if (
      !Number.isInteger(service.min) ||
      !Number.isInteger(service.max)
    ) {
      return NextResponse.json(
        { error: "SMMGen returned invalid service limits." },
        { status: 400 }
      );
    }

    // Provider rate is already INR here.
    const sellingRate = Number(
      (providerRate * (1 + markupPercent / 100)).toFixed(4)
    );

    const existing = await prisma.service.findFirst({
      where: {
        providerName: "SMMGen",
        providerId: service.service,
      },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        {
          error:
            `SMMGen service ${service.service} ` +
            `is already imported as service #${existing.id}.`,
        },
        { status: 409 }
      );
    }

    await ensureServiceCategory(
  service.category || service.type,
  "Other"
);

const created = await prisma.service.create({
      data: {
        name: cleanEncoding(service.name),
        platform: getPlatform(service),
        category: cleanEncoding(service.category || service.type || ""),
        description: service.description || null,
        rate: sellingRate,
        min: service.min,
        max: service.max,
        enabled: true,
        refill: service.refill,
        providerId: service.service,
        providerName: "SMMGen",

        // INR provider cost per 1k
        providerRate,

        markupPercent,
        autoSync: Boolean(body.autoSync),
      },
    });

    return NextResponse.json({
      success: true,
      service: {
        id: created.id,
        name: created.name,
        providerId: created.providerId,
        providerRate:
          created.providerRate?.toString() ?? null,
        markupPercent:
          created.markupPercent?.toString() ?? null,
        rate: created.rate.toString(),
        autoSync: created.autoSync,
      },
    });
  } catch (error) {
    console.error("SMMGen IMPORT ERROR:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to import SMMGen service.",
      },
      { status: 500 }
    );
  }
}







