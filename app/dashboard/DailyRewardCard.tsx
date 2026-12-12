"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Gift, Sparkles, CheckCircle2, RotateCcw } from "lucide-react";

type RewardState = {
  enabled: boolean;
  amount: number;
  canClaim: boolean;
  claimed: boolean;
  claimedAt: string | null;
};

export default function DailyRewardCard() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchingRef = useRef(false);
  const revealedRef = useRef(false);
  const scratchCountRef = useRef(0);

  const [reward, setReward] = useState<RewardState | null>(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const loadReward = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/daily-reward", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load reward.");
      }

      setReward(data);
      setRevealed(Boolean(data.claimed));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load daily reward."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReward();
  }, [loadReward]);

  const prepareCanvas = useCallback(() => {
    const canvas = canvasRef.current;

    if (!canvas || !reward || !reward.canClaim || revealedRef.current) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height);
    gradient.addColorStop(0, "#78350f");
    gradient.addColorStop(0.5, "#d4a853");
    gradient.addColorStop(1, "#92400e");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, rect.width, rect.height);

    ctx.fillStyle = "rgba(255,245,220,.16)";

    for (let x = -rect.height; x < rect.width; x += 28) {
      ctx.save();
      ctx.translate(x, 0);
      ctx.rotate(-0.55);
      ctx.fillRect(0, 0, 10, rect.height * 2);
      ctx.restore();
    }

    ctx.fillStyle = "rgba(255,250,235,.98)";
    ctx.font = "900 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "SCRATCH TO REVEAL",
      rect.width / 2,
      rect.height / 2
    );
  }, [reward]);

  useEffect(() => {
    if (!loading && reward?.canClaim && !revealed) {
      const timer = window.setTimeout(prepareCanvas, 50);
      return () => window.clearTimeout(timer);
    }
  }, [loading, reward, revealed, prepareCanvas]);

  const revealAndClaim = useCallback(async () => {
    if (revealedRef.current || claiming || !reward?.canClaim) return;

    revealedRef.current = true;
    setRevealed(true);
    setClaiming(true);
    setError("");

    try {
      const response = await fetch("/api/daily-reward", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 409) {
          setReward((current) =>
            current
              ? {
                  ...current,
                  canClaim: false,
                  claimed: true,
                }
              : current
          );
        }

        throw new Error(data.error || "Could not claim reward.");
      }

      setSuccess(true);
      setReward((current) =>
        current
          ? {
              ...current,
              canClaim: false,
              claimed: true,
              amount: Number(data.amount),
            }
          : current
      );

      window.setTimeout(() => {
        window.location.reload();
      }, 1400);
    } catch (err) {
      revealedRef.current = false;
      setRevealed(false);

      setError(
        err instanceof Error ? err.message : "Could not claim reward."
      );
    } finally {
      setClaiming(false);
    }
  }, [claiming, reward]);

  const scratch = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;

      if (!canvas || !reward?.canClaim || revealedRef.current) return;

      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const ctx = canvas.getContext("2d");

      if (!ctx) return;

      const x = (clientX - rect.left) * dpr;
      const y = (clientY - rect.top) * dpr;

      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, 23 * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      scratchCountRef.current += 1;

      if (scratchCountRef.current % 8 === 0) {
        const image = ctx.getImageData(
          0,
          0,
          canvas.width,
          canvas.height
        );

        let transparent = 0;

        for (let i = 3; i < image.data.length; i += 4) {
          if (image.data[i] < 80) transparent++;
        }

        const percentage =
          transparent / (image.data.length / 4);

        if (percentage >= 0.52) {
          revealAndClaim();
        }
      }
    },
    [reward, revealAndClaim]
  );

  const startScratch = (clientX: number, clientY: number) => {
    if (!reward?.canClaim || revealedRef.current) return;

    scratchingRef.current = true;
    scratch(clientX, clientY);
  };

  const moveScratch = (clientX: number, clientY: number) => {
    if (!scratchingRef.current) return;
    scratch(clientX, clientY);
  };

  const stopScratch = () => {
    scratchingRef.current = false;
  };

  if (loading) {
    return (
      <div className="overflow-hidden rounded-[26px] border border-amber-300/20 bg-[#090d16] p-5 shadow-[0_24px_70px_rgba(0,0,0,.35)]">
        <div className="animate-pulse">
          <div className="h-3 w-24 rounded bg-slate-700" />
          <div className="mt-3 h-6 w-40 rounded bg-slate-700" />
          <div className="mt-5 h-28 rounded-2xl bg-slate-800" />
        </div>
      </div>
    );
  }

  if (!reward?.enabled) {
    return null;
  }

  const claimed = reward.claimed || success;

  return (
    <div className="group relative overflow-hidden daily-reward-premium group relative overflow-hidden rounded-[26px] border border-amber-300/20 bg-[radial-gradient(ellipse_at_top_right,rgba(180,130,45,.16),transparent_42%),linear-gradient(145deg,#111827,#080c14_65%)] p-5 shadow-[0_24px_70px_rgba(0,0,0,.38)] backdrop-blur-xl transition duration-500 hover:-translate-y-1 hover:border-amber-200/40 hover:shadow-[0_30px_85px_rgba(180,130,45,.13)]">
      <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-amber-300/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-10 h-32 w-32 rounded-full bg-yellow-200/10 blur-3xl" />

      <div className="relative">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[8px] font-black uppercase tracking-[.28em] text-amber-300">
              Daily Bonus
            </p>

            <h3 className="mt-1 text-lg font-black tracking-tight text-white">
              Daily Reward
            </h3>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-200/20 to-yellow-500/10 text-amber-300 ring-1 ring-amber-300/25 shadow-[0_0_25px_rgba(212,168,83,.12)]">
            <Gift className="h-5 w-5 transition-transform duration-500 group-hover:rotate-[-12deg] group-hover:scale-110" />
          </div>
        </div>

        {claimed ? (
          <div className="mt-4 rounded-2xl border border-amber-300/20 bg-amber-300/[0.07] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-300/10 text-amber-300">
                <CheckCircle2 className="h-5 w-5" />
              </div>

              <div>
                <p className="text-sm font-black text-amber-200">
                  ₹{Number(reward.amount).toFixed(2)} claimed
                </p>

                <p className="mt-0.5 text-[9px] font-medium text-amber-300">
                  Come back tomorrow for another reward.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-3 text-[10px] font-medium leading-5 text-slate-400">
              Scratch the card to reveal your daily reward.
            </p>

            <div className="relative mt-4 h-36 overflow-hidden rounded-2xl bg-gradient-to-br from-[#211a10] via-[#151923] to-[#101b20] ring-1 ring-amber-300/20">
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <Sparkles className="h-6 w-6 text-amber-300" />

                <p className="mt-2 text-3xl font-black tracking-tight text-white drop-shadow-[0_0_18px_rgba(212,168,83,.22)]">
                  ₹{Number(reward.amount).toFixed(2)}
                </p>

                <p className="mt-1 text-[8px] font-bold uppercase tracking-[.24em] text-amber-200/60">
                  Daily reward
                </p>
              </div>

              <canvas
                ref={canvasRef}
                className="absolute inset-0 h-full w-full touch-none cursor-crosshair"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  startScratch(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  moveScratch(e.clientX, e.clientY);
                }}
                onPointerUp={stopScratch}
                onPointerCancel={stopScratch}
                onPointerLeave={stopScratch}
              />
            </div>

            <p className="mt-2 text-center text-[8px] font-semibold text-slate-400">
              Scratch at least half the card to claim
            </p>
          </>
        )}

        {claiming && (
          <div className="mt-3 flex items-center justify-center gap-2 text-[9px] font-bold text-amber-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-teal-500" />
            Adding reward to your balance...
          </div>
        )}

        {success && (
          <div className="mt-3 flex items-center justify-center gap-2 text-[9px] font-black text-amber-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Reward added successfully!
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-2 text-center text-[9px] font-semibold text-red-300">
            {error}
          </div>
        )}

        {claimed && !success && (
          <button
            type="button"
            onClick={loadReward}
            className="mt-3 mx-auto flex items-center gap-1.5 text-[8px] font-bold text-slate-400 transition hover:text-amber-300"
          >
            <RotateCcw className="h-3 w-3" />
            Refresh
          </button>
        )}
      </div>
    </div>
  );
}
