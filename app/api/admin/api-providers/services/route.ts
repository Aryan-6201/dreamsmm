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

    if (!Number.isInteger(providerId) || providerId <= 0) {
      return NextResponse.json(
        { error: "Valid providerId is required." },
        { status: 400 }
      );
    }

    const rows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT
        "id",
        "name",
        "apiUrl",
        "apiKey",
        "type",
        "markup"::text AS "markup",
        "enabled",
        "autoSync"
       FROM "ApiProvider"
       WHERE "id" = $1
       LIMIT 1`,
      providerId
    );

    const provider = rows[0];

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
          {
            success: false,
            error: "Provider returned invalid JSON.",
          },
          { status: 502 }
        );
      }

      if (!response.ok) {
        return NextResponse.json(
          {
            success: false,
            error: `Provider returned HTTP ${response.status}.`,
          },
          { status: 502 }
        );
      }

      if (!Array.isArray(data)) {
        return NextResponse.json(
          {
            success: false,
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

      const requestedServiceId =
        typeof body.serviceId === "string"
          ? body.serviceId.trim()
          : String(body.serviceId ?? "").trim();

      if (requestedServiceId) {
        const service = data.find(
          (item: any) =>
            String(item?.service ?? item?.id ?? "") === requestedServiceId
        );

        if (!service) {
          return NextResponse.json(
            {
              success: false,
              error: `Service ${requestedServiceId} was not found on this provider.`,
            },
            { status: 404 }
          );
        }

        return NextResponse.json({
          success: true,
          provider: {
            id: provider.id,
            name: provider.name,
            markup: provider.markup,
          },
          service,
        });
      }

      return NextResponse.json({
        success: true,
        provider: {
          id: provider.id,
          name: provider.name,
          markup: provider.markup,
        },
        count: data.length,
        services: data,
      });
    } finally {
      clearTimeout(timeout);
    }
  } catch (error: any) {
    console.error("GENERIC PROVIDER SERVICES ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error?.name === "AbortError"
            ? "Provider request timed out."
            : error instanceof Error
              ? error.message
              : "Unable to fetch provider services.",
      },
      { status: 500 }
    );
  }
}
