ALTER TABLE "User"
ADD COLUMN IF NOT EXISTS "referralCode" TEXT,
ADD COLUMN IF NOT EXISTS "referredById" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "User_referralCode_key"
ON "User"("referralCode");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'User_referredById_fkey'
  ) THEN
    ALTER TABLE "User"
    ADD CONSTRAINT "User_referredById_fkey"
    FOREIGN KEY ("referredById") REFERENCES "User"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ReferralCommissionStatus') THEN
    CREATE TYPE "ReferralCommissionStatus" AS ENUM ('PENDING', 'PAID', 'REJECTED');
  END IF;
END $$;

ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'REFERRAL';

CREATE TABLE IF NOT EXISTS "ReferralCommission" (
  "id" SERIAL PRIMARY KEY,
  "orderId" INTEGER NOT NULL UNIQUE REFERENCES "Order"("id"),
  "referrerId" TEXT NOT NULL REFERENCES "User"("id"),
  "referredUserId" TEXT NOT NULL REFERENCES "User"("id"),
  "orderCharge" DECIMAL(12,2) NOT NULL,
  "commissionRate" DECIMAL(5,2) NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "status" "ReferralCommissionStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "paidAt" TIMESTAMP(3)
);

CREATE INDEX IF NOT EXISTS "ReferralCommission_referrerId_idx" ON "ReferralCommission"("referrerId");
CREATE INDEX IF NOT EXISTS "ReferralCommission_referredUserId_idx" ON "ReferralCommission"("referredUserId");
CREATE INDEX IF NOT EXISTS "ReferralCommission_status_idx" ON "ReferralCommission"("status");
CREATE INDEX IF NOT EXISTS "ReferralCommission_createdAt_idx" ON "ReferralCommission"("createdAt");

CREATE TABLE IF NOT EXISTS "DailyRewardClaim" (
  "id" SERIAL PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "amount" DECIMAL(12,2) NOT NULL,
  "claimDate" TEXT NOT NULL,
  "claimedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "DailyRewardClaim_userId_claimDate_key"
ON "DailyRewardClaim"("userId", "claimDate");

CREATE INDEX IF NOT EXISTS "DailyRewardClaim_userId_idx" ON "DailyRewardClaim"("userId");
CREATE INDEX IF NOT EXISTS "DailyRewardClaim_claimDate_idx" ON "DailyRewardClaim"("claimDate");

ALTER TABLE "Service"
ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS "Service_sortOrder_idx" ON "Service"("sortOrder");

DROP INDEX IF EXISTS "ApiProvider_name_key";
