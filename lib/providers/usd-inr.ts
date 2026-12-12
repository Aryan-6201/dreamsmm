let cachedRate: number | null = null;
let cachedAt = 0;

const CACHE_DURATION = 6 * 60 * 60 * 1000;

export async function getUsdInrRate(): Promise<number> {
  if (cachedRate !== null && Date.now() - cachedAt < CACHE_DURATION) {
    return cachedRate;
  }

  const response = await fetch(
    "https://open.er-api.com/v6/latest/USD",
    {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    }
  );

  if (!response.ok) {
    throw new Error(`Currency API returned HTTP ${response.status}`);
  }

  const data = await response.json();
  const rate = Number(data?.rates?.INR);

  if (data?.result !== "success" || !Number.isFinite(rate) || rate <= 0) {
    throw new Error("Unable to retrieve a valid USD-INR exchange rate.");
  }

  cachedRate = rate;
  cachedAt = Date.now();

  return rate;
}
