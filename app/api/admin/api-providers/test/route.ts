import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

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

export async function POST(request: Request) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Admin access required." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const providerId = Number(body.providerId);

    if (!Number.isInteger(providerId) || providerId <= 0) {
      return NextResponse.json(
        { success: false, error: "Invalid provider ID." },
        { status: 400 }
      );
    }

    const providers = await prisma.$queryRawUnsafe<any[]>(
      `SELECT "id", "name", "apiUrl", "apiKey", "enabled", "type"
       FROM "ApiProvider"
       WHERE "id" = $1
       LIMIT 1`,
      providerId
    );

    const provider = providers[0];

    if (!provider) {
      return NextResponse.json(
        { success: false, error: "Provider not found." },
        { status: 404 }
      );
    }

    if (!provider.enabled) {
      return NextResponse.json(
        { success: false, error: "Provider is disabled." },
        { status: 400 }
      );
    }

    const apiUrl = String(provider.apiUrl || "").trim().replace(/\/+$/, "");
    const apiKey = String(provider.apiKey || "").trim();

    if (!apiUrl || !apiKey) {
      return NextResponse.json(
        { success: false, error: "Provider API URL or API key is missing." },
        { status: 400 }
      );
    }

    const params = new URLSearchParams();
    params.set("key", apiKey);
    params.set("action", "balance");

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: params.toString(),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    const text = await response.text();

    let data: any;

    try {
      data = JSON.parse(text);
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: `Provider returned an invalid response (${response.status}).`,
        },
        { status: 502 }
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          error:
            data?.error ||
            `Provider returned HTTP ${response.status}.`,
        },
        { status: 502 }
      );
    }

    if (data?.error) {
      return NextResponse.json(
        {
          success: false,
          error: String(data.error),
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      balance:
        data?.balance !== undefined && data?.balance !== null
          ? String(data.balance)
          : null,
      currency:
        data?.currency !== undefined && data?.currency !== null
          ? String(data.currency)
          : null,
    });
  } catch (error) {
    console.error("API provider test error:", error);

    const message =
      error instanceof Error
        ? error.name === "TimeoutError"
          ? "Provider request timed out."
          : error.message
        : "Unable to connect to provider.";

    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
