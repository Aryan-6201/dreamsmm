"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  ShoppingCart,
  Layers3,
  Wallet,
  RotateCcw,
  Headphones,
  ListOrdered,
  Code2,
  UserRound,
  LogOut,
  X,
  ChevronRight,
  Sparkles,
  Users,
  BookOpen,
  PanelLeft,
  Menu,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";

/* ============================================================
   MAIN MENU
============================================================ */

const mainItems = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: Home,
  },
  {
    label: "New Order",
    href: "/",
    icon: ShoppingCart,
  },
  {
    label: "Services",
    href: "/services",
    icon: Layers3,
  },
  {
    label: "Orders History",
    href: "/orders",
    icon: ListOrdered,
  },
  {
    label: "Balance",
    href: "/funds",
    icon: Wallet,
  },
  {
    label: "Refunds",
    href: "/orders/refunds",
    icon: RotateCcw,
  },
  {
    label: "Support Tickets",
    href: "/tickets",
    icon: Headphones,
    badge: 4,
  },
  {
    label: "Refill",
    href: "/refill",
    icon: RotateCcw,
  },
  {
    label: "Mass Order",
    href: "/massorder",
    icon: ListOrdered,
  },
  {
    label: "My Account",
    href: "/account",
    icon: UserRound,
  },
  {
    label: "Referrals",
    href: "/referrals",
    icon: Users,
  },
];

/* ============================================================
   TOOLS
============================================================ */

const toolItems = [
  {
    label: "API",
    href: "/api",
    icon: Code2,
  },
  {
    label: "Child Panel",
    href: "/child-panel",
    icon: PanelLeft,
  },
  {
    label: "Blog",
    href: "/blog",
    icon: BookOpen,
  },
  {
    label: "Affiliates",
    href: "/affiliates",
    icon: Users,
  },
  {
    label: "API Providers",
    href: "/admin/api-providers",
    icon: Zap,
  },
];

/* ============================================================
   SIDEBAR
============================================================ */

export default function Sidebar() {
  const pathname = usePathname();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [userName, setUserName] = useState("My Account");
  const [isAdmin, setIsAdmin] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;

        const name =
          data?.name ??
          data?.user?.name ??
          data?.username ??
          data?.user?.username;

        if (typeof name === "string" && name.trim()) {
          setUserName(name.trim());
        }
      })
      .catch(() => {
        // Keep the fallback label if the profile endpoint is unavailable.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /* ----------------------------------------------------------
     Lock body while mobile sidebar is open
  ---------------------------------------------------------- */

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  /* ----------------------------------------------------------
     Close mobile menu when resizing to desktop
  ---------------------------------------------------------- */

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  /* ----------------------------------------------------------
     Active route
  ---------------------------------------------------------- */

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/" || pathname === "/dashboard";
    }

    if (href === "/orders") {
      return (
        pathname === "/orders" ||
        pathname.startsWith("/orders/")
      );
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  };

  const closeMobile = () => {
    setMobileOpen(false);
  };

  return (
    <>
      {/* ======================================================
          MOBILE HEADER
      ====================================================== */}

      <header className="fixed inset-x-0 top-0 z-[90] flex h-[70px] items-center justify-between border-b border-cyan-100 bg-white/95 px-4 shadow-[0_6px_28px_rgba(13,148,136,.10)] backdrop-blur-md lg:hidden">

        <Link
          href="/dashboard"
          onClick={closeMobile}
          className="flex items-center gap-3"
        >
          <Brand />

          <div>
            <p className="text-[16px] font-black tracking-[-.035em] text-slate-950">
              Dream<span className="text-teal-600">SMM</span>
            </p>

            <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[.18em] text-slate-400">
              Premium Panel
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-100 bg-teal-50 text-teal-700 shadow-sm transition-all duration-300 hover:bg-teal-100 active:scale-95"
        >
          <Menu className="h-5 w-5" />
        </button>

      </header>

      {/* ======================================================
          MOBILE BACKDROP
      ====================================================== */}

      <div
        onClick={() => setMobileOpen(false)}
        className={`
          fixed inset-0 z-[100] bg-slate-950/20 backdrop-blur-[2px]
          transition-opacity duration-300 lg:hidden
          ${
            mobileOpen
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0"
          }
        `}
      />

      {/* ======================================================
          SIDEBAR
      ====================================================== */}

      <aside
        className={`
          fixed inset-y-0 left-0 z-[110]
          flex h-screen w-[min(400px,100vw)] max-w-[100vw] flex-col
          overflow-hidden
          border-r border-slate-200/80
          bg-[#f8fcfd]
          shadow-[18px_0_55px_rgba(15,23,42,.08)]
          transition-transform duration-300
          ease-[cubic-bezier(.22,1,.36,1)]
          sm:w-[400px]
          lg:w-[260px]
          lg:translate-x-0

          ${
            mobileOpen
              ? "translate-x-0"
              : "-translate-x-full"
          }
        `}
      >

        {/* ====================================================
            BACKGROUND EFFECTS
        ==================================================== */}

        <div className="pointer-events-none absolute inset-0 overflow-hidden">

          <div className="absolute -left-28 -top-28 h-72 w-72 rounded-full bg-cyan-200/25 blur-[90px]" />

          <div className="absolute -bottom-32 -right-28 h-80 w-80 rounded-full bg-teal-100/30 blur-[100px]" />

          <div
            className="absolute inset-0 opacity-[.04]"
            style={{
              backgroundImage:
                "radial-gradient(circle,#0d9488 .7px,transparent .7px)",
              backgroundSize: "22px 22px",
            }}
          />

        </div>

        {/* ====================================================
            BRAND HEADER
        ==================================================== */}

        <div className="relative flex h-[80px] shrink-0 items-center border-b border-cyan-100 bg-white/85 px-4 backdrop-blur-md">

          <Link
            href="/dashboard"
            onClick={closeMobile}
            className="group flex min-w-0 items-center gap-3"
          >

            <Brand />

            <div className="min-w-0">

              <p className="truncate text-[16px] font-black tracking-[-.035em] text-slate-950">
                Dream<span className="text-teal-600">SMM</span>
              </p>

              <div className="mt-0.5 flex items-center gap-1.5">

                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_7px_rgba(16,185,129,.5)]" />

                <span className="text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">
                  Online workspace
                </span>

              </div>

            </div>

          </Link>

          {/* Mobile close */}

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="ml-auto flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>

        </div>

        {/* ====================================================
            NAVIGATION
        ==================================================== */}

        <nav
          className="
            relative min-h-0 flex-1
            overflow-y-auto scrollbar-thin
            overscroll-contain
            px-3 pb-5 pt-4
            [scrollbar-width:thin]
            [scrollbar-color:#ddd6fe_transparent]
          "
        >

          {/* MAIN MENU */}

          <SectionTitle>
            Main Menu
          </SectionTitle>

          <div className="space-y-1.5">

            {mainItems.map((item) => (
              <NavItem
                key={item.href + item.label}
                label={item.label}
                href={item.href}
                icon={item.icon}
                active={isActive(item.href)}
                badge={item.badge}
                onClick={closeMobile}
              />
            ))}

          </div>

          {/* DIVIDER */}

          <div className="my-5 h-px bg-gradient-to-r from-transparent via-cyan-200 to-transparent" />

          {/* TOOLS */}

          <SectionTitle>
            Tools
          </SectionTitle>

          <div className="space-y-1.5">

            {toolItems.map((item) => (
              <NavItem
                key={item.href}
                label={item.label}
                href={item.href}
                icon={item.icon}
                active={isActive(item.href)}
                onClick={closeMobile}
              />
            ))}

          </div>

        </nav>

        {/* ====================================================
            BOTTOM ACCOUNT
        ==================================================== */}

        <div className="relative shrink-0 border-t border-slate-200/70 bg-white/95 p-3 backdrop-blur-xl">

          <Link
            href="/account"
            onClick={closeMobile}
            className="group flex min-h-[52px] items-center gap-3 rounded-2xl px-2.5 py-2 transition hover:bg-teal-50"
          >

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-50 text-slate-500 transition group-hover:bg-teal-100 group-hover:text-teal-600">
              <UserRound className="h-4 w-4" />
            </div>

            <div className="min-w-0 flex-1">

              <p className="truncate text-[12px] font-bold text-slate-800">
                {userName}
              </p>

              <p className="mt-0.5 text-[9px] font-medium text-slate-400">
                My Account
              </p>

            </div>

            <ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-500" />

          </Link>

          <button
            type="button"
            disabled={loggingOut}
            onClick={async () => {
              if (loggingOut) return;
              setLoggingOut(true);
              closeMobile();

              try {
                const response = await fetch("/api/logout", {
                  method: "POST",
                  credentials: "same-origin",
                  cache: "no-store",
                });

                if (!response.ok) {
                  throw new Error("Logout request failed");
                }
              } catch (error) {
                console.error("Sign out failed:", error);
              } finally {
                // Replace history so Back does not return to the protected page.
                window.location.replace("/login");
              }
            }}
            className="group mt-1 flex min-h-[46px] w-full items-center gap-3 rounded-2xl border border-transparent px-2.5 py-2 text-left transition hover:border-red-100 hover:bg-red-50 disabled:cursor-wait disabled:opacity-60"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-400 transition group-hover:bg-red-100 group-hover:text-red-600">
              <LogOut className="h-4 w-4" />
            </div>

            <span className="flex-1 text-[12px] font-semibold text-slate-600 transition group-hover:text-red-600">
              {loggingOut ? "Signing out..." : "Sign out"}
            </span>
            <ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-red-400" />
          </button>

        </div>

      </aside>

      {/* ======================================================
          MOBILE OFFSET
      ====================================================== */}

      <div className="h-[70px] lg:hidden" />
    </>
  );
}

/* =============================================================
   NAV ITEM
============================================================= */

function NavItem({
  label,
  href,
  icon: Icon,
  active,
  badge,
  onClick,
}: {
  label: string;
  href: string;
  icon: React.ElementType;
   active: boolean;
  badge?: number;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`
        group relative flex min-h-[48px] items-center gap-3
        overflow-hidden rounded-[15px] px-2.5
        transition-all duration-300

        ${
          active
            ? "border border-teal-100 bg-gradient-to-r from-teal-50 via-white to-cyan-50 text-teal-800 shadow-[0_6px_18px_rgba(13,148,136,.09)]"
            : "border border-transparent bg-transparent text-slate-700 hover:border-cyan-100 hover:bg-white hover:text-teal-700 hover:shadow-[0_5px_18px_rgba(13,148,136,.045)]"
        }
      `}
    >

      {/* Active indicator */}

      {/* Icon */}

      <span
        className={`
          flex h-10 w-10 shrink-0 items-center justify-center
          rounded-2xl transition-all duration-300

          ${
            active
              ? "bg-gradient-to-br from-teal-500 to-cyan-500 text-white shadow-[0_12px_32px_rgba(13,148,136,.22)]"
              : "bg-slate-50 text-slate-600 group-hover:bg-cyan-50 group-hover:text-teal-700"
          }
        `}
      >
        <Icon className="h-[19px] w-[19px]" />
      </span>

      {/* Text */}

      <span
        className={`
          flex-1 text-[13px] font-semibold leading-none
          ${
            active
              ? "text-teal-800"
              : "text-slate-700"
          }
        `}
      >
        {label}
      </span>

      {/* Badge */}

      {badge !== undefined && (
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-400 px-2 text-[10px] font-black text-white shadow-sm">
          {badge}
        </span>
      )}

      {/* Arrow */}

      <ChevronRight
        className={`
          h-4 w-4 shrink-0 transition-all duration-300

          ${
            active
              ? "text-teal-500"
              : "text-slate-300 opacity-0 group-hover:translate-x-0.5 group-hover:opacity-100 group-hover:text-teal-500"
          }
        `}
      />

    </Link>
  );
}

/* =============================================================
   SECTION TITLE
============================================================= */

function SectionTitle({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mb-2.5 px-2">

      <span className="text-[10px] font-black uppercase tracking-[.20em] text-slate-500">
        {children}
      </span>

    </div>
  );
}

/* =============================================================
   BRAND
============================================================= */

function Brand() {
  return (
    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-gradient-to-br from-teal-500 via-cyan-500 to-[#ffd84d] text-white shadow-[0_8px_22px_rgba(13,148,136,.24)]">

      <span className="relative z-10 text-2xl font-black tracking-tight">D</span>

      <span className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent" />

    </div>
  );
}






































