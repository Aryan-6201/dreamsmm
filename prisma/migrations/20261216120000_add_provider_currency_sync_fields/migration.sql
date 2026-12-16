ALTER TABLE "Service"
ADD COLUMN IF NOT EXISTS "providerRawRate" DECIMAL(12,6),
ADD COLUMN IF NOT EXISTS "providerCurrency" TEXT NOT NULL DEFAULT 'INR';

ALTER TABLE "ApiProvider"
ADD COLUMN IF NOT EXISTS "currency" TEXT NOT NULL DEFAULT 'INR',
ADD COLUMN IF NOT EXISTS "currencyToInr" DECIMAL(14,6),
ADD COLUMN IF NOT EXISTS "lastSyncAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "lastSyncStatus" TEXT,
ADD COLUMN IF NOT EXISTS "lastSyncMessage" TEXT;

CREATE INDEX IF NOT EXISTS "Service_providerCurrency_idx"
ON "Service"("providerCurrency");

CREATE INDEX IF NOT EXISTS "ApiProvider_currency_idx"
ON "ApiProvider"("currency");

CREATE INDEX IF NOT EXISTS "ApiProvider_enabled_autoSync_idx"
ON "ApiProvider"("enabled", "autoSync");
