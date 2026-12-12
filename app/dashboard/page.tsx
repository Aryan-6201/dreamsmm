import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  UserRound,
  Wallet,
  Plus,
  BarChart3,
  Check,
  ClipboardList,
  Headphones,
  Sparkles,
  Zap,
  MessageCircle,
} from "lucide-react";

import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Sidebar from "@/app/components/Sidebar";
import OrderForm from "./OrderForm";
import LoginSplashCleanup from "@/app/components/LoginSplashCleanup";
import UserPopup from "@/app/components/UserPopup";
import BalanceCreditAnimation from "@/app/components/BalanceCreditAnimation";
import DailyRewardCard from "./DailyRewardCard";
export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;

  if (!token) redirect("/login");

  const session = await verifySession(token);

  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: {
      id: session.userId,
    },
    select: {
      name: true,
      email: true,
      balance: true,
    },
  });

  if (!user) redirect("/login");

  const balance = user.balance.toString();

  const [services, orderCount] = await Promise.all([
    prisma.service.findMany({
      where: {
        enabled: true,
      },
      orderBy: {
        id: "asc",
      },
    }),

    prisma.order.count({
      where: {
        userId: session.userId,
      },
    }),
  ]);

  const formattedServices = services.map((service) => ({
    id: service.id,
    name: service.name,
    platform: service.platform,
    category: service.category,
    description: service.description,
    rate: service.rate.toString(),
    min: service.min,
    max: service.max,
  }));

  return (
    <main className="min-h-screen w-full max-w-[100vw] overflow-x-hidden bg-[#eef9fa] text-slate-900 selection:bg-[#ffd84d] selection:text-slate-900">
      <LoginSplashCleanup />
      <UserPopup />
      <BalanceCreditAnimation />

      {/* =========================================================
          LIGHTWEIGHT PREMIUM BACKGROUND
          Kept visually similar, but avoids multiple huge blur layers.
      ========================================================= */}

      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-[#e5f5f6]" />

        <div className="absolute left-0 top-0 h-[420px] w-[420px] rounded-full bg-cyan-300/20 blur-[100px]" />

        <div className="absolute right-0 top-[10%] h-[360px] w-[360px] rounded-full bg-teal-300/15 blur-[100px]" />

        <div
          className="absolute inset-0 opacity-[.08]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(13,148,136,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(13,148,136,.06) 1px, transparent 1px)",
            backgroundSize: "70px 70px",
          }}
        />
      </div>

      {/* =========================================================
          SIDEBAR
      ========================================================= */}

      <Sidebar />

      {/* =========================================================
          MAIN
      ========================================================= */}

      <div className="relative z-10 w-full min-w-0 max-w-full overflow-x-hidden box-border lg:ml-[260px] lg:w-[calc(100%-260px)]">

        {/* Luxury beam */}

        <div className="relative h-[3px] overflow-hidden bg-gradient-to-r from-teal-500 via-cyan-400 to-[#ffd84d]">

          <div className="absolute inset-y-0 left-0 w-1/3 bg-white/70 blur-sm" />

        </div>

        <div className="mx-auto max-w-[1580px] px-4 py-4 sm:px-6 lg:px-8">          {/* =====================================================              STATS
          ===================================================== */}

          <section className="dashboard-stats mt-4 grid gap-4 sm:grid-cols-3">

            <PremiumStat
              icon={<UserRound className="h-4 w-4" />}
              value={user.name || "User"}
              label="Account"
              tone="teal"
            />

            <PremiumStat
              icon={<BarChart3 className="h-4 w-4" />}
              value={orderCount.toLocaleString()}
              label="Total orders"
              tone="cyan"
            />

            <PremiumStat
              icon={<Wallet className="h-4 w-4" />}
              value={`\u20B9${balance}`}
              label="Available balance"
              tone="aqua"
            />

          </section>

          {/* =====================================================
              MAIN WORKSPACE
          ===================================================== */}

          <section
            id="new-order"
            className="mt-4 grid w-full min-w-0 max-w-full items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,315px)]"
          >

            {/* ===================================================
                ORDER COMMAND CENTER
            =================================================== */}

            <section className="relative w-full min-w-0 max-w-full overflow-visible rounded-[32px] border border-white/80 bg-white/90 shadow-[0_25px_80px_rgba(15,23,42,.08)] backdrop-blur-xl backdrop-blur-sm">

              <div className="pointer-events-none absolute -inset-px rounded-[32px] bg-gradient-to-br from-cyan-200/30 via-transparent to-teal-200/20" />

              {/* Top reflection */}

              <div className="pointer-events-none absolute inset-x-[12%] top-0 h-px bg-gradient-to-r from-transparent via-cyan-300 to-transparent" />

              <div className="relative z-10 p-5 sm:p-7 lg:p-8">

                <div className="pointer-events-none absolute bottom-0 left-1/2 h-32 w-2/3 -translate-x-1/2 rounded-full bg-teal-400/[.08] blur-[70px]" />

                <OrderForm services={formattedServices} />

              </div>

            </section>

            {/* ===================================================
                PREMIUM RIGHT RAIL
            =================================================== */}

            <aside className="space-y-4">

              {/* =================================================
                          {/* =================================================
                  DAILY REWARD
              ================================================= */}

              <DailyRewardCard />

              {/* =================================================
                  QUICK ACTIONS
              ================================================= */}
              <div className="group rounded-[30px] border border-white/80 bg-white/90 p-6 shadow-[0_20px_60px_rgba(15,23,42,.07)] backdrop-blur-xl backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:shadow-[0_32px_90px_rgba(13,148,136,.12)]">

                <div className="flex items-center justify-between">

                  <div>

                    <p className="text-[7px] font-black uppercase tracking-[.22em] text-teal-500">
                      Control center
                    </p>

                    <h3 className="mt-1 text-base font-black text-slate-950">
                      Quick Actions
                    </h3>

                  </div>

                  <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-100 to-teal-100 text-teal-600 ring-1 ring-cyan-100">

                    <Sparkles className="h-4 w-4" />

                  </div>

                </div>

                <div className="mt-4 space-y-2">

                  <QuickLink
                    href="/services"
                    icon={<Zap className="h-4 w-4" />}
                    title="Browse Services"
                    description="Explore available services"
                  />

                  <QuickLink
                    href="/orders"
                    icon={<ClipboardList className="h-4 w-4" />}
                    title="Order History"
                    description="Track your orders"
                  />

                  <QuickLink
                    href="/tickets"
                    icon={<Headphones className="h-4 w-4" />}
                    title="Support Tickets"
                    description="Get help when needed"
                  />

                </div>

              </div>

              {/* =================================================
                  SUPPORT
              ================================================= */}

              <div className="group relative overflow-hidden rounded-[30px] border border-white/80 bg-white/90 p-6 shadow-[0_20px_65px_rgba(15,23,42,.07)] backdrop-blur-xl backdrop-blur-sm">

                <div className="pointer-events-none absolute -right-14 -top-14 h-36 w-36 rounded-full bg-cyan-300/20 blur-[55px]" />

                <div className="relative">

                  <div className="flex items-center justify-between">

                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-100 to-teal-100 shadow-sm text-teal-600 ring-1 ring-cyan-100">

                      <Headphones className="h-4 w-4" />

                    </div>

                    <span className="rounded-full border border-emerald-100 bg-emerald-50 px-2 py-1 text-[7px] font-black uppercase tracking-wider text-emerald-600">
                      Online
                    </span>

                  </div>

                  <h3 className="mt-4 text-sm font-black text-slate-950">
                    Need assistance?
                  </h3>

                  <p className="mt-1 text-[10px] font-medium leading-5 text-slate-500">
                    Need help with an order or account? Create a support ticket.
                  </p>

                  <a
                    href="/tickets"
                    className="group/support mt-4 flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-xs font-black text-slate-700 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-cyan-200 hover:bg-cyan-50 hover:text-teal-700"
                  >

                    Create Ticket

                    <ArrowUpRight className="h-3.5 w-3.5 transition group-hover/support:-translate-y-0.5 group-hover/support:translate-x-0.5" />

                  </a>

                </div>

              </div>

            </aside>

          </section>

          {/* =====================================================
              TRUST STRIP
          ===================================================== */}

          <section className="mt-6 grid gap-4 sm:grid-cols-3">

            <TrustItem
              icon={<Zap className="h-4 w-4" />}
              title="Fast ordering"
              text="Quick service selection"
            />

            <TrustItem
              icon={<Check className="h-4 w-4" />}
              title="Live catalog"
              text={`${services.length} active services`}
            />

            <TrustItem
              icon={<Headphones className="h-4 w-4" />}
              title="Support ready"
              text="Help whenever needed"
            />

          </section>

          {/* =====================================================
              FOOTER BRAND
          ===================================================== */}

          <div className="mt-7 flex items-center justify-center gap-3 text-[8px] font-black uppercase tracking-[.25em] text-slate-300">

            <span className="h-px w-14 bg-gradient-to-r from-transparent to-cyan-200" />

            DreamSMM

            <span className="h-px w-14 bg-gradient-to-l from-transparent to-teal-200" />

          </div>

          <footer className="mt-3 flex flex-col items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white/65 px-5 py-5 shadow-[0_12px_40px_rgba(15,23,42,.04)] backdrop-blur-xl text-[9px] font-medium text-slate-400 shadow-[0_10px_35px_rgba(13,148,136,.035)] backdrop-blur-sm sm:flex-row">

            <p>
              ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â© {new Date().getFullYear()} DreamSMM
            </p>

            <div className="flex items-center gap-4">

              <a
                href="/services"
                className="transition hover:text-teal-600"
              >
                Services
              </a>

              <a
                href="/orders"
                className="transition hover:text-teal-600"
              >
                Orders
              </a>

              <a
                href="/tickets"
                className="transition hover:text-teal-600"
              >
                Support
              </a>

              <span className="flex items-center gap-1.5">

                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,.6)]" />

                Operational

              </span>

            </div>

          </footer>

        </div>

      </div>
      <a
        href="https://wa.me/918271782948"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-green-600 text-white shadow-[0_12px_35px_rgba(22,163,74,.30)] transition duration-300 hover:scale-110 hover:bg-green-600"
      >
        <MessageCircle className="h-7 w-7" />
      </a>
    </main>
  );
}

/* =============================================================
   PREMIUM STAT - LUXURY FINTECH
============================================================= */

function PremiumStat({
  icon,
  value,
  label,
  tone,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  tone: "teal" | "cyan" | "aqua";
}) {
  const styles = {
    teal: {
      glow: "bg-amber-400/15",
      icon: "from-amber-200 via-amber-400 to-yellow-700",
      accent: "text-amber-300",
      border: "border-amber-300/20",
      shine: "via-amber-200/70",
      badge: "bg-amber-300/10 text-amber-200",
      orb: "border-amber-300/10",
    },
    cyan: {
      glow: "bg-sky-400/15",
      icon: "from-sky-200 via-cyan-400 to-blue-700",
      accent: "text-cyan-300",
      border: "border-cyan-300/20",
      shine: "via-cyan-200/70",
      badge: "bg-cyan-300/10 text-cyan-200",
      orb: "border-cyan-300/10",
    },
    aqua: {
      glow: "bg-emerald-400/20",
      icon: "from-emerald-200 via-emerald-400 to-teal-700",
      accent: "text-emerald-300",
      border: "border-emerald-300/25",
      shine: "via-emerald-200/70",
      badge: "bg-emerald-300/10 text-emerald-200",
      orb: "border-emerald-300/10",
    },
  }[tone];

  return (
    <div className={`dashboard-stat-card group relative isolate min-h-[100px] overflow-hidden rounded-[20px] border ${styles.border} bg-[#080f19] p-3.5 shadow-[0_12px_35px_rgba(2,6,23,.22)] transition-all duration-500 hover:-translate-y-1.5 hover:border-white/20 hover:shadow-[0_28px_75px_rgba(2,6,23,.32)] sm:min-h-[110px] sm:rounded-[22px] sm:p-4`}>

      {/* Ambient lighting */}
      <div className={`pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full ${styles.glow} blur-[65px] transition-all duration-700 group-hover:scale-125`} />

      {/* Decorative orbital rings */}
      <div className={`pointer-events-none absolute -right-10 -bottom-24 h-48 w-48 rounded-full border ${styles.orb}`} />
      <div className={`pointer-events-none absolute -right-3 -bottom-16 h-32 w-32 rounded-full border ${styles.orb}`} />

      {/* Top metallic reflection */}
      <div className={`absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent ${styles.shine} to-transparent opacity-80`} />

      {/* Shine sweep */}
      <div className="pointer-events-none absolute -left-1/2 top-0 h-full w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.045] to-transparent transition-all duration-1000 group-hover:left-[130%]" />

      <div className="relative z-10 flex h-full flex-col justify-between gap-3">

        <div className="flex items-center justify-between">
          <div className={`flex h-10 w-10 items-center justify-center rounded-[13px] bg-gradient-to-br ${styles.icon} text-slate-950 shadow-[0_8px_25px_rgba(0,0,0,.3)] ring-1 ring-white/20 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 sm:h-[54px] sm:w-[54px]`}>
            <span className="[&>svg]:h-5 [&>svg]:w-5 sm:[&>svg]:h-6 sm:[&>svg]:w-6">
              {icon}
            </span>
          </div>

          <span className={`rounded-full border border-white/[0.07] px-3 py-1 text-[8px] font-black uppercase tracking-[.18em] ${styles.badge}`}>
            {tone === "teal" ? "PROFILE" : tone === "cyan" ? "ACTIVITY" : "WALLET"}
          </span>
        </div>

        <div className="min-w-0">
          <p className="truncate text-[22px] font-black leading-none tracking-[-.055em] text-white sm:text-[25px]">
            {value}
          </p>

          <div className="mt-2 flex items-center gap-2">
            <span className={`h-1 w-5 rounded-full ${styles.glow}`} />
            <p className={`truncate text-[9px] font-black uppercase tracking-[.2em] ${styles.accent} sm:text-[10px]`}>
              {label}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}/* =============================================================
   QUICK LINK
============================================================= */

function QuickLink({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <a
      href={href}
      className="group flex items-center gap-3 rounded-2xl border border-slate-100 bg-white/80 p-4 shadow-[0_8px_25px_rgba(15,23,42,.04)] transition duration-300 hover:-translate-y-0.5 hover:border-teal-200 hover:bg-teal-50/70 hover:shadow-[0_14px_35px_rgba(13,148,136,.09)]"
    >

      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-50 to-teal-50 text-teal-600 shadow-sm ring-1 ring-cyan-100 transition duration-300 group-hover:scale-105">
        {icon}
      </div>

      <div className="min-w-0 flex-1">

        <p className="truncate text-xs font-black text-slate-800">
          {title}
        </p>

        <p className="mt-0.5 truncate text-[9px] font-medium text-slate-400">
          {description}
        </p>

      </div>

      <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-teal-600" />

    </a>
  );
}

/* =============================================================
   TRUST ITEM
============================================================= */

function TrustItem({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="group relative flex items-center gap-3 overflow-hidden rounded-[24px] border border-white/80 bg-white/75 px-5 py-4 shadow-[0_14px_45px_rgba(15,23,42,.055)] backdrop-blur-xl backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:bg-white/[.78] hover:shadow-[0_18px_50px_rgba(13,148,136,.08)]">

      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200 to-transparent opacity-0 transition group-hover:opacity-100" />

      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-teal-600 ring-1 ring-cyan-100 transition duration-300 group-hover:scale-105">
        {icon}
      </div>

      <div className="min-w-0">

        <p className="text-xs font-black text-slate-800">
          {title}
        </p>

        <p className="mt-0.5 text-[9px] font-medium text-slate-400">
          {text}
        </p>

      </div>

    </div>
  );
}