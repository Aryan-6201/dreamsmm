"use client";

import { useCallback, useEffect, useState } from "react";

type Popup = {
  id: number;
  title: string;
  message: string;
  imageUrl: string | null;
  buttonText: string | null;
  buttonUrl: string | null;
  targetType: "ALL" | "SPECIFIC";
  active: boolean;
  showOnce: boolean;
  expiresAt: string | null;
  type?: "ANNOUNCEMENT" | "SUCCESS" | "OFFER" | "WARNING" | "MAINTENANCE";
  theme?: "CYAN" | "VIOLET" | "GREEN" | "ORANGE" | "RED" | "DARK";
  priority?: number;
  autoClose?: number | null;
};

const themes = {
  CYAN: {
    accent: "from-cyan-500 via-sky-500 to-blue-600",
    soft: "bg-cyan-50",
    text: "text-cyan-700",
    border: "border-cyan-100",
    button: "bg-slate-950 hover:bg-slate-800",
    glow: "bg-cyan-200",
    icon: "✦",
  },
  VIOLET: {
    accent: "from-violet-500 via-purple-500 to-fuchsia-500",
    soft: "bg-violet-50",
    text: "text-violet-700",
    border: "border-violet-100",
    button: "bg-violet-600 hover:bg-violet-700",
    glow: "bg-violet-200",
    icon: "✧",
  },
  GREEN: {
    accent: "from-emerald-400 via-green-500 to-teal-500",
    soft: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-100",
    button: "bg-emerald-600 hover:bg-emerald-700",
    glow: "bg-emerald-200",
    icon: "✓",
  },
  ORANGE: {
    accent: "from-orange-400 via-amber-500 to-yellow-500",
    soft: "bg-orange-50",
    text: "text-orange-700",
    border: "border-orange-100",
    button: "bg-orange-600 hover:bg-orange-700",
    glow: "bg-orange-200",
    icon: "⚡",
  },
  RED: {
    accent: "from-red-400 via-rose-500 to-pink-500",
    soft: "bg-red-50",
    text: "text-red-700",
    border: "border-red-100",
    button: "bg-red-600 hover:bg-red-700",
    glow: "bg-red-200",
    icon: "!",
  },
  DARK: {
    accent: "from-slate-400 via-slate-600 to-slate-800",
    soft: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
    button: "bg-slate-900 hover:bg-slate-800",
    glow: "bg-slate-200",
    icon: "◉",
  },
};

const labels: Record<string, string> = {
  ANNOUNCEMENT: "Official Announcement",
  SUCCESS: "Good News",
  OFFER: "Exclusive Offer",
  WARNING: "Important Notice",
  MAINTENANCE: "Maintenance Update",
};

export default function UserPopup() {
  const [popup, setPopup] = useState<Popup | null>(null);
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadPopup() {
      try {
        const response = await fetch("/api/popups", {
          cache: "no-store",
        });

        if (!response.ok) return;

        const data = await response.json();

        const nextPopup = Array.isArray(data?.popups)
          ? data.popups[0]
          : data?.popup;

        if (!nextPopup || cancelled) return;

        setPopup(nextPopup);

        window.setTimeout(() => {
          if (!cancelled) setVisible(true);
        }, 120);
      } catch {
        // Ignore popup loading errors.
      }
    }

    loadPopup();

    return () => {
      cancelled = true;
    };
  }, []);

  const trackEvent = useCallback(
    (type: "CLICK" | "DISMISS") => {
      if (!popup) return;

      fetch("/api/popups/event", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          popupId: popup.id,
          type,
        }),
      }).catch(() => {});
    },
    [popup]
  );

  const closePopup = useCallback(() => {
    if (!popup || closing) return;

    trackEvent("DISMISS");
    setClosing(true);
    setVisible(false);

    window.setTimeout(async () => {
      try {
        await fetch("/api/popups/dismiss", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            popupId: popup.id,
          }),
        });
      } catch {
        // Ignore dismissal errors.
      }

      setPopup(null);
      setClosing(false);
    }, 350);
  }, [popup, closing, trackEvent]);

  const openButton = useCallback(() => {
    if (!popup?.buttonUrl) return;

    trackEvent("CLICK");

    if (
      popup.buttonUrl.startsWith("http://") ||
      popup.buttonUrl.startsWith("https://")
    ) {
      window.open(
        popup.buttonUrl,
        "_blank",
        "noopener,noreferrer"
      );
    } else {
      window.location.href = popup.buttonUrl;
    }
  }, [popup, trackEvent]);

  useEffect(() => {
    if (!popup || !visible) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePopup();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [popup, visible, closePopup]);

  useEffect(() => {
    if (!popup?.autoClose || popup.autoClose <= 0 || !visible) {
      setRemaining(null);
      return;
    }

    setRemaining(popup.autoClose);

    const started = Date.now();

    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - started) / 1000);
      const left = Math.max(popup.autoClose! - elapsed, 0);

      setRemaining(left);

      if (left <= 0) {
        window.clearInterval(timer);
        closePopup();
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [popup?.id, popup?.autoClose, visible, closePopup]);

  if (!popup) return null;

  const theme = themes[popup.theme || "CYAN"] || themes.CYAN;
  const badge = labels[popup.type || "ANNOUNCEMENT"];

  const progress =
    remaining !== null && popup.autoClose
      ? (remaining / popup.autoClose) * 100
      : 100;

  return (
    <div
      className={`fixed inset-0 z-[99999] flex items-center justify-center overflow-y-auto p-3 transition-all duration-500 sm:p-6 ${
        visible && !closing
          ? "bg-slate-950/30 backdrop-blur-lg"
          : "pointer-events-none bg-transparent"
      }`}
    >
      {/* Background glow */}
      <div
        className={`pointer-events-none absolute left-1/2 top-1/2 h-[450px] w-[450px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[110px] transition-all duration-700 ${theme.glow} ${
          visible ? "scale-100 opacity-40" : "scale-50 opacity-0"
        }`}
      />

      {/* Main Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dreamsmm-popup-title"
        className={`relative my-auto w-full max-w-[475px] overflow-hidden rounded-[30px] border border-white/90 bg-white shadow-[0_35px_110px_rgba(15,23,42,0.20)] transition-all duration-500 sm:rounded-[34px] ${
          visible && !closing
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-10 scale-[0.96] opacity-0"
        }`}
      >
        {/* Top gradient line */}
        <div className={`absolute inset-x-0 top-0 z-20 h-[4px] bg-gradient-to-r ${theme.accent}`} />

        {/* Brand header */}
        <div className="flex items-center justify-between border-b border-slate-100/80 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <div className={`relative flex h-11 w-11 items-center justify-center rounded-[15px] bg-gradient-to-br ${theme.accent} text-lg font-black text-white shadow-lg`}>
              D
              <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-[3px] border-white bg-emerald-400" />
            </div>

            <div>
              <p className="text-[14px] font-black tracking-tight text-slate-950">
                DreamSMM
              </p>
              <p className="mt-0.5 text-[10px] font-medium tracking-wide text-slate-400">
                YOUR GROWTH PARTNER
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closePopup}
            aria-label="Close popup"
            className="group flex h-10 w-10 items-center justify-center rounded-full border border-slate-800 bg-slate-950 text-white shadow-[0_5px_18px_rgba(15,23,42,0.28)] transition-all duration-300 hover:rotate-90 hover:scale-110 hover:bg-black hover:shadow-[0_8px_25px_rgba(0,0,0,0.35)] active:scale-95"
          >
            <span className="text-xl leading-none">×</span>
          </button>
        </div>

        {/* Hero */}
        {popup.imageUrl ? (
          <div className="relative h-[190px] overflow-hidden bg-slate-100 sm:h-[225px]">
            <img
              src={popup.imageUrl}
              alt=""
              className="h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent" />

            <div className="absolute bottom-4 left-5">
              <span className="rounded-full border border-white/40 bg-white/90 px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-slate-700 shadow-sm backdrop-blur">
                DreamSMM Official
              </span>
            </div>
          </div>
        ) : (
          <div className="relative h-[175px] overflow-hidden bg-gradient-to-br from-[#f8fbff] via-white to-[#eef7ff] sm:h-[195px]">
            <div className={`absolute -right-16 -top-24 h-64 w-64 rounded-full blur-3xl opacity-60 ${theme.glow}`} />

            <div className="absolute -bottom-24 -left-12 h-52 w-52 rounded-full bg-violet-100/70 blur-3xl" />

            <div className="absolute right-9 top-8 h-24 w-24 rounded-full border border-slate-200/70" />
            <div className="absolute right-[60px] top-[60px] h-12 w-12 rounded-full border border-slate-200/70" />

            <div className="absolute right-12 top-12 flex h-[65px] w-[65px] items-center justify-center rounded-[23px] border border-white bg-white/90 text-3xl text-slate-800 shadow-[0_15px_40px_rgba(15,23,42,0.10)] backdrop-blur-xl">
              {theme.icon}
            </div>

            <div className="absolute bottom-7 left-6 sm:left-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-white bg-white/90 px-3 py-1.5 shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="text-[9px] font-extrabold uppercase tracking-[0.17em] text-slate-500">
                  A MESSAGE FOR YOU
                </span>
              </div>

              <p className="mt-3 text-[23px] font-black tracking-tight text-slate-950">
                Something important.
              </p>
              <p className="mt-1 text-[11px] font-medium text-slate-400">
                Stay informed. Stay ahead.
              </p>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="px-5 pb-6 pt-6 sm:px-8 sm:pb-8">
          {/* Category */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 ${theme.soft} ${theme.border} ${theme.text}`}>
              <span className="text-xs">{theme.icon}</span>
              <span className="text-[9px] font-extrabold uppercase tracking-[0.13em]">
                {badge}
              </span>
            </span>

            <span className="text-[9px] font-bold uppercase tracking-widest text-slate-300">
              OFFICIAL
            </span>
          </div>

          {/* Title */}
          <h2
            id="dreamsmm-popup-title"
            className="break-words text-[26px] font-black leading-[1.16] tracking-[-1px] text-slate-950 sm:text-[30px]"
          >
            {popup.title}
          </h2>

          <div className={`mt-4 h-[3px] w-12 rounded-full bg-gradient-to-r ${theme.accent}`} />

          {/* Message */}
          <p className="mt-4 whitespace-pre-wrap break-words text-[13px] leading-[1.9] text-slate-500 sm:text-[14px]">
            {popup.message}
          </p>

          {/* Information card */}
          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-slate-100 bg-gradient-to-r from-slate-50 to-white p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-slate-100">
              <span className="text-lg">✓</span>
            </div>

            <div>
              <p className="text-[11px] font-extrabold text-slate-800">
                You're receiving an official update
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                From the DreamSMM team.
              </p>
            </div>
          </div>

          {/* CTA */}
          {popup.buttonText && popup.buttonUrl && (
            <button
              type="button"
              onClick={openButton}
              className={`group mt-5 flex w-full items-center justify-center gap-3 rounded-2xl px-5 py-[16px] text-[13px] font-extrabold text-white shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 ${theme.button}`}
            >
              <span>{popup.buttonText}</span>

              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-base transition-all duration-300 group-hover:translate-x-1 group-hover:bg-white/25">
                →
              </span>
            </button>
          )}

          {/* Dismiss */}
          <button
            type="button"
            onClick={closePopup}
            className="mt-3 w-full rounded-xl py-3 text-[11px] font-bold text-slate-400 transition-all duration-200 hover:bg-slate-50 hover:text-slate-700"
          >
            Maybe later
          </button>

          {/* Footer */}
          <div className="mt-4 flex items-center justify-center gap-2">
            <span className="h-px w-7 bg-slate-100" />
            <span className="text-[8px] font-bold uppercase tracking-[0.22em] text-slate-300">
              DreamSMM · Built for growth
            </span>
            <span className="h-px w-7 bg-slate-100" />
          </div>

          {remaining !== null && (
            <p className="mt-3 text-center text-[10px] font-semibold text-slate-400">
              This notification closes in {remaining}s
            </p>
          )}
        </div>

        {/* Auto-close progress */}
        <div className="h-[3px] w-full overflow-hidden bg-slate-100">
          <div
            className={`h-full rounded-r-full bg-gradient-to-r ${theme.accent} transition-all duration-300`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}

