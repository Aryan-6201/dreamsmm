"use client";

import Script from "next/script";
import {
  FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { Mail, LockKeyhole, ArrowRight, Eye, EyeOff } from "lucide-react";

type GoogleIdApi = {
  initialize: (options: {
    client_id: string;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
    callback: (response: {
      credential?: string;
      error?: string;
    }) => void;
  }) => void;

  renderButton: (
    parent: HTMLElement,
    options: {
      type?: string;
      theme?: string;
      size?: string;
      text?: string;
      shape?: string;
      width?: number;
      logo_alignment?: string;
    }
  ) => void;

  disableAutoSelect?: () => void;
};

/* ============================================================
   GOOGLE WINDOW TYPE
============================================================ */

declare global {
  interface Window {
    google?: {
      accounts: {
        id?: GoogleIdApi;
      };
    };
  }
}

export default function Home() {
  const router = useRouter();

  const googleButtonRef =
    useRef<HTMLDivElement>(null);
  const googleInitializedRef = useRef(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [showLoginSplash, setShowLoginSplash] = useState(false);

  const [googleLoading, setGoogleLoading] =
    useState(false);

  const [googleReady, setGoogleReady] =
    useState(false);

  const [error, setError] =
    useState("");

  const busy =
    loading || googleLoading;

  function hideDashboardSplash() {
    document.getElementById("dreamsmm-login-splash")?.remove();
  }

  function showDashboardSplash() {
    const existing = document.getElementById("dreamsmm-login-splash");
    if (existing) return;

    const overlay = document.createElement("div");
    overlay.id = "dreamsmm-login-splash";
    overlay.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#082f49,#0e7490,#0891b2);";

    const box = document.createElement("div");
    box.style.cssText = "width:240px;text-align:center;";

    const logo = document.createElement("div");
    logo.style.cssText = "margin-bottom:28px;color:#fff;font-size:30px;font-weight:900;letter-spacing:-.04em;";
    logo.innerHTML = 'Dream<span style="color:#67e8f9">SMM</span>';

    const track = document.createElement("div");
    track.style.cssText = "height:4px;width:100%;overflow:hidden;border-radius:999px;background:rgba(255,255,255,.40);";

    const bar = document.createElement("div");
    bar.style.cssText = "height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#67e8f9,#ffffff);transition:width .35s ease-out;";

    track.appendChild(bar);
    box.appendChild(logo);
    box.appendChild(track);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => { bar.style.width = "100%"; });
    });
  }

  /* ============================================================
     NORMAL EMAIL LOGIN
  ============================================================ */

  async function handleLogin(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy) return;

    setError("");
    showDashboardSplash();
    setShowLoginSplash(true);
    setLoading(true);

    try {
      const response = await fetch(
        "/api/login",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      const data =
        await response
          .json()
          .catch(() => ({}));

      if (!response.ok) {
        hideDashboardSplash();
        setShowLoginSplash(false);
        setError(
          data.error ||
            "Invalid email or password."
        );
        return;
      }

      setLoading(false);
      hideDashboardSplash();
      router.replace("/dashboard");
      router.refresh();
      return;
    } catch {
      hideDashboardSplash();
      setShowLoginSplash(false);
      setError(
        "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  /* ============================================================
     GOOGLE CREDENTIAL LOGIN
  ============================================================ */

  async function handleGoogleCredential(
    credential: string
  ) {
    setError("");
    showDashboardSplash();
    setShowLoginSplash(true);
    setGoogleLoading(true);

    try {
      const response = await fetch(
        "/api/auth/google",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            credential,
          }),
        }
      );

      const rawResponse = await response.text();

      let data: {
        error?: string;
        details?: string;
      } = {};

      try {
        data = JSON.parse(rawResponse);
      } catch {
        console.error(
          "Google login returned a non-JSON response:",
          rawResponse
        );
      }

      if (!response.ok) {
        hideDashboardSplash();
        setShowLoginSplash(false);

        console.error("Google backend error:", {
          status: response.status,
          statusText: response.statusText,
          data,
        });

        setError(
          data.details
            ? `${data.error || "Google login failed."} ${data.details}`
            : data.error || `Google login failed (HTTP ${response.status}).`
        );

        return;
      }

      setLoading(false);
      hideDashboardSplash();
      router.replace("/dashboard");
      router.refresh();
      return;
    } catch (err) {
      hideDashboardSplash();
      setShowLoginSplash(false);
      console.error(
        "Google login request error:",
        err
      );

      setError(
        "Unable to connect to the server."
      );
    } finally {
      setGoogleLoading(false);
    }
  }

  /* ============================================================
     GOOGLE INITIALIZE
  ============================================================ */

  function initializeGoogle() {
    if (googleInitializedRef.current) return true;

    if (!window.google) {
      setGoogleReady(false);
      return false;
    }

    const clientId =
      process.env
        .NEXT_PUBLIC_GOOGLE_CLIENT_ID;

    if (!clientId) {
      setError(
        "Google login is not configured."
      );

      setGoogleReady(false);
      return false;
    }

    if (!googleButtonRef.current) {
      setGoogleReady(false);
      return false;
    }

    const googleId =
      window.google.accounts.id;

    if (
      !googleId ||
      typeof googleId.initialize !==
        "function"
    ) {
      setError(
        "Google Sign-In could not be initialized."
      );

      setGoogleReady(false);
      return false;
    }

    /* Avoid rendering multiple times */

    googleButtonRef.current.innerHTML =
      "";

    googleId.initialize({
      client_id: clientId,

      auto_select: false,

      cancel_on_tap_outside: true,

      callback: (response) => {
        if (
          response?.credential
        ) {
          handleGoogleCredential(
            response.credential
          );

          return;
        }

        setGoogleLoading(false);

        setError(
          "Google authentication failed."
        );
      },
    });

    googleId.renderButton(
      googleButtonRef.current,
      {
        type: "standard",
        theme: "filled_black",
        size: "large",
        text: "continue_with",
        shape: "pill",
        width: Math.max(200, Math.min(380, Math.floor(googleButtonRef.current.clientWidth - 16))),
        logo_alignment: "left",
      }
    );

    googleInitializedRef.current = true;
    setGoogleReady(true);

    return true;
  }

  /* ============================================================
     CUSTOM GOOGLE BUTTON
  ============================================================ */

  function handleGoogleLogin() {
    setError("");
    showDashboardSplash();

    if (!window.google) {
      setError(
        "Google Sign-In is still loading. Please try again."
      );

      return;
    }

    if (!googleReady) {
      const ready =
        initializeGoogle();

      if (!ready) {
        hideDashboardSplash();
        return;
      }
    }

    setGoogleLoading(true);

    window.setTimeout(() => {
      const button =
        googleButtonRef.current?.querySelector(
          "div[role='button']"
        ) as HTMLElement | null;

      if (button) {
        button.click();
        return;
      }

      setGoogleLoading(false);

      setError(
        "Google Sign-In is still loading. Please try again."
      );
    }, 50);
  }

  /* ============================================================
     LOAD GOOGLE SCRIPT
  ============================================================ */

  useEffect(() => {
    let cancelled = false;

    const checkGoogle = () => {
      if (cancelled) return;

      if (
        window.google &&
        googleButtonRef.current
      ) {
        initializeGoogle();
        return;
      }

      window.setTimeout(
        checkGoogle,
        300
      );
    };

    checkGoogle();

    return () => {
      cancelled = true;
    };
  }, []);

  /* ============================================================
     UI
  ============================================================ */

  return (
    <>

      <style jsx global>{`
        @keyframes dreamFloat {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          50% { transform: translate3d(0, -12px, 0) rotate(2deg); }
        }
        @keyframes dreamGlow {
          0%, 100% { opacity: .35; transform: scale(1); }
          50% { opacity: .65; transform: scale(1.08); }
        }
        @keyframes dreamShimmer {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(120%); }
        }
        .dream-float { animation: dreamFloat 5s ease-in-out infinite; }
        .dream-float-slow { animation: dreamFloat 7s ease-in-out infinite; }
        .dream-glow { animation: dreamGlow 4s ease-in-out infinite; }
        .dream-shimmer { position: relative; overflow: hidden; }
        .dream-shimmer::after {
          content: "";
          position: absolute;
          inset: 0 auto 0 -45%;
          width: 35%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.45), transparent);
          transform: skewX(-18deg);
          animation: dreamShimmer 3.8s ease-in-out infinite;
          pointer-events: none;
        }

        /* ========================================================
           DREAMSMM PREMIUM GLASS SYSTEM
           Responsive polish for mobile-first login and desktop hero.
        ======================================================== */
        :root {
          --dream-pink: #0891b2;
          --dream-rose: #22d3ee;
          --dream-peach: #0ea5e9;
          --dream-ink: #111827;
          --dream-muted: #64748b;
          --dream-glass: rgba(255, 255, 255, .78);
          --dream-glass-border: rgba(255, 255, 255, .86);
        }
        body { background: #f0fbfc; }
        ::selection { background: rgba(8, 145, 178, .22); color: #111827; }
        button, a, input { -webkit-tap-highlight-color: transparent; }
        button:focus-visible, a:focus-visible, input:focus-visible {
          outline: 3px solid rgba(8, 145, 178, .35);
          outline-offset: 3px;
        }
        input { min-width: 0; }
        .dream-glass-panel {
          background: var(--dream-glass);
          border: 1px solid var(--dream-glass-border);
          box-shadow: 0 24px 70px rgba(15,116,128, .12), inset 0 1px 0 rgba(255,255,255,.85);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
        }
        .dream-soft-card {
          background: rgba(255,255,255,.72);
          border: 1px solid rgba(255,255,255,.9);
          box-shadow: 0 12px 34px rgba(15,116,128,.08);
          transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease;
        }
        .dream-soft-card:hover {
          transform: translateY(-3px);
          border-color: rgba(34,211,238,.42);
          box-shadow: 0 18px 44px rgba(15,116,128,.13);
        }
        .dream-gradient-text {
          background: linear-gradient(100deg, #0e7490 0%, #06b6d4 48%, #0ea5e9 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }
        .dream-mobile-safe { padding-bottom: max(1rem, env(safe-area-inset-bottom)); }
        @media (max-width: 639px) {
          html { scroll-padding-top: 12px; }
          #login-card { scroll-margin-top: 12px; }
          #login-card > div:last-child { border-radius: 28px; }
          #login-card input { font-size: 16px; }
          #login-card button { touch-action: manipulation; }
          .dream-float, .dream-float-slow { opacity: .22 !important; }
        }
        @media (min-width: 640px) and (max-width: 1023px) {
          #login-card { max-width: 560px; margin-inline: auto; width: 100%; }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
          }
        }
        @supports not ((backdrop-filter: blur(1px))) {
          .dream-glass-panel { background: rgba(255,255,255,.94); }
        }
        /* End premium glass system. */

        /* Fine-grained surface tokens used by future DreamSMM sections. */
        .dream-surface-rose { background: rgba(255, 241, 246, .82); }
        .dream-surface-peach { background: rgba(255, 242, 232, .86); }
        .dream-surface-lilac { background: rgba(248, 240, 255, .82); }
        .dream-border-soft { border-color: rgba(255, 255, 255, .82); }
        .dream-shadow-soft { box-shadow: 0 16px 44px rgba(15,116,128, .10); }
        .dream-focus-ring:focus-visible { outline: 3px solid rgba(8, 145, 178, .38); outline-offset: 3px; }
        @media (max-width: 380px) {
          #login-card h2 { font-size: 27px; }
          #login-card .dream-shimmer { min-height: 52px; }
          #login-card { margin-inline: 0; }
        }
        @media (min-width: 1024px) {
          #login-card { max-width: 470px; width: 100%; justify-self: end; }
        }
        /* End reusable surface tokens. */
        html { scroll-behavior: smooth; }
      
        /* =========================================
           DREAMSMM COMPLETE UI POLISH
        ========================================= */

        html {
          scroll-behavior: smooth;
          scroll-padding-top: 20px;
        }

        body {
          overflow-x: hidden;
        }

        #login-card {
          width: 100%;
          max-width: 500px;
          justify-self: end;
          scroll-margin-top: 24px;
        }

        #login-card > div {
          box-sizing: border-box;
        }

        #login-card input {
          min-width: 0;
          font-size: 14px;
          transition: background .2s ease, border-color .2s ease, box-shadow .2s ease;
        }

        #login-card input:not(:disabled) {
          background-color: #ffffff;
        }

        #login-card input:focus {
          border-color: #0891b2;
          outline: none;
          box-shadow: 0 0 0 4px rgba(8,145,178,.09);
        }

        #login-card input:-webkit-autofill,
        #login-card input:-webkit-autofill:hover,
        #login-card input:-webkit-autofill:focus {
          -webkit-text-fill-color: #1e293b;
          transition: background-color 9999s ease-in-out 0s;
          box-shadow: 0 0 0 1000px #ffffff inset;
        }

        #login-card button[type="submit"] {
          min-height: 56px;
          border-radius: 17px;
        }

        #login-card > div:last-child {
          border-radius: 30px;
        }

        .dream-soft-card {
          border-radius: 17px;
          backdrop-filter: blur(12px);
        }

        .dream-soft-card:hover {
          transform: translateY(-3px);
        }

        main a,
        main button {
          -webkit-tap-highlight-color: transparent;
        }

        main button:focus-visible,
        main a:focus-visible {
          outline: 3px solid rgba(8,145,178,.35);
          outline-offset: 3px;
        }

        @media (min-width: 1024px) {
          #login-card {
            max-width: 480px;
          }

          #login-card h2 {
            font-size: 27px;
          }
        }

        @media (max-width: 1023px) {
          #login-card {
            max-width: 560px;
            justify-self: center;
            margin-inline: auto;
          }
        }

        @media (max-width: 639px) {
          #login-card {
            max-width: 100%;
          }

          #login-card > div:last-child {
            padding: 24px 20px;
            border-radius: 26px;
          }

          #login-card h2 {
            font-size: 25px;
          }

          main h1 {
            font-size: clamp(34px, 10vw, 46px);
            line-height: 1.08;
          }

          main header {
            margin-inline: 10px;
          }

          .dream-soft-card {
            padding: 10px 12px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
          }
        }

        /* =========================================
           END DREAMSMM UI POLISH
        ========================================= */

/* DREAMSMM PREMIUM LIVE UI */

/* GLOBAL */
:root {
  --dsmm-cyan: #06b6d4;
  --dsmm-teal: #0d9488;
  --dsmm-blue: #3b82f6;
  --dsmm-purple: #8b5cf6;
  --dsmm-pink: #ec4899;
  --dsmm-green: #10b981;
  --dsmm-dark: #0f172a;
}

html {
  scroll-behavior: smooth;
  scroll-padding-top: 30px;
}

body {
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
}

::selection {
  background: rgba(6,182,212,.25);
  color: #0f172a;
}

/* SECTION FOUNDATION */
main section[id] {
  position: relative;
  isolation: isolate;
  overflow: hidden;
}

main section[id] > * {
  position: relative;
  z-index: 1;
}

main section[id] h2 {
  letter-spacing: -.055em;
  text-wrap: balance;
}

main section[id] p {
  text-wrap: pretty;
}

/* AMBIENT LIGHT */
main section#features::before,
main section#how-it-works::before,
main section#reviews::before,
main section#support::before {
  content: "";
  position: absolute;
  z-index: 0;
  width: 350px;
  height: 350px;
  top: 10%;
  left: -160px;
  border-radius: 50%;
  background: rgba(6,182,212,.12);
  filter: blur(100px);
  pointer-events: none;
  animation: dsmmAmbient 12s ease-in-out infinite alternate;
}

main section#features::after,
main section#reviews::after {
  content: "";
  position: absolute;
  z-index: 0;
  width: 320px;
  height: 320px;
  right: -150px;
  bottom: 5%;
  border-radius: 50%;
  background: rgba(139,92,246,.10);
  filter: blur(100px);
  pointer-events: none;
  animation: dsmmAmbient 14s ease-in-out infinite alternate-reverse;
}

/* SECTION HEADINGS */
main section[id] h2 {
  color: #0f172a;
  line-height: 1.08;
}

main section[id] h2 span {
  background: linear-gradient(
    100deg,
    #0891b2,
    #06b6d4,
    #0d9488,
    #6366f1
  );
  background-size: 250% auto;
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
  animation: dsmmGradient 7s linear infinite;
}

/* WHY DREAMSMM - FEATURE CARDS */
main section#features .grid > div,
main section#features .grid > article {
  position: relative;
  overflow: hidden;
  border: 1px solid rgba(255,255,255,.95);
  border-radius: 25px;
  background: linear-gradient(
    145deg,
    rgba(255,255,255,.96),
    rgba(239,251,255,.80)
  );
  box-shadow:
    0 15px 45px rgba(8,145,178,.07),
    inset 0 1px 0 white;
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  transition:
    transform .4s cubic-bezier(.2,.8,.2,1),
    box-shadow .4s ease,
    border-color .4s ease;
}

main section#features .grid > div::before,
main section#features .grid > article::before {
  content: "";
  position: absolute;
  inset: 0 0 auto;
  height: 3px;
  background: linear-gradient(
    90deg,
    #06b6d4,
    #10b981,
    #6366f1,
    #ec4899
  );
  background-size: 250% 100%;
  opacity: .7;
  animation: dsmmGradient 6s linear infinite;
}

main section#features .grid > div:hover,
main section#features .grid > article:hover {
  transform: translateY(-9px);
  border-color: rgba(6,182,212,.4);
  box-shadow:
    0 28px 65px rgba(8,145,178,.14),
    0 5px 20px rgba(99,102,241,.07);
}

/* FEATURE ICONS */
main section#features .grid > div > div:first-child,
main section#features .grid > article > div:first-child {
  transition: transform .35s ease, filter .35s ease;
}

main section#features .grid > div:hover > div:first-child,
main section#features .grid > article:hover > div:first-child {
  transform: translateY(-4px) rotate(-5deg) scale(1.08);
  filter: drop-shadow(0 8px 12px rgba(6,182,212,.18));
}

/* HOW IT WORKS */
main section#how-it-works .grid > div,
main section#how-it-works .grid > article {
  position: relative;
  border: 1px solid rgba(255,255,255,.95);
  border-radius: 24px;
  background: rgba(255,255,255,.82);
  box-shadow: 0 14px 40px rgba(15,23,42,.055);
  backdrop-filter: blur(16px);
  transition: transform .35s ease, box-shadow .35s ease;
}

main section#how-it-works .grid > div:hover,
main section#how-it-works .grid > article:hover {
  transform: translateY(-7px);
  box-shadow: 0 25px 55px rgba(8,145,178,.12);
}

/* STEP NUMBERS */
main section#how-it-works .grid > div:first-child,
main section#how-it-works .grid > article:first-child {
  border-top: 3px solid #06b6d4;
}

main section#how-it-works .grid > div:nth-child(2),
main section#how-it-works .grid > article:nth-child(2) {
  border-top: 3px solid #10b981;
}

main section#how-it-works .grid > div:nth-child(3),
main section#how-it-works .grid > article:nth-child(3) {
  border-top: 3px solid #8b5cf6;
}

main section#how-it-works .grid > div:nth-child(4),
main section#how-it-works .grid > article:nth-child(4) {
  border-top: 3px solid #ec4899;
}

/* CUSTOMER STORIES */
main section#reviews .grid > div,
main section#reviews .grid > article {
  position: relative;
  overflow: hidden;
  border: 1px solid rgba(255,255,255,.95);
  border-radius: 25px;
  background: linear-gradient(
    145deg,
    rgba(255,255,255,.96),
    rgba(245,251,255,.88)
  );
  box-shadow: 0 18px 45px rgba(15,23,42,.06);
  transition: transform .35s ease, box-shadow .35s ease;
}

main section#reviews .grid > div:hover,
main section#reviews .grid > article:hover {
  transform: translateY(-8px) scale(1.015);
  box-shadow: 0 28px 65px rgba(8,145,178,.13);
}

main section#reviews .grid > div::after,
main section#reviews .grid > article::after {
  content: "";
  position: absolute;
  width: 120px;
  height: 120px;
  top: -70px;
  right: -60px;
  border-radius: 50%;
  background: rgba(34,211,238,.12);
  filter: blur(20px);
  pointer-events: none;
}

/* STAR COLOUR */
main section#reviews {
  --dsmm-star: #f59e0b;
}

main section#reviews .grid {
  gap: 22px;
}

/* FAQ */
main section#faq {
  background:
    radial-gradient(
      ellipse at 10% 20%,
      rgba(6,182,212,.08),
      transparent 45%
    ),
    radial-gradient(
      ellipse at 90% 80%,
      rgba(139,92,246,.07),
      transparent 45%
    );
}

main section#faq details,
main section#faq [data-faq],
main section#faq .faq-item {
  border: 1px solid rgba(255,255,255,.95);
  border-radius: 18px;
  background: rgba(255,255,255,.86);
  box-shadow: 0 10px 30px rgba(15,23,42,.045);
  transition: border-color .3s ease, box-shadow .3s ease, transform .3s ease;
}

main section#faq details:hover,
main section#faq [data-faq]:hover,
main section#faq .faq-item:hover {
  border-color: rgba(6,182,212,.4);
  box-shadow: 0 16px 38px rgba(8,145,178,.09);
  transform: translateY(-2px);
}

main section#faq details[open] {
  border-color: rgba(6,182,212,.45);
  box-shadow: 0 15px 40px rgba(8,145,178,.10);
}

main section#faq summary {
  cursor: pointer;
  list-style: none;
}

main section#faq summary::-webkit-details-marker {
  display: none;
}

/* SUPPORT / CTA */
main section#support {
  background:
    radial-gradient(circle at 15% 20%, rgba(34,211,238,.18), transparent 35%),
    radial-gradient(circle at 85% 80%, rgba(139,92,246,.16), transparent 35%),
    linear-gradient(135deg,#ecfeff,#eff6ff 50%,#f5f3ff);
}

main section#support > div {
  position: relative;
}

main section#support a,
main section#support button {
  box-shadow: 0 12px 30px rgba(8,145,178,.20);
}

main section#support a:hover,
main section#support button:hover {
  transform: translateY(-4px);
  box-shadow: 0 20px 40px rgba(8,145,178,.28);
}

/* GLOBAL GLASS CARDS */
.dream-soft-card {
  border: 1px solid rgba(255,255,255,.95);
  background: rgba(255,255,255,.78);
  box-shadow: 0 14px 35px rgba(15,116,128,.07);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  transition: transform .35s ease, box-shadow .35s ease;
}

.dream-soft-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 22px 48px rgba(8,145,178,.13);
}

/* PREMIUM BUTTONS */
main button,
main a {
  -webkit-tap-highlight-color: transparent;
}

main button:active,
main a:active {
  transform: scale(.98);
}

main button:focus-visible,
main a:focus-visible {
  outline: 3px solid rgba(6,182,212,.4);
  outline-offset: 4px;
}

/* ANIMATED GRADIENT */
.dream-gradient-text {
  background: linear-gradient(
    100deg,
    #0891b2,
    #06b6d4,
    #0d9488,
    #6366f1
  );
  background-size: 250% auto;
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
  animation: dsmmGradient 7s linear infinite;
}

/* FLOATING DECORATIONS */
.dream-float {
  animation: dsmmFloat 6s ease-in-out infinite;
}

.dream-float-slow {
  animation: dsmmFloat 9s ease-in-out infinite;
}

.dream-glow {
  animation: dsmmGlow 5s ease-in-out infinite;
}

/* SHIMMER */
.dream-shimmer {
  position: relative;
  overflow: hidden;
  isolation: isolate;
}

.dream-shimmer::after {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: -120%;
  width: 50%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255,255,255,.4),
    transparent
  );
  transform: skewX(-20deg);
  animation: dsmmShimmer 4s ease-in-out infinite;
  pointer-events: none;
}

/* NAVBAR */
main header {
  background: rgba(255,255,255,.88) !important;
  border-color: rgba(255,255,255,.95) !important;
  box-shadow: 0 14px 45px rgba(8,145,178,.09) !important;
  backdrop-filter: blur(25px);
}

main header nav a {
  position: relative;
}

main header nav a::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -7px;
  height: 2px;
  border-radius: 10px;
  background: linear-gradient(90deg,#06b6d4,#8b5cf6);
  transform: scaleX(0);
  transition: transform .3s ease;
}

main header nav a:hover::after {
  transform: scaleX(1);
}

/* LOGIN CARD */
#login-card {
  max-width: 500px;
  width: 100%;
}

#login-card > div:last-child {
  border: 1px solid rgba(255,255,255,.95);
  border-radius: 30px;
  background: rgba(255,255,255,.88);
  box-shadow: 0 30px 90px rgba(8,145,178,.14);
  backdrop-filter: blur(28px);
  -webkit-backdrop-filter: blur(28px);
  transition: box-shadow .35s ease;
}

#login-card > div:last-child:hover {
  box-shadow: 0 35px 100px rgba(8,145,178,.20);
}

#login-card input {
  min-width: 0;
  border-radius: 14px;
  transition: border-color .25s ease, box-shadow .25s ease;
}

#login-card input:focus {
  border-color: #06b6d4 !important;
  box-shadow: 0 0 0 4px rgba(6,182,212,.12);
  outline: none;
}

#login-card button[type="submit"] {
  min-height: 54px;
  border-radius: 16px;
  background-size: 200% 100%;
  box-shadow: 0 10px 30px rgba(8,145,178,.23);
  transition: transform .3s ease, box-shadow .3s ease;
}

#login-card button[type="submit"]:hover {
  box-shadow: 0 16px 38px rgba(8,145,178,.32);
  transform: translateY(-3px);
}

/* FOOTER */
main footer {
  position: relative;
  overflow: hidden;
  border-top: 1px solid rgba(255,255,255,.08);
}

main footer p {
  position: relative;
  z-index: 1;
}

/* ANIMATION KEYFRAMES */
@keyframes dsmmAmbient {
  0% {
    transform: translate3d(0,0,0) scale(1);
    opacity: .5;
  }
  100% {
    transform: translate3d(30px,-25px,0) scale(1.15);
    opacity: .9;
  }
}

@keyframes dsmmGradient {
  0% { background-position: 0% center; }
  100% { background-position: 250% center; }
}

@keyframes dsmmFloat {
  0%,100% { transform: translateY(0); }
  50% { transform: translateY(-12px); }
}

@keyframes dsmmGlow {
  0%,100% { opacity: .35; transform: scale(1); }
  50% { opacity: .8; transform: scale(1.12); }
}

@keyframes dsmmShimmer {
  0% { left: -120%; }
  55%,100% { left: 160%; }
}

/* TABLET */
@media (max-width: 1023px) {
  #login-card {
    max-width: 560px;
    margin-inline: auto;
    justify-self: center;
  }
}

/* MOBILE */
@media (max-width: 639px) {
  main section[id] {
    padding-left: 18px;
    padding-right: 18px;
  }

  main section[id] h2 {
    font-size: clamp(30px,8vw,40px);
    line-height: 1.12;
  }

  main section#features .grid > div,
  main section#features .grid > article,
  main section#how-it-works .grid > div,
  main section#how-it-works .grid > article,
  main section#reviews .grid > div,
  main section#reviews .grid > article {
    border-radius: 21px;
  }

  main section#features::before,
  main section#features::after,
  main section#reviews::before,
  main section#reviews::after {
    width: 200px;
    height: 200px;
    filter: blur(75px);
  }

  #login-card {
    max-width: 100%;
  }

  #login-card > div:last-child {
    border-radius: 25px;
  }

  #login-card input {
    font-size: 16px;
    min-height: 52px;
  }
}

/* ACCESSIBILITY */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: .01ms !important;
  }
}


/* DREAMSMM ADVANCED SHOWCASE */

.dsmm-showcase {
  isolation: isolate;
}

.dsmm-heading-gradient {
  background: linear-gradient(
    100deg,
    #0891b2,
    #06b6d4,
    #0d9488,
    #6366f1,
    #0891b2
  );
  background-size: 300% auto;
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
  animation: dsmmShowcaseGradient 8s linear infinite;
}

.dsmm-eyebrow {
  box-shadow: 0 10px 35px rgba(6,182,212,.10);
}

.dsmm-live-indicator {
  box-shadow: 0 0 0 5px rgba(16,185,129,.12);
  animation: dsmmLivePulse 2s ease-in-out infinite;
}

.dsmm-dashboard-grid {
  display: grid;
  grid-template-columns: 1.55fr 1fr 1fr;
  grid-template-rows: minmax(190px, auto) minmax(190px, auto);
  gap: 18px;
}

.dsmm-main-stat {
  grid-column: span 2;
  grid-row: span 2;
  min-height: 460px;
  background:
    radial-gradient(circle at 80% 20%,rgba(255,255,255,.18),transparent 27%),
    radial-gradient(circle at 15% 90%,rgba(20,184,166,.35),transparent 35%),
    linear-gradient(135deg,#0891b2 0%,#0e7490 40%,#164e63 100%);
  box-shadow:
    0 30px 80px rgba(8,145,178,.23),
    inset 0 1px 0 rgba(255,255,255,.20);
  isolation: isolate;
  transition: transform .4s ease, box-shadow .4s ease;
}

.dsmm-main-stat:hover {
  transform: translateY(-5px);
  box-shadow:
    0 40px 100px rgba(8,145,178,.29),
    inset 0 1px 0 rgba(255,255,255,.25);
}

.dsmm-grid-pattern {
  background-image:
    linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),
    linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);
  background-size: 42px 42px;
  mask-image: linear-gradient(to bottom,black,transparent 95%);
  pointer-events: none;
}

.dsmm-orb {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
  filter: blur(2px);
}

.dsmm-orb-one {
  width: 260px;
  height: 260px;
  right: -70px;
  top: 20px;
  background: rgba(103,232,249,.18);
  animation: dsmmOrbFloat 9s ease-in-out infinite;
}

.dsmm-orb-two {
  width: 180px;
  height: 180px;
  left: 30%;
  bottom: -100px;
  background: rgba(45,212,191,.20);
  animation: dsmmOrbFloat 12s ease-in-out infinite reverse;
}

.dsmm-live-pill {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  border: 1px solid rgba(255,255,255,.24);
  border-radius: 999px;
  padding: 9px 13px;
  background: rgba(255,255,255,.13);
  color: white;
  font-size: 9px;
  font-weight: 900;
  letter-spacing: .10em;
  backdrop-filter: blur(15px);
}

.dsmm-feature-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid rgba(255,255,255,.22);
  border-radius: 13px;
  padding: 11px 14px;
  background: rgba(255,255,255,.13);
  color: white;
  font-size: 11px;
  font-weight: 800;
  backdrop-filter: blur(12px);
  transition: background .3s ease, transform .3s ease;
}

.dsmm-feature-chip:hover {
  transform: translateY(-3px);
  background: rgba(255,255,255,.24);
}

.dsmm-wave-container {
  opacity: .9;
}

.dsmm-wave-line {
  stroke-dasharray: 1000;
  stroke-dashoffset: 1000;
  animation: dsmmWaveDraw 5s ease-in-out infinite alternate;
}

.dsmm-platform-float {
  position: absolute;
  z-index: 5;
  display: flex;
  width: 58px;
  height: 58px;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(255,255,255,.75);
  border-radius: 20px;
  background: rgba(255,255,255,.94);
  color: #0891b2;
  font-size: 25px;
  font-weight: 900;
  box-shadow: 0 15px 35px rgba(15,23,42,.15);
  animation: dsmmPlatformFloat 5s ease-in-out infinite;
}

.dsmm-platform-one {
  top: 28%;
  right: 12%;
  color: #ec4899;
}

.dsmm-platform-two {
  top: 48%;
  right: 25%;
  color: #ef4444;
  animation-delay: .7s;
}

.dsmm-platform-three {
  top: 64%;
  right: 9%;
  color: #111827;
  animation-delay: 1.3s;
}

.dsmm-platform-four {
  top: 55%;
  right: 39%;
  color: #0ea5e9;
  animation-delay: 1.8s;
}

.dsmm-side-card {
  position: relative;
  overflow: hidden;
  min-height: 190px;
  border-radius: 27px;
  padding: 25px;
  transition:
    transform .4s cubic-bezier(.2,.8,.2,1),
    box-shadow .4s ease,
    border-color .4s ease;
}

.dsmm-side-card:hover {
  transform: translateY(-7px);
}

.dsmm-card-dark {
  border: 1px solid rgba(255,255,255,.08);
  background:
    radial-gradient(circle at 100% 0%,rgba(6,182,212,.20),transparent 40%),
    linear-gradient(145deg,#0f172a,#164e63);
  box-shadow: 0 20px 50px rgba(15,23,42,.16);
}

.dsmm-card-dark:hover {
  box-shadow: 0 28px 60px rgba(8,145,178,.22);
}

.dsmm-card-white {
  border: 1px solid rgba(255,255,255,.95);
  background: linear-gradient(145deg,#fff,#f0fdff);
  box-shadow: 0 18px 50px rgba(8,145,178,.08);
}

.dsmm-card-white:hover {
  box-shadow: 0 28px 60px rgba(8,145,178,.15);
}

.dsmm-card-gradient {
  border: 1px solid rgba(255,255,255,.25);
  background:
    radial-gradient(circle at 90% 10%,rgba(255,255,255,.25),transparent 35%),
    linear-gradient(135deg,#0e7490,#0891b2,#6366f1);
  box-shadow: 0 20px 50px rgba(8,145,178,.18);
}

.dsmm-card-gradient:hover {
  box-shadow: 0 30px 65px rgba(8,145,178,.28);
}

.dsmm-card-icon {
  display: flex;
  width: 40px;
  height: 40px;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  font-size: 19px;
  font-weight: 900;
}

.dsmm-card-arrow {
  font-size: 20px;
  color: rgba(255,255,255,.65);
  transition: transform .3s ease;
}

.dsmm-side-card:hover .dsmm-card-arrow {
  transform: translate(4px,-4px);
}

.dsmm-mini-progress {
  height: 7px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(255,255,255,.13);
}

.dsmm-mini-progress span {
  display: block;
  width: 72%;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg,#22d3ee,#6ee7b7);
  animation: dsmmProgressGlow 3s ease-in-out infinite alternate;
}

.dsmm-social-tag {
  display: inline-flex;
  border: 1px solid #d9f3f6;
  border-radius: 999px;
  padding: 7px 10px;
  background: white;
  color: #475569;
  font-size: 9px;
  font-weight: 900;
  transition: background .25s ease, transform .25s ease;
}

.dsmm-social-tag:hover {
  transform: translateY(-2px);
  background: #ecfeff;
}

.dsmm-wallet-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #10b981;
  box-shadow: 0 0 0 5px rgba(16,185,129,.12);
  animation: dsmmLivePulse 2s infinite;
}

.dsmm-platform-strip {
  position: relative;
  overflow: hidden;
  border: 1px solid rgba(255,255,255,.95);
  border-radius: 30px;
  padding: 35px 20px;
  background:
    radial-gradient(circle at 10% 10%,rgba(34,211,238,.10),transparent 35%),
    radial-gradient(circle at 90% 90%,rgba(139,92,246,.09),transparent 35%),
    rgba(255,255,255,.75);
  box-shadow: 0 20px 60px rgba(8,145,178,.08);
  backdrop-filter: blur(20px);
}

.dsmm-platform-label {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  border: 1px solid #e5f1f5;
  border-radius: 17px;
  padding: 13px 18px;
  background: rgba(255,255,255,.92);
  color: #334155;
  font-size: 12px;
  font-weight: 900;
  box-shadow: 0 7px 20px rgba(15,23,42,.035);
  transition: transform .3s ease, box-shadow .3s ease;
}

.dsmm-platform-label span {
  font-size: 21px;
}

.dsmm-platform-label:hover {
  transform: translateY(-5px);
  box-shadow: 0 15px 30px rgba(8,145,178,.12);
}

@keyframes dsmmShowcaseGradient {
  0% { background-position: 0% center; }
  100% { background-position: 300% center; }
}

@keyframes dsmmLivePulse {
  0%,100% { opacity: 1; }
  50% { opacity: .45; }
}

@keyframes dsmmOrbFloat {
  0%,100% { transform: translate(0,0) scale(1); }
  50% { transform: translate(-25px,20px) scale(1.12); }
}

@keyframes dsmmPlatformFloat {
  0%,100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-13px) rotate(5deg); }
}

@keyframes dsmmWaveDraw {
  from { stroke-dashoffset: 1000; }
  to { stroke-dashoffset: 0; }
}

@keyframes dsmmProgressGlow {
  from { filter: brightness(.9); }
  to { filter: brightness(1.35); }
}

@media (max-width: 1023px) {
  .dsmm-dashboard-grid {
    grid-template-columns: 1fr 1fr;
  }

  .dsmm-main-stat {
    grid-column: span 2;
    grid-row: span 1;
    min-height: 430px;
  }
}

@media (max-width: 639px) {
  .dsmm-dashboard-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .dsmm-main-stat {
    grid-column: auto;
    min-height: 440px;
    padding: 24px;
    border-radius: 25px;
  }

  .dsmm-side-card {
    min-height: 180px;
    border-radius: 23px;
    padding: 22px;
  }

  .dsmm-platform-float {
    width: 43px;
    height: 43px;
    border-radius: 14px;
    font-size: 19px;
  }

  .dsmm-platform-one {
    top: 42%;
    right: 8%;
  }

  .dsmm-platform-two {
    top: 58%;
    right: 25%;
  }

  .dsmm-platform-three {
    top: 72%;
    right: 8%;
  }

  .dsmm-platform-four {
    top: 64%;
    right: 40%;
  }

  .dsmm-platform-strip {
    border-radius: 23px;
    padding: 28px 14px;
  }

  .dsmm-platform-label {
    padding: 11px 13px;
    font-size: 10px;
  }

  .dsmm-live-pill {
    padding: 8px;
    font-size: 8px;
  }

  .dsmm-wave-container {
    margin-top: 35px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dsmm-showcase *,
  .dsmm-showcase *::before,
  .dsmm-showcase *::after {
    animation: none !important;
    transition: none !important;
  }
}

/* END DREAMSMM ADVANCED SHOWCASE */



/* END DREAMSMM PREMIUM LIVE UI */




        /* Premium login card */
        .dsmm-login-shell { isolation: isolate; }
        .dsmm-login-aura { background: conic-gradient(from 180deg, rgba(6,182,212,.25), rgba(139,92,246,.22), rgba(16,185,129,.18), rgba(6,182,212,.25)); filter: blur(34px); opacity: .85; }
        .dsmm-login-panel { background: linear-gradient(145deg, rgba(255,255,255,.98), rgba(248,252,255,.94)); box-shadow: 0 32px 90px rgba(15,23,42,.13), 0 8px 24px rgba(8,145,178,.07), inset 0 1px 0 #fff; backdrop-filter: blur(28px); }
        .dsmm-login-panel::before { content: ""; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(circle at 100% 0%, rgba(34,211,238,.12), transparent 34%), radial-gradient(circle at 0% 100%, rgba(139,92,246,.07), transparent 32%); }
        .dsmm-login-topline { background: linear-gradient(90deg,#06b6d4,#8b5cf6,#10b981); box-shadow: 0 0 22px rgba(6,182,212,.35); }
        .dsmm-login-logo { background: linear-gradient(135deg,#0891b2,#06b6d4 48%,#6366f1); box-shadow: 0 12px 28px rgba(8,145,178,.25), inset 0 1px 0 rgba(255,255,255,.4); }
        .dsmm-login-submit { background: linear-gradient(100deg,#0891b2,#06b6d4 48%,#6366f1); background-size: 200% 100%; box-shadow: 0 14px 30px rgba(8,145,178,.24), inset 0 1px 0 rgba(255,255,255,.24); }
        .dsmm-login-submit:hover { background-position: 100% center; box-shadow: 0 20px 42px rgba(8,145,178,.28); }
        .dsmm-google-shell { border: 1px solid rgba(203,213,225,.8); background: linear-gradient(135deg,#fff,#f8fafc); box-shadow: 0 8px 24px rgba(15,23,42,.045); }
        .dsmm-google-shell:hover { border-color: rgba(6,182,212,.45); box-shadow: 0 12px 30px rgba(8,145,178,.10); }
        @media (max-width: 639px) { .dsmm-login-panel { border-radius: 26px; padding: 24px 20px; } .dsmm-login-aura { inset: -10px; } }

/* DREAMSMM PREMIUM LOGIN POWERSELL */

#login-card {
  perspective: 1200px;
}

#login-card > div:nth-child(2) {
  position: relative;
  overflow: hidden;
  border: 1px solid rgba(255,255,255,.95) !important;
  border-radius: 32px !important;
  padding: 34px !important;
  background:
    radial-gradient(circle at 100% 0%,rgba(34,211,238,.13),transparent 35%),
    radial-gradient(circle at 0% 100%,rgba(139,92,246,.08),transparent 35%),
    rgba(255,255,255,.94) !important;
  box-shadow:
    0 35px 100px rgba(8,145,178,.16),
    0 10px 35px rgba(15,23,42,.05),
    inset 0 1px 0 #fff !important;
  backdrop-filter: blur(30px);
  -webkit-backdrop-filter: blur(30px);
  transition: transform .4s ease, box-shadow .4s ease;
}

#login-card > div:nth-child(2):hover {
  transform: translateY(-4px);
  box-shadow:
    0 45px 110px rgba(8,145,178,.21),
    0 15px 40px rgba(15,23,42,.07) !important;
}

#login-card > div:nth-child(2)::after {
  content: "";
  position: absolute;
  top: 0;
  left: 15%;
  width: 70%;
  height: 3px;
  border-radius: 0 0 20px 20px;
  background: linear-gradient(90deg,#06b6d4,#8b5cf6,#ec4899,#06b6d4);
  background-size: 200% 100%;
  animation: dsmmLoginBorder 5s linear infinite;
  pointer-events: none;
}

#login-card h2 {
  font-size: 30px;
  font-weight: 950;
  letter-spacing: -.055em;
  color: #0f172a;
}

#login-card label {
  font-size: 11px;
  font-weight: 900;
  letter-spacing: .04em;
  color: #334155;
}

#login-card input {
  height: 58px;
  border: 1px solid #dce8ef !important;
  border-radius: 17px !important;
  background: rgba(255,255,255,.95) !important;
  padding-left: 46px;
  color: #0f172a !important;
  font-weight: 650;
  transition: all .3s ease;
}

#login-card input:hover {
  border-color: #67e8f9 !important;
}

#login-card input:focus {
  border-color: #06b6d4 !important;
  background: #fff !important;
  box-shadow:
    0 0 0 4px rgba(6,182,212,.11),
    0 8px 25px rgba(8,145,178,.07) !important;
  transform: translateY(-1px);
}

#login-card input::placeholder {
  color: #94a3b8;
  font-weight: 500;
}

#login-card button[type="submit"] {
  position: relative;
  min-height: 58px;
  border: 0;
  border-radius: 17px;
  background: linear-gradient(110deg,#0891b2,#06b6d4,#0e7490,#6366f1) !important;
  background-size: 250% 100% !important;
  box-shadow: 0 14px 30px rgba(8,145,178,.25);
  font-size: 14px;
  letter-spacing: .02em;
  transition: all .3s ease;
  animation: dsmmLoginGradient 7s ease infinite;
}

#login-card button[type="submit"]:hover:not(:disabled) {
  transform: translateY(-3px);
  box-shadow: 0 20px 40px rgba(8,145,178,.32);
}

#login-card button[type="submit"]:active {
  transform: scale(.98);
}

#login-card button[type="button"] {
  transition: all .25s ease;
}

#login-card button[type="button"]:hover {
  color: #0891b2;
}



#login-card > div:nth-child(2) > div:last-child {
  border-top-color: #e8f1f5;
  color: #64748b;
}

#login-card > div:nth-child(2) > div:last-child button {
  color: #0891b2;
  font-weight: 900;
}

@keyframes dsmmLoginGradient {
  0%,100% { background-position: 0% center; }
  50% { background-position: 100% center; }
}

@keyframes dsmmLoginBorder {
  to { background-position: 200% center; }
}

@media(max-width:639px) {
  #login-card > div:nth-child(2) {
    padding: 25px 21px !important;
    border-radius: 26px !important;
  }

  #login-card h2 {
    font-size: 27px;
  }

  #login-card input {
    height: 55px;
    font-size: 16px;
  }
}

@media(prefers-reduced-motion:reduce) {
  #login-card *,
  #login-card *::before,
  #login-card *::after {
    animation: none !important;
    transition: none !important;
  }
}


/* LOGIN MOBILE WIDTH FIX */
@media (max-width: 639px) {
  #login-card {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    box-sizing: border-box !important;
  }

  #login-card > div:nth-child(2) {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    box-sizing: border-box !important;
    padding: 22px 16px !important;
  }

  #login-card input,
  #login-card button[type="submit"] {
    width: 100% !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
  }
}
/* END DREAMSMM PREMIUM LOGIN POWERSELL */




`}</style>

      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={initializeGoogle}
      />

      {/*
        Premium UI direction:
        - login-first mobile flow
        - spacious glass card
        - cool aqua, cyan and teal surfaces
        - retain existing API routes and authentication handlers
      */}
      <main className="min-h-screen overflow-x-hidden bg-[#f0fbfc] text-slate-900">
        {/* ========================= HERO ========================= */}
        <section className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_18%_18%,rgba(255,255,255,.52),transparent_28%),radial-gradient(circle_at_85%_25%,rgba(255,255,255,.40),transparent_26%),linear-gradient(135deg,#f8feff_0%,#e4f9fb_38%,#d7f3f4_70%,#eff8ff_100%)]">
          <div className="pointer-events-none absolute inset-0">
            <div className="dream-glow absolute -left-32 -top-24 h-[520px] w-[520px] rounded-full bg-cyan-100/20 blur-3xl" />
            <div className="dream-glow absolute -right-32 top-24 h-[500px] w-[500px] rounded-full bg-white/15 blur-3xl" />
            <div className="absolute left-[45%] top-[40%] h-[400px] w-[400px] rounded-full bg-teal-100/10 blur-3xl" />
            <div
              className="absolute inset-0 opacity-[.16]"
              style={{
                backgroundImage:
                  "radial-gradient(circle, rgba(255,255,255,.9) 1px, transparent 1px)",
                backgroundSize: "28px 28px",
                maskImage: "linear-gradient(to bottom, black, transparent 80%)",
                WebkitMaskImage:
                  "linear-gradient(to bottom, black, transparent 80%)",
              }}
            />
            <div className="absolute left-[4%] top-[35%] h-24 w-24 rounded-full bg-white/10 blur-xl" />
            <div className="absolute right-[8%] top-[55%] h-32 w-32 rounded-full bg-white/10 blur-xl" />
            
            <div className="dream-float-slow absolute right-[8%] top-[31%] rotate-12 text-5xl opacity-60">&#x1F680;</div>
            <div className="absolute left-[4%] bottom-[13%] text-4xl opacity-50 animate-pulse">&#x1F4AC;</div>
            <div className="absolute right-[4%] bottom-[15%] text-4xl opacity-50 animate-pulse">&#x1F48E;</div>
          </div>

          {/* NAVBAR */}
          <header className="relative z-20 mx-auto mt-3 flex max-w-[1600px] items-center justify-between gap-4 rounded-[26px] border border-white/80 bg-white/85 px-4 py-3 shadow-[0_18px_60px_rgba(15,116,128,.10)] backdrop-blur-xl sm:mt-5 sm:px-7 lg:px-8">
            <a href="/" className="flex shrink-0 items-center gap-3" aria-label="DreamSMM home">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0891b2] to-[#0ea5e9] text-lg font-black text-white shadow-[0_10px_24px_rgba(8,145,178,.22)]">
                D
              </div>
              <div>
                <div className="text-xl font-black tracking-tight text-slate-950">
                  Dream<span className="text-cyan-700">SMM</span>
                </div>
                <div className="text-[9px] font-bold tracking-[.22em] text-slate-500">
                  SOCIAL MEDIA MARKETING
                </div>
              </div>
            </a>

            <nav className="hidden items-center gap-6 rounded-full border border-cyan-100 bg-white/80 px-7 py-3 text-xs font-black text-slate-700 shadow-sm backdrop-blur-xl lg:flex xl:gap-8">
              <a href="#features" className="transition hover:text-cyan-700">Services</a>
              <a href="#how-it-works" className="transition hover:text-cyan-700">How it works</a>
              <a href="#reviews" className="transition hover:text-cyan-700">Experience</a>
              <a href="#support" className="transition hover:text-cyan-700">FAQ</a>
              <a href="#support" className="transition hover:text-cyan-700">Support</a>
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  document.getElementById("login-card")?.scrollIntoView({
                    behavior: "smooth",
                  })
                }
                className="dream-shimmer rounded-full bg-gradient-to-r from-[#0891b2] to-[#0ea5e9] px-5 py-2.5 text-xs font-black text-white shadow-[0_10px_25px_rgba(8,145,178,.22)] transition hover:-translate-y-0.5"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => router.push("/register")}
                className="hidden rounded-full border border-cyan-200 bg-cyan-50 px-5 py-2.5 text-xs font-black text-cyan-800 transition hover:bg-cyan-100 sm:inline-flex"
              >
                Sign up
              </button>
            </div>
          </header>


          {/* MAIN HERO */}
          <div className="relative z-10 mx-auto grid max-w-[1400px] items-center gap-10 px-4 pb-12 pt-5 sm:px-8 sm:pt-10 lg:grid-cols-[1.12fr_.88fr] lg:gap-12 lg:px-10 lg:pb-24 lg:pt-10">
            <div className="relative order-2 lg:order-1">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-100 bg-white/85 px-4 py-2 text-[10px] font-black uppercase tracking-[.16em] text-cyan-900 shadow-lg backdrop-blur-xl">
                <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,.55)]" />
                Trusted Social Media Marketing Platform
              </div>

              <h1 className="max-w-4xl text-[38px] font-black leading-[1.08] tracking-[-.05em] text-slate-950 sm:text-5xl lg:text-[60px]">
  Grow faster on every platform{" "}
  <span className="block">with <span className="bg-gradient-to-r from-cyan-600 via-teal-500 to-sky-500 bg-clip-text text-transparent">DreamSMM.</span></span>
</h1>

              <p className="mt-6 max-w-xl text-base font-medium leading-7 text-slate-600 sm:text-lg">
                Grow your Instagram, YouTube, Facebook, Telegram and other social channels
                with a simple dashboard, competitive pricing and a smooth ordering experience.
              </p>

              <div className="mb-7 flex flex-wrap gap-3">
                <div className="dream-soft-card rounded-2xl px-4 py-3 text-sm font-bold text-slate-700">
                  &#x26A1; <span className="text-cyan-700">Fast</span> Delivery
                </div>
                <div className="dream-soft-card rounded-2xl px-4 py-3 text-sm font-bold text-slate-700">
                  &#x25C8; <span className="text-cyan-700">Multiple</span> Services
                </div>
                <div className="dream-soft-card rounded-2xl px-4 py-3 text-sm font-bold text-slate-700">
                  &#x1F3A7; <span className="text-cyan-700">24/7</span> Support
                </div>
              </div>
              <div className="mt-9 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => router.push("/register")}
                  className="dream-shimmer rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-500 to-sky-500 px-7 py-4 text-sm font-black text-white shadow-[0_18px_45px_rgba(8,145,178,.24)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_55px_rgba(0,0,0,.25)]"
                >
Create Free Account &#x2192;
                </button>
                <a
                  href="#features"
                  className="rounded-2xl border border-cyan-200 bg-white/75 px-7 py-4 text-sm font-black text-cyan-900 shadow-sm backdrop-blur-md transition hover:bg-white"
                >
                  Explore Services
                </a>
              </div>

              <div className="mt-8 flex flex-wrap gap-6 text-xs font-bold text-slate-600">
                <span>Ã¢â‚¬Â¢ Fast delivery</span>
                <span>Ã¢â‚¬Â¢ Affordable prices</span>
                <span>Ã¢â‚¬Â¢ 24/7 support</span>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <div className="flex -space-x-2">
                  {["A","D","S","R"].map((name) => (
                    <div key={name} className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-cyan-500 to-teal-500 text-xs font-black text-white shadow-sm">
                      {name}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="text-sm tracking-wider text-amber-400">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
                  <p className="text-xs font-bold text-slate-600">Built for your social media growth</p>
                </div>
              </div>

              <div className="mt-6 max-w-lg rounded-2xl border border-cyan-100 bg-white/85 p-4 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-black text-slate-800">
                  <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                  DREAMSMM PLATFORM
                  <span className="ml-auto text-cyan-700">ALL-IN-ONE</span>
                </div>
                <p className="mt-2 text-sm font-medium text-slate-600">
                  Instagram &#183; YouTube &#183; Facebook &#183; Telegram &#183; TikTok
                </p>
              </div>
              <div className="pointer-events-none absolute -left-2 top-[7%] hidden text-4xl opacity-0 sm:block">
                &#x2728;
              </div>
            </div>

            {/* LOGIN CARD */}
            <div id="login-card" className="dsmm-login-shell relative order-1 scroll-mt-6 lg:order-2">
              <div className="dsmm-login-aura absolute -inset-5 rounded-[42px] blur-2xl" />

              <div className="dsmm-login-panel relative overflow-hidden rounded-[32px] border border-white/80 p-7 sm:p-9">
                <div className="dsmm-login-topline absolute left-1/2 top-0 h-1 w-2/3 -translate-x-1/2 rounded-full" />

                <div className="mb-8 flex items-center gap-4 text-left">
  <div className="dsmm-login-logo dream-glow flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-black text-white">
    D
  </div>
  <div className="min-w-0">
    <h2 className="text-[27px] font-black tracking-[-.04em] text-slate-950">
      Welcome back
    </h2>
    <p className="mt-1 text-sm font-medium leading-5 text-slate-500">
      Sign in to your DreamSMM account
    </p>
  </div>
</div>

                {error && (
                  <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold leading-5 text-red-600">
                    {error}
                  </div>
                )}

                <form onSubmit={handleLogin}>
                  <label htmlFor="email" className="mb-2 block text-[11px] font-extrabold uppercase tracking-[.12em] text-slate-600">
                    Email
                  </label>
                  <div className="relative mb-4">
                    <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      autoComplete="email"
                      required
                      disabled={busy}
                      className="h-14 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-sm font-semibold text-slate-800 outline-none transition focus:border-[#0891b2] focus:bg-white focus:ring-4 focus:ring-[#0891b2]/10 disabled:opacity-50"
                    />
                  </div>

                  <div className="mb-2 flex items-center justify-between">
                    <label htmlFor="login-password" className="text-[11px] font-extrabold uppercase tracking-[.12em] text-slate-600">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setError("Password recovery is not connected yet.")}
                      className="text-xs font-extrabold text-[#0891b2] transition hover:text-violet-600 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <div className="relative mb-5">
                    <LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="login-password"
                      name="dreamsmm_login_secret"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      required
                      disabled={busy}
                      className="h-14 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-16 text-sm font-semibold text-slate-800 outline-none transition focus:border-[#0891b2] focus:bg-white focus:ring-4 focus:ring-[#0891b2]/10 disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      disabled={busy}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl p-2 text-slate-400 transition hover:bg-[#ecfeff] hover:text-[#0891b2]"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="dsmm-login-submit dream-shimmer group h-14 w-full rounded-2xl text-sm font-black text-white transition duration-300 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="flex items-center justify-center gap-2">
                      {loading ? "Signing in..." : "Sign in"}
                      {!loading && <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />}
                    </span>
                  </button>
                </form>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-[9px] font-black tracking-[.18em] text-slate-400">OR</span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>
                {/* Google native authentication button */}
                <div className="w-full overflow-hidden rounded-full">
                  <div
                    ref={googleButtonRef}
                    id="google-native-button"
                    className="flex min-h-[52px] w-full items-center justify-center"
                    aria-label="Continue with Google"
                  />
                </div>
                {!googleReady && (
                  <p className="mt-2 text-center text-xs text-slate-400">
                    Google sign-in loads automatically when available.
                  </p>
                )}

                <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm font-medium text-slate-500">
                  Don&apos;t have an account?
                  <button
                    type="button"
                    onClick={() => router.push("/register")}
                    className="ml-1 font-black text-[#0891b2] hover:underline"
                  >
                    Sign up
                  </button>
                </div>
              </div>
            </div>
          </div>
        
          {/* DREAMSMM ADVANCED SHOWCASE */}

          <section className="dsmm-showcase relative z-10 mx-auto max-w-[1500px] px-4 pb-16 pt-10 sm:px-8 lg:px-10">

            <div className="mb-8 text-center">

              <div className="dsmm-eyebrow mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-white/80 px-5 py-2 text-[11px] font-black uppercase tracking-[.18em] text-cyan-800 shadow-lg backdrop-blur-xl">
                <span className="dsmm-live-indicator h-2 w-2 rounded-full bg-emerald-500"></span>
                DreamSMM Performance Hub
              </div>

              <h2 className="mx-auto max-w-4xl text-3xl font-black tracking-[-.055em] text-slate-950 sm:text-5xl lg:text-6xl">
                Your social growth.
                <span className="dsmm-heading-gradient block">
                  One powerful workspace.
                </span>
              </h2>

              <p className="mx-auto mt-5 max-w-2xl text-sm font-medium leading-7 text-slate-600 sm:text-base">
                Everything you need to manage social media services,
                monitor your orders and manage your account in one place.
              </p>

            </div>

            <div className="dsmm-dashboard-grid">

              {/* MAIN FEATURE CARD */}

              <div className="dsmm-main-stat relative overflow-hidden rounded-[32px] p-7 text-white sm:p-10 lg:p-12">

                <div className="dsmm-grid-pattern absolute inset-0 opacity-30"></div>

                <div className="dsmm-orb dsmm-orb-one"></div>
                <div className="dsmm-orb dsmm-orb-two"></div>

                <div className="relative z-10">

                  <div className="mb-9 flex items-center justify-between gap-4">

                    <div className="flex items-center gap-3">

                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-xl backdrop-blur-xl">
                        &#x25C8;
                      </div>

                      <div>
                        <p className="text-xs font-bold text-white/70">
                          YOUR SOCIAL MEDIA WORKSPACE
                        </p>

                        <p className="mt-1 text-sm font-black text-white">
                          DreamSMM Dashboard
                        </p>
                      </div>

                    </div>

                    <div className="dsmm-live-pill">
                      <span className="h-2 w-2 rounded-full bg-emerald-300"></span>
                      WORKSPACE PREVIEW
                    </div>

                  </div>

                  <p className="text-sm font-bold text-white/75">
                    Everything under control
                  </p>

                  <h3 className="mt-3 max-w-2xl text-4xl font-black leading-[1.08] tracking-[-.05em] sm:text-6xl lg:text-7xl">
                    Grow smarter.
                    <span className="block text-cyan-100">
                      Manage faster.
                    </span>
                  </h3>

                  <p className="mt-6 max-w-lg text-sm font-medium leading-7 text-white/75 sm:text-base">
                    Discover services, place orders, manage your wallet
                    and follow your order progress from one simple dashboard.
                  </p>

                  <div className="mt-8 flex flex-wrap gap-3">

                    <div className="dsmm-feature-chip">
                      <span>&#x26A1;</span>
                      Fast ordering
                    </div>

                    <div className="dsmm-feature-chip">
                      <span>&#x25C8;</span>
                      Multiple services
                    </div>

                    <div className="dsmm-feature-chip">
                      <span>&#x2197;</span>
                      Order tracking
                    </div>

                  </div>

                  <div className="dsmm-wave-container mt-12">

                    <svg viewBox="0 0 700 150" preserveAspectRatio="none" className="h-28 w-full">

                      <defs>
                        <linearGradient id="dsmmWaveGradient" x1="0" x2="1">
                          <stop offset="0%" stopColor="#67e8f9" />
                          <stop offset="50%" stopColor="#ffffff" />
                          <stop offset="100%" stopColor="#a7f3d0" />
                        </linearGradient>
                      </defs>

                      <path
                        d="M0 115 C80 95 110 130 180 90 S290 110 360 65 S470 95 530 45 S630 70 700 15"
                        fill="none"
                        stroke="url(#dsmmWaveGradient)"
                        strokeWidth="4"
                        strokeLinecap="round"
                        className="dsmm-wave-line"
                      />

                      <path
                        d="M0 115 C80 95 110 130 180 90 S290 110 360 65 S470 95 530 45 S630 70 700 15 L700 150 L0 150 Z"
                        fill="url(#dsmmWaveGradient)"
                        opacity=".12"
                      />

                    </svg>

                  </div>

                </div>

                {/* FLOATING PLATFORM ICONS */}

                <div className="dsmm-platform-float dsmm-platform-one">&#x25CE;</div>
                <div className="dsmm-platform-float dsmm-platform-two">&#x25B6;</div>
                <div className="dsmm-platform-float dsmm-platform-three">&#x266B;</div>
                <div className="dsmm-platform-float dsmm-platform-four">&#x27A4;</div>

              </div>

              {/* SIDE CARDS */}

              <div className="dsmm-side-card dsmm-card-dark">

                <div className="flex items-center justify-between">

                  <div className="flex items-center gap-3">
                    <div className="dsmm-card-icon bg-cyan-400/15 text-cyan-300">
                      &#x25C8;
                    </div>

                    <span className="text-sm font-bold text-white/75">
                      Order management
                    </span>
                  </div>

                  <span className="dsmm-card-arrow">&#x2197;</span>

                </div>

                <h3 className="mt-7 text-3xl font-black tracking-tight text-white">
                  Track orders
                </h3>

                <p className="mt-2 text-xs leading-6 text-white/55">
                  Follow your order progress from your dashboard.
                </p>

                <div className="dsmm-mini-progress mt-6">
                  <span></span>
                </div>

                <div className="mt-3 flex justify-between text-[10px] font-bold text-white/50">
                  <span>ORDER OVERVIEW</span>
                  <span>YOUR ACCOUNT</span>
                </div>

              </div>

              <div className="dsmm-side-card dsmm-card-white">

                <div className="flex items-center justify-between">

                  <div className="flex items-center gap-3">
                    <div className="dsmm-card-icon bg-emerald-100 text-emerald-700">
                      &#x25C9;
                    </div>

                    <span className="text-sm font-bold text-slate-600">
                      Service catalog
                    </span>
                  </div>

                  <span className="dsmm-card-arrow text-slate-400">&#x2197;</span>

                </div>

                <h3 className="mt-7 text-3xl font-black tracking-tight text-slate-900">
                  Explore services
                </h3>

                <p className="mt-2 text-xs leading-6 text-slate-500">
                  Browse available social media services and pricing.
                </p>

                <div className="mt-6 flex flex-wrap gap-2">

                  <span className="dsmm-social-tag">Instagram</span>
                  <span className="dsmm-social-tag">YouTube</span>
                  <span className="dsmm-social-tag">Telegram</span>
                  <span className="dsmm-social-tag">Facebook</span>

                </div>

              </div>

              <div className="dsmm-side-card dsmm-card-white">

                <div className="flex items-center gap-3">
                  <div className="dsmm-card-icon bg-violet-100 text-violet-700">
                    &#x25C7;
                  </div>

                  <span className="text-sm font-bold text-slate-600">
                    Account wallet
                  </span>
                </div>

                <h3 className="mt-7 text-3xl font-black tracking-tight text-slate-900">
                  Manage funds
                </h3>

                <p className="mt-2 text-xs leading-6 text-slate-500">
                  View your balance and available payment options.
                </p>

                <div className="mt-6 flex items-center gap-2">
                  <span className="dsmm-wallet-dot"></span>
                  <span className="text-xs font-bold text-emerald-700">
                    Account tools available
                  </span>
                </div>

              </div>

              <div className="dsmm-side-card dsmm-card-gradient">

                <div className="flex items-center justify-between">

                  <span className="text-xs font-black uppercase tracking-[.15em] text-white/75">
                    Built for creators
                  </span>

                  <span className="text-2xl">&#x2726;</span>

                </div>

                <h3 className="mt-7 text-3xl font-black leading-tight text-white">
                  Your next
                  <span className="block text-cyan-100">
                    growth journey.
                  </span>
                </h3>

                <button
                  type="button"
                  onClick={() => router.push("/register")}
                  className="mt-7 inline-flex items-center gap-3 rounded-full bg-white px-6 py-3 text-xs font-black text-cyan-900 shadow-xl transition hover:-translate-y-1 hover:shadow-2xl"
                >
                  Get started
                  <span className="text-base">&#x2192;</span>
                </button>

              </div>

            </div>

            {/* PLATFORM STRIP */}

            <div className="dsmm-platform-strip mt-10">

              <div className="text-center">

                <p className="text-[10px] font-black uppercase tracking-[.22em] text-cyan-700">
                  CONNECT WITH YOUR AUDIENCE
                </p>

                <h3 className="mt-3 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                  Every platform. One workspace.
                </h3>

              </div>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-5">

                <div className="dsmm-platform-label">
                  <span className="text-pink-500">&#x25CE;</span>
                  Instagram
                </div>

                <div className="dsmm-platform-label">
                  <span className="text-red-500">&#x25B6;</span>
                  YouTube
                </div>

                <div className="dsmm-platform-label">
                  <span className="text-blue-500">f</span>
                  Facebook
                </div>

                <div className="dsmm-platform-label">
                  <span className="text-sky-500">&#x27A4;</span>
                  Telegram
                </div>

                <div className="dsmm-platform-label">
                  <span className="text-slate-900">&#x266B;</span>
                  TikTok
                </div>

              </div>

            </div>

          </section>

          {/* END DREAMSMM ADVANCED SHOWCASE */


}
</section>

        {/*
          TRUST STRIP
          Quick trust indicators are kept directly after the hero so mobile
          visitors can understand the product without digging through the page.
        */}
        <div className="relative z-10 mx-auto -mt-1 max-w-6xl px-5 pb-14 sm:px-8">
          <div className="grid overflow-hidden rounded-3xl border border-white/80 bg-white/95 shadow-[0_24px_70px_rgba(0,0,0,.14)] ring-1 ring-white sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["\u26A1", "Instant Delivery", "Blazing Fast"],
              ["\uD83D\uDEE1", "Secure & Safe", "100% Protected"],
              ["\uD83D\uDC65", "Order Tracking", "Follow progress"],
              ["\uD83C\uDFA7", "24/7 Support", "Always Here"],
            ].map(([icon, title, sub]) => (
              <div key={title} className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 last:border-b-0 sm:border-r sm:last:border-r-0 lg:border-b-0">
                <div className="text-2xl">{icon}</div>
                <div>
                  <div className="text-sm font-black text-slate-900">{title}</div>
                  <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">{sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/*
          FEATURES
          Feature cards use consistent spacing and responsive grid breakpoints.
        */}
        <section id="features" className="scroll-mt-10 bg-white px-5 py-20 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="text-center">
              <span className="text-xs font-black uppercase tracking-[.2em] text-[#0891b2]">
                Why DreamSMM
              </span>
              <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
                Reasons to order SMM services from us
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-500">
                Simple tools, clear pricing and fast service for your everyday social media workflow.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["\u2728", "Best quality", "Reliable services and a smooth ordering experience."],
                ["\uD83D\uDCB3", "Many payment methods", "Convenient ways to add funds to your account."],
                ["\u20B9", "Affordable services", "Competitive pricing across the service catalog."],
                ["\u26A1", "Very quick delivery", "Fast order processing keeps your workflow moving."],
              ].map(([icon, title, description]) => (
                <div key={title} className="group relative overflow-hidden rounded-[28px] border border-cyan-100 bg-gradient-to-br from-white to-[#effbfb] p-6 shadow-[0_12px_35px_rgba(15,116,128,.06)] transition duration-300 hover:-translate-y-2 hover:border-cyan-200 hover:shadow-[0_22px_50px_rgba(15,116,128,.14)]">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-600 to-teal-600 text-xl text-white shadow-lg shadow-cyan-200">
                    {icon}
                  </div>
                  <h3 className="mt-5 text-base font-black">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="scroll-mt-10 bg-[#f0fbfc] px-5 py-20 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="text-center">
              <span className="text-xs font-black uppercase tracking-[.2em] text-[#0891b2]">
                Simple process
              </span>
              <h2 className="mt-3 text-3xl font-black sm:text-4xl">How to use our panel</h2>
            </div>

            <div className="mt-12 grid gap-5 md:grid-cols-4">
              {[
                ["01", "Sign up", "Create your account and log in."],
                ["02", "Deposit funds", "Add funds using a convenient payment option."],
                ["03", "Pick SMM services", "Choose a service, target link and quantity."],
                ["04", "Quick results", "Place the order and track its progress."],
              ].map(([number, title, description]) => (
                <div key={number} className="rounded-[26px] border border-white bg-white p-6 shadow-[0_14px_35px_rgba(15,116,128,.08)] ring-1 ring-cyan-100 transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_45px_rgba(15,116,128,.12)]">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0891b2] text-xs font-black text-white">
                    {number}
                  </div>
                  <h3 className="mt-5 font-black">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* WORKSPACE HIGHLIGHTS */}
        <section id="reviews" className="scroll-mt-10 bg-white px-5 py-20 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="text-center">
              <span className="text-xs font-black uppercase tracking-[.2em] text-[#0891b2]">
                The DreamSMM experience
              </span>
              <h2 className="mt-3 text-3xl font-black sm:text-4xl">
                Everything in one clear workflow
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-500">
                A straightforward workspace for discovering services, placing orders and managing your account.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["01", "Clear service discovery", "Browse the available catalog and review service details before ordering."],
                ["02", "Simple order placement", "Submit the target link and quantity through a guided order flow."],
                ["03", "Progress visibility", "Keep track of submitted orders from your account dashboard."],
                ["04", "Account management", "Manage your funds and account activity from one workspace."],
              ].map(([number, title, description]) => (
                <article key={number} className="group relative overflow-hidden rounded-[26px] border border-cyan-100 bg-gradient-to-br from-white via-white to-cyan-50/80 p-6 shadow-[0_14px_38px_rgba(8,145,178,.07)] transition duration-300 hover:-translate-y-2 hover:border-cyan-200 hover:shadow-[0_24px_55px_rgba(8,145,178,.14)]">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-600 to-blue-600 text-xs font-black text-white shadow-lg shadow-cyan-200/70">
                    {number}
                  </div>
                  <h3 className="mt-5 text-base font-black text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
                  <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-cyan-100">
                    <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all duration-500 group-hover:w-full" />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/*
          FAQ
          Keep answers easy to scan on small screens and maintain generous tap targets.
        */}
        <section id="support" className="scroll-mt-10 bg-[#f0fbfc] px-5 py-20 sm:px-8">
          <div className="mx-auto max-w-4xl">
            <div className="text-center">
              <span className="text-xs font-black uppercase tracking-[.2em] text-[#0891b2]">FAQ</span>
              <h2 className="mt-3 text-3xl font-black sm:text-4xl">Most Popular Questions</h2>
            </div>

            <div className="mt-10 space-y-3">
              {[
                "What is an SMM panel?",
                "What SMM services do you sell on your panel?",
                "Are SMM services on your panel safe to buy?",
                "How is the mass order feature used?",
                "How is the Drip-feed feature used?",
                "What does a mass order mean?",
              ].map((question) => (
                <details key={question} className="group rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-cyan-100">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-black">
                    {question}
                    <span className="text-xl text-[#0891b2] transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 pr-8 text-sm leading-6 text-slate-500">
                    Open a support ticket if you need more information about this feature or service.
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-gradient-to-r from-[#0e7490] via-[#0891b2] to-[#0e7490] px-5 py-16 text-center text-white">
          <h2 className="text-3xl font-black sm:text-4xl">Ready to grow?</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/80">
            Join DreamSMM and manage your social media orders from one simple workspace.
          </p>
          <button
            type="button"
            onClick={() => document.getElementById("login-card")?.scrollIntoView({ behavior: "smooth" })}
            className="mt-6 rounded-2xl bg-cyan-600 px-7 py-4 text-sm font-black text-slate-900 shadow-xl transition hover:-translate-y-1 hover:bg-cyan-100"
          >
            Get Started ?
          </button>
        </section>

        {/* FLOATING CONTACT Ã¢â‚¬â€ icon-only circular buttons */}
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3">
          <a
            href="https://t.me/"
            target="_blank"
            rel="noreferrer"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#229ED9] text-white shadow-xl transition duration-200 hover:-translate-y-1 hover:scale-105 hover:shadow-2xl"
            aria-label="Telegram"
            title="Telegram"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
              <path d="M21.7 4.3 18.5 19.4c-.24 1.07-.87 1.34-1.77.83l-4.9-3.61-2.36 2.27c-.26.26-.48.48-.98.48l.35-4.99 9.08-8.2c.4-.35-.09-.55-.62-.2L6.08 13.1l-4.82-1.51c-1.05-.33-1.07-1.05.22-1.56L20.33 2.8c.87-.32 1.63.21 1.37 1.5Z" />
            </svg>
          </a>
          <a
            href="https://wa.me/"
            target="_blank"
            rel="noreferrer"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl transition duration-200 hover:-translate-y-1 hover:scale-105 hover:shadow-2xl"
            aria-label="WhatsApp"
            title="WhatsApp"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
              <path d="M12.04 2a9.86 9.86 0 0 0-8.5 14.86L2.2 22l5.28-1.38A9.96 9.96 0 1 0 12.04 2Zm0 18.1a8.1 8.1 0 0 1-4.13-1.13l-.3-.18-3.13.82.84-3.05-.2-.31A8.1 8.1 0 1 1 12.04 20.1Zm4.45-6.07c-.24-.12-1.44-.71-1.66-.79-.22-.08-.38-.12-.54.12-.16.24-.62.79-.76.95-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.43-1.34-1.67-.14-.24-.02-.37.1-.49.1-.1.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.47-.4-.4-.54-.41h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.16 1.51.1.46-.07 1.44-.59 1.64-1.15.2-.57.2-1.05.14-1.15-.06-.1-.22-.16-.46-.28Z" />
            </svg>
          </a>
        </div>

        <footer className="bg-slate-950 px-5 py-10 text-center text-xs text-slate-400">
          <div className="text-lg font-black text-white">Dream<span className="text-cyan-300">SMM</span></div>
          <p className="mt-2">&copy; 2026 DreamSMM. All rights reserved.</p>
        </footer>
      </main>
    </>
  );
}





















