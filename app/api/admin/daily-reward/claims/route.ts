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
    select: {
      id: true,
      role: true,
    },
  });

  if (!user || user.role !== "ADMIN") return null;

  return user;
}

export async function GET() {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      );
    }

    const [claims, aggregate] = await Promise.all([
      prisma.dailyRewardClaim.findMany({
        orderBy: {
          claimedAt: "desc",
        },
        take: 200,
        select: {
          id: true,
          userId: true,
          amount: true,
          claimDate: true,
          claimedAt: true,
          user: {
            select: {
              name: true,
              email: true,
              username: true,
            },
          },
        },
      }),

      prisma.dailyRewardClaim.aggregate({
        _count: {
          id: true,
        },
        _sum: {
          amount: true,
        },
      }),
    ]);

    return NextResponse.json({
      claims: claims.map((claim) => ({
        id: claim.id,
        userId: claim.userId,
        name: claim.user.name,
        username: claim.user.username,
        email: claim.user.email,
        amount: claim.amount.toString(),
        claimDate: claim.claimDate,
        claimedAt: claim.claimedAt,
      })),
      stats: {
        totalClaims: aggregate._count.id,
        totalAmount: aggregate._sum.amount?.toString() || "0",
      },
    });
  } catch (error) {
    console.error("Daily reward claims error:", error);

    return NextResponse.json(
      { error: "Unable to load daily reward claims." },
      { status: 500 }
    );
  }
}