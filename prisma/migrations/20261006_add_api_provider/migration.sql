CREATE TABLE IF NOT EXISTS "ApiProvider" (
  "id" SERIAL NOT NULL,
  "name" TEXT NOT NULL,
  "apiUrl" TEXT NOT NULL,
  "apiKey" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'SMM',
  "markup" DECIMAL(8,2) NOT NULL DEFAULT 25,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "autoSync" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ApiProvider_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ApiProvider_name_key"
  ON "ApiProvider"("name");

CREATE INDEX IF NOT EXISTS "ApiProvider_enabled_idx"
  ON "ApiProvider"("enabled");

ALTER TABLE "Service"
  ADD COLUMN IF NOT EXISTS "apiProviderId" INTEGER;

CREATE INDEX IF NOT EXISTS "Service_apiProviderId_idx"
  ON "Service"("apiProviderId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'Service_apiProviderId_fkey'
  ) THEN
    ALTER TABLE "Service"
      ADD CONSTRAINT "Service_apiProviderId_fkey"
      FOREIGN KEY ("apiProviderId")
      REFERENCES "ApiProvider"("id")
      ON DELETE SET NULL
      ON UPDATE CASCADE;
  END IF;
END $$;
