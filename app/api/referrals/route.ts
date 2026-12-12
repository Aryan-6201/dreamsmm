import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;

    if (!token) {
      return NextResponse.json({ error: "Login required." }, { status: 401 });
    }

    const session = await verifySession(token);

    if (!session) {
      return NextResponse.json({ error: "Session expired." }, { status: 401 });
    }

    let user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, referralCode: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (!user.referralCode) {
      let code = "";
      for (let i = 0; i < 5; i++) {
        const candidate = `DREAM-${randomBytes(4).toString("hex").toUpperCase()}`;
        const exists = await prisma.user.findUnique({
          where: { referralCode: candidate },
          select: { id: true },
        });
        if (!exists) {
          code = candidate;
          break;
        }
      }

      if (!code) throw new Error("Could not generate referral code.");

      user = await prisma.user.update({
        where: { id: user.id },
        data: { referralCode: code },
        select: { id: true, referralCode: true },
      });
    }

    const settings = await prisma.panelSetting.findUnique({
      where: { key: "referral_enabled" },
      select: { value: true },
    });

    const [referralCount, pending, paid, commissions] = await Promise.all([
      prisma.user.count({ where: { referredById: user.id } }),
      prisma.referralCommission.aggregate({
        where: { referrerId: user.id, status: "PENDING" },
        _sum: { amount: true },
      }),
      prisma.referralCommission.aggregate({
        where: { referrerId: user.id, status: "PAID" },
        _sum: { amount: true },
      }),
      prisma.referralCommission.findMany({
        where: { referrerId: user.id },
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          referredUser: {
            select: { name: true, email: true },
          },
          order: {
            select: { id: true },
          },
        },
      }),
    ]);

    return NextResponse.json({
      enabled: settings?.value !== "false",
      referralCode: user.referralCode,
      referralCount,
      pending: pending._sum.amount?.toString() ?? "0",
      paid: paid._sum.amount?.toString() ?? "0",
      commissions: commissions.map((item) => ({
        id: item.id,
        amount: item.amount.toString(),
        status: item.status,
        createdAt: item.createdAt.toISOString(),
        orderId: item.order.id,
        referredName: item.referredUser.name || item.referredUser.email,
      })),
    });
  } catch (error) {
    console.error("Referral dashboard error:", error);
    return NextResponse.json(
      { error: "Unable to load referrals." },
      { status: 500 }
    );
  }
}