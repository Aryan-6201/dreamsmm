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

  return user?.role === "ADMIN" ? user : null;
}

export async function GET() {
  try {
    if (!(await getAdmin())) {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const providers = await prisma.$queryRawUnsafe(`
      SELECT
        p."id",
        p."name",
        p."apiUrl",
        p."apiKey",
        p."type",
        p."markup"::text AS "markup",
        p."enabled",
        p."autoSync",
        p."createdAt",
        p."updatedAt",
        COUNT(s."id")::int AS "serviceCount"
      FROM "ApiProvider" p
      LEFT JOIN "Service" s ON s."apiProviderId" = p."id"
      GROUP BY p."id"
      ORDER BY p."id" ASC
    `);

    return NextResponse.json({ success: true, providers });
  } catch (error) {
    console.error("Get API providers error:", error);
    return NextResponse.json(
      { error: "Unable to load API providers." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    if (!(await getAdmin())) {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await request.json();

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const apiUrl = typeof body.apiUrl === "string" ? body.apiUrl.trim() : "";
    const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
    const type = typeof body.type === "string" ? body.type.trim() : "SMM";
    const markup = Number(body.markup ?? 25);
    const enabled = body.enabled !== false;
    const autoSync = body.autoSync !== false;

    if (!name || !apiUrl || !apiKey) {
      return NextResponse.json(
        { error: "Name, API URL and API key are required." },
        { status: 400 }
      );
    }

    const result = await prisma.$queryRawUnsafe<any[]>(
      `INSERT INTO "ApiProvider"
       ("name","apiUrl","apiKey","type","markup","enabled","autoSync","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
       RETURNING "id","name","apiUrl","apiKey","type","markup"::text,"enabled","autoSync"`,
      name, apiUrl, apiKey, type, markup, enabled, autoSync
    );

    return NextResponse.json({ success: true, provider: result[0] });
  } catch (error: any) {
    console.error("Create API provider error:", error);

    if (error?.code === "23505") {
      return NextResponse.json(
        { error: "A provider with this name already exists." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Unable to create API provider." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    if (!(await getAdmin())) {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: "Invalid provider ID." }, { status: 400 });
    }

    const fields: string[] = [];
    const values: unknown[] = [];
    let n = 1;

    for (const [column, value] of [
      ["name", body.name],
      ["apiUrl", body.apiUrl],
      ["apiKey", body.apiKey],
      ["type", body.type],
      ["markup", body.markup],
      ["enabled", body.enabled],
      ["autoSync", body.autoSync],
    ] as const) {
      if (value !== undefined) {
        fields.push(`"${column}" = $${n++}`);
        values.push(value);
      }
    }

    fields.push(`"updatedAt" = CURRENT_TIMESTAMP`);

    const result = await prisma.$queryRawUnsafe<any[]>(
      `UPDATE "ApiProvider"
       SET ${fields.join(", ")}
       WHERE "id" = $${n}
       RETURNING "id","name","apiUrl","apiKey","type","markup"::text,"enabled","autoSync"`,
      ...values, id
    );

    if (!result.length) {
      return NextResponse.json({ error: "Provider not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, provider: result[0] });
  } catch (error) {
    console.error("Update API provider error:", error);
    return NextResponse.json(
      { error: "Unable to update API provider." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    if (!(await getAdmin())) {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: "Invalid provider ID." }, { status: 400 });
    }

    const detached = await prisma.$queryRawUnsafe<any[]>(
      `UPDATE "Service"
       SET "apiProviderId" = NULL
       WHERE "apiProviderId" = $1
       RETURNING "id"`,
      id
    );

    const deleted = await prisma.$queryRawUnsafe<any[]>(
      `DELETE FROM "ApiProvider"
       WHERE "id" = $1
       RETURNING "id"`,
      id
    );

    if (!deleted.length) {
      return NextResponse.json({ error: "Provider not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      deletedServices: detached.length,
    });
  } catch (error) {
    console.error("Delete API provider error:", error);
    return NextResponse.json(
      { error: "Unable to delete API provider." },
      { status: 500 }
    );
  }
}
