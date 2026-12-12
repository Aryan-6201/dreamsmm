import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

const DEFAULT_ENABLED = true;
const DEFAULT_AMOUNT = 5;

function getIndiaDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;

  if (!token) return null;

  const session = await verifySession(token);
  if (!session) return null;

  return prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      balance: true,
    },
  });
}

async function getRewardSettings() {
  const settings = await prisma.panelSetting.findMany({
    where: {
      key: {
        in: ["daily_reward_enabled", "daily_reward_amount"],
      },
    },
  });

  const values = new Map(settings.map((setting) => [setting.key, setting.value]));

  const enabled =
    values.has("daily_reward_enabled")
      ? values.get("daily_reward_enabled") === "true"
      : DEFAULT_ENABLED;

  const amount = values.has("daily_reward_amount")
    ? Number(values.get("daily_reward_amount"))
    : DEFAULT_AMOUNT;

  return {
    enabled,
    amount: Number.isFinite(amount) && amount > 0 ? amount : DEFAULT_AMOUNT,
  };
}

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const settings = await getRewardSettings();
    const claimDate = getIndiaDate();

    const claim = await prisma.dailyRewardClaim.findUnique({
      where: {
        userId_claimDate: {
          userId: user.id,
          claimDate,
        },
      },
      select: {
        amount: true,
        claimedAt: true,
      },
    });

    return NextResponse.json({
      enabled: settings.enabled,
      amount: settings.amount,
      canClaim: settings.enabled && !claim,
      claimed: Boolean(claim),
      claimedAt: claim?.claimedAt ?? null,
    });
  } catch (error) {
    console.error("Daily reward GET error:", error);

    return NextResponse.json(
      { error: "Could not load daily reward" },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const settings = await getRewardSettings();

    if (!settings.enabled) {
      return NextResponse.json(
        { error: "Daily reward is currently disabled" },
        { status: 403 }
      );
    }

    const amount = settings.amount;
    const claimDate = getIndiaDate();

    try {
      const result = await prisma.$transaction(async (tx) => {
        const claim = await tx.dailyRewardClaim.create({
          data: {
            userId: user.id,
            amount,
            claimDate,
          },
        });

        await tx.user.update({
          where: {
            id: user.id,
          },
          data: {
            balance: {
              increment: amount,
            },
          },
        });

        await tx.bonus.create({
          data: {
            userId: user.id,
            amount,
            reason: "Daily Reward",
            createdBy: null,
          },
        });

        await tx.transaction.create({
          data: {
            userId: user.id,
            type: "BONUS",
            amount,
            note: "Daily Reward",
          },
        });

        await tx.balanceCreditEvent.create({
          data: {
            userId: user.id,
            amount,
            eventType: "DAILY_REWARD",
          },
        });

        return claim;
      });

      return NextResponse.json({
        success: true,
        amount,
        claimDate: result.claimDate,
        message: `₹${amount.toFixed(2)} daily reward added to your balance.`,
      });
    } catch (error) {
      const prismaError = error as { code?: string };

      if (prismaError.code === "P2002") {
        return NextResponse.json(
          {
            error: "You have already claimed today's reward.",
            claimed: true,
          },
          { status: 409 }
        );
      }

      throw error;
    }
  } catch (error) {
    console.error("Daily reward POST error:", error);

    return NextResponse.json(
      { error: "Could not claim daily reward" },
      { status: 500 }
    );
  }
}
