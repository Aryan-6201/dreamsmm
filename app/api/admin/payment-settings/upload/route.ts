import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export const runtime = "nodejs";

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
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "QR image is required" },
        { status: 400 }
      );
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Supported formats: JPG, PNG, WEBP" },
        { status: 400 }
      );
    }

    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json(
        { error: "QR image must be smaller than 4 MB" },
        { status: 400 }
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");

    const blob = await put(
      `payment-qr/${Date.now()}-${safeName}`,
      file,
      {
        access: "public",
        addRandomSuffix: true,
        contentType: file.type,
      }
    );

    await prisma.panelSetting.upsert({
      where: { key: "payment_qr" },
      update: {
        value: blob.url,
        description: "QR image URL shown on the funds page",
      },
      create: {
        key: "payment_qr",
        value: blob.url,
        description: "QR image URL shown on the funds page",
      },
    });

    return NextResponse.json({
      success: true,
      payment_qr: blob.url,
    });

  } catch (error) {
    console.error("Payment QR upload error:", error);

    return NextResponse.json(
      { error: "Could not upload QR image" },
      { status: 500 }
    );
  }
}