import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

async function getAdmin() {
  const store = await cookies();
  const token = store.get("session")?.value;
  if (!token) return null;
  const session = await verifySession(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true },
  });
  return user?.role === "ADMIN" ? user : null;
}

const DEFAULTS = {
  referral_enabled: "true",
  referral_commission_rate: "3",
  referral_min_payout: "100",
};

export async function GET() {
  try {
    if (!await getAdmin()) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const settings = await prisma.panelSetting.findMany({
      where: { key: { in: Object.keys(DEFAULTS) } },
    });

    const config = { ...DEFAULTS };
    for (const item of settings) {
      if (item.key in config) {
        config[item.key as keyof typeof config] = item.value;
      }
    }

    const [totalReferrals, totals, commissions] = await Promise.all([
      prisma.user.count({ where: { referredById: { not: null } } }),
      prisma.referralCommission.groupBy({
        by: ["status"],
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.referralCommission.findMany({
        orderBy: { createdAt: "desc" },
        take: 500,
        include: {
          referrer: { select: { id: true, name: true, email: true, username: true } },
          referredUser: { select: { name: true, email: true, username: true } },
          order: { select: { id: true, charge: true, status: true } },
        },
      }),
    ]);

    const stat = (status: string) => totals.find(x => x.status === status);

    return NextResponse.json({
      settings: config,
      stats: {
        totalReferrals,
        totalCommissions: totals.reduce((s, x) => s + x._count.id, 0),
        pendingAmount: String(stat("PENDING")?._sum.amount ?? 0),
        paidAmount: String(stat("PAID")?._sum.amount ?? 0),
        rejectedAmount: String(stat("REJECTED")?._sum.amount ?? 0),
        pendingCount: stat("PENDING")?._count.id ?? 0,
        paidCount: stat("PAID")?._count.id ?? 0,
        rejectedCount: stat("REJECTED")?._count.id ?? 0,
      },
      commissions: commissions.map(c => ({
        id: c.id,
        amount: String(c.amount),
        rate: String(c.commissionRate),
        status: c.status,
        createdAt: c.createdAt,
        paidAt: c.paidAt,
        referrer: c.referrer,
        referredUser: c.referredUser,
        order: {
          id: c.order.id,
          charge: String(c.order.charge),
          status: c.order.status,
        },
      })),
    });
  } catch (error) {
    console.error("Referral admin GET:", error);
    return NextResponse.json({ error: "Unable to load referral data" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    if (!await getAdmin()) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await request.json();

    if (body.action === "pay_referrer") {
      const referrerId = String(body.referrerId || "");
      if (!referrerId) {
        return NextResponse.json({ error: "Invalid referrer" }, { status: 400 });
      }

      const setting = await prisma.panelSetting.findUnique({
        where: { key: "referral_min_payout" },
      });
      const minimum = Number(setting?.value ?? "100");

      const paid = await prisma.$transaction(async tx => {
        const pending = await tx.referralCommission.findMany({
          where: { referrerId, status: "PENDING" },
          select: { id: true, amount: true },
        });

        if (!pending.length) throw new Error("No pending commissions");

        const zero = pending[0].amount.minus(pending[0].amount);
        const total = pending.reduce((sum, c) => sum.add(c.amount), zero);

        if (total.lessThan(minimum)) {
          throw new Error(`Pending total ${total.toFixed(2)} is below minimum payout ${minimum.toFixed(2)}`);
        }

        const ids = pending.map(c => c.id);
        const claimed = await tx.referralCommission.updateMany({
          where: { id: { in: ids }, referrerId, status: "PENDING" },
          data: { status: "PAID", paidAt: new Date() },
        });

        if (claimed.count !== ids.length) {
          throw new Error("Commissions already processed. Refresh and retry.");
        }

        await tx.user.update({
          where: { id: referrerId },
          data: { balance: { increment: total } },
        });

        await tx.transaction.create({
          data: {
            userId: referrerId,
            type: "REFERRAL",
            amount: total,
            note: `Referral payout for ${pending.length} completed order(s)`,
          },
        });

        return { total: total.toFixed(2), count: pending.length };
      });

      return NextResponse.json({
        success: true,
        message: `Paid Rs.${paid.total} for ${paid.count} commission(s).`,
        ...paid,
      });
    }

    if (body.action === "reject") {
      const id = Number(body.id);
      if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json({ error: "Invalid commission ID" }, { status: 400 });
      }

      const result = await prisma.referralCommission.updateMany({
        where: { id, status: "PENDING" },
        data: { status: "REJECTED" },
      });

      if (result.count !== 1) {
        return NextResponse.json(
          { error: "Commission is not pending or was already processed" },
          { status: 409 }
        );
      }

      return NextResponse.json({ success: true, message: "Commission rejected." });
    }

    const enabled = body.referral_enabled === true ||
      String(body.referral_enabled).toLowerCase() === "true";
    const rate = Number(body.referral_commission_rate);
    const minimum = Number(body.referral_min_payout);

    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      return NextResponse.json({ error: "Commission must be between 0 and 100%" }, { status: 400 });
    }

    if (!Number.isFinite(minimum) || minimum < 0) {
      return NextResponse.json({ error: "Invalid minimum payout" }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.panelSetting.upsert({
        where: { key: "referral_enabled" },
        update: { value: String(enabled) },
        create: { key: "referral_enabled", value: String(enabled), description: "Referral system status" },
      }),
      prisma.panelSetting.upsert({
        where: { key: "referral_commission_rate" },
        update: { value: rate.toFixed(2) },
        create: { key: "referral_commission_rate", value: rate.toFixed(2), description: "Referral commission percentage" },
      }),
      prisma.panelSetting.upsert({
        where: { key: "referral_min_payout" },
        update: { value: minimum.toFixed(2) },
        create: { key: "referral_min_payout", value: minimum.toFixed(2), description: "Minimum referral payout" },
      }),
    ]);

    return NextResponse.json({
      success: true,
      settings: {
        referral_enabled: String(enabled),
        referral_commission_rate: rate.toFixed(2),
        referral_min_payout: minimum.toFixed(2),
      },
    });
  } catch (error) {
    console.error("Referral admin PATCH:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update referral data" },
      { status: 400 }
    );
  }
}

