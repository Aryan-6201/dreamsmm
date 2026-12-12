"use client";

import Link from "next/link";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Command,
  CreditCard,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Globe,
  LayoutDashboard,
  LifeBuoy,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Menu,
  Moon,
  MoreHorizontal,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
  Wallet,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

/* =========================================================
   TYPES
========================================================= */

type UserRecord = {
  id?: string | number;
  name?: string | null;
  username?: string | null;
  email?: string | null;
  role?: string | null;
  status?: string | null;
  createdAt?: string | null;
  balance?: number | string | null;
};

type DepositRecord = {
  id?: string | number;
  amount?: number | string | null;
  status?: string | null;
  createdAt?: string | null;
  user?: {
    name?: string | null;
    username?: string | null;
    email?: string | null;
  } | null;
};

type DashboardStats = {
  totalUsers: number;
  activeUsers: number;
  admins: number;
  pendingDeposits: number;
  inactiveUsers: number;
  totalDepositsAmount: number;
};

type NavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  description?: string;
};

const NAVIGATION: NavigationItem[] = [
  {
    label: "Overview",
    href: "/admin",
    icon: LayoutDashboard,
    description: "Dashboard overview",
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: Users,
    description: "Manage customer accounts",
  },
  {
    label: "Deposits",
    href: "/admin/deposits",
    icon: Wallet,
    description: "Review deposit requests",
  },
  {
    label: "Services",
    href: "/admin/services",
    icon: Package,
    description: "Manage SMM services",
  },
  {
    label: "Categories",
    href: "/admin/categories",
    icon: ShoppingBag,
    description: "Organize services",
  },
  {
    label: "Discounts",
    href: "/admin/discounts",
    icon: Sparkles,
    description: "Manage offers",
  },
  {
    label: "Blog",
    href: "/admin/blog",
    icon: BookOpen,
    description: "Manage articles",
  },
  {
    label: "Popups",
    href: "/admin/popups",
    icon: Bell,
    description: "Manage announcements",
  },
  {
    label: "Payment settings",
    href: "/admin/settings",
    icon: Settings,
    description: "Payment configuration",
  },
  {
    label: "Referrals",
    href: "/admin/referrals",
    icon: Users,
    description: "Referral commissions and payouts",
  },
];

/* =========================================================
   HELPERS
========================================================= */

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-IN").format(value);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function getInitials(name?: string | null) {
  if (!name) return "U";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;

  return "An unexpected error occurred.";
}

function isActiveStatus(status?: string | null) {
  return String(status ?? "").toUpperCase() === "ACTIVE";
}

function isAdminRole(role?: string | null) {
  return String(role ?? "").toUpperCase() === "ADMIN";
}

function isPendingStatus(status?: string | null) {
  return String(status ?? "").toUpperCase() === "PENDING";
}

function getDisplayName(user: UserRecord) {
  return (
    user.name ||
    user.username ||
    user.email ||
    `User ${user.id ?? ""}`
  );
}

/* =========================================================
   SMALL REUSABLE COMPONENTS
========================================================= */

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-teal-600">
            {eyebrow}
          </p>
        )}

        <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>

        {description && (
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

function Badge({
  children,
  color = "slate",
}: {
  children: React.ReactNode;
  color?: "green" | "amber" | "red" | "blue" | "slate";
}) {
  const colors = {
    green:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300",
    amber:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300",
    red:
      "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300",
    blue:
      "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300",
    slate:
      "border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${colors[color]}`}
    >
      {children}
    </span>
  );
}

function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.025] dark:border-white/[0.08] dark:bg-[#111821] ${className}`}
    >
      {children}
    </section>
  );
}

function EmptyState({
  title,
  description,
  icon: Icon = Database,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400">
        <Icon size={21} />
      </div>

      <h3 className="mt-4 text-sm font-bold text-slate-800 dark:text-slate-100">
        {title}
      </h3>

      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500 dark:text-slate-400">
        {description}
      </p>
    </div>
  );
}

/* =========================================================
   STAT CARD
========================================================= */

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  accent,
  loading,
}: {
  title: string;
  value: number;
  description: string;
  icon: LucideIcon;
  accent: string;
  loading: boolean;
}) {
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-xl hover:shadow-teal-950/[0.06] dark:border-white/[0.08] dark:bg-[#111821] dark:hover:border-teal-500/30">
      <div
        className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${accent}`}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">
            {title}
          </p>

          <p className="mt-4 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
            {loading ? (
              <span className="inline-block h-9 w-16 animate-pulse rounded-lg bg-slate-100 dark:bg-white/10" />
            ) : (
              formatNumber(value)
            )}
          </p>

          <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>

        <div
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${accent.replace(
            "from-",
            "bg-"
          ).split(" ")[0]} bg-opacity-10 text-teal-700 ring-1 ring-black/[0.03] transition duration-300 group-hover:scale-110 dark:bg-white/5 dark:text-teal-300`}
        >
          <Icon size={20} strokeWidth={1.8} />
        </div>
      </div>
    </article>
  );
}

/* =========================================================
   ACTIVITY BAR CHART
   Uses actual current API counts, not invented history.
========================================================= */

function ActivityChart({
  stats,
}: {
  stats: DashboardStats;
}) {
  const rows = [
    {
      label: "All users",
      value: stats.totalUsers,
      color: "#0d9488",
    },
    {
      label: "Active",
      value: stats.activeUsers,
      color: "#10b981",
    },
    {
      label: "Admins",
      value: stats.admins,
      color: "#6366f1",
    },
    {
      label: "Deposits",
      value: stats.pendingDeposits,
      color: "#f59e0b",
    },
  ];

  const max = Math.max(1, ...rows.map((row) => row.value));

  return (
    <Panel className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-teal-600">
            Analytics
          </p>

          <h3 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">
            Account overview
          </h3>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Current totals from your admin APIs
          </p>
        </div>

        <Badge color="green">
          <Activity size={12} />
          Live snapshot
        </Badge>
      </div>

      <div className="mt-8 space-y-5">
        {rows.map((row) => {
          const width =
            row.value === 0
              ? 0
              : Math.max(3, (row.value / max) * 100);

          return (
            <div key={row.label}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {row.label}
                </span>

                <span className="text-xs font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {formatNumber(row.value)}
                </span>
              </div>

              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${width}%`,
                    backgroundColor: row.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-7 flex items-start gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.08]">
        <Activity
          size={14}
          className="mt-0.5 shrink-0 text-teal-600"
        />

        <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">
          Bars compare the current totals. They do not represent
          historical growth or daily activity.
        </p>
      </div>
    </Panel>
  );
}

/* =========================================================
   DONUT CHART
========================================================= */

function DonutChart({
  active,
  inactive,
  loading,
}: {
  active: number;
  inactive: number;
  loading: boolean;
}) {
  const total = active + inactive;
  const activePercent =
    total > 0 ? (active / total) * 100 : 0;

  const radius = 65;
  const circumference = 2 * Math.PI * radius;
  const activeLength =
    (activePercent / 100) * circumference;

  return (
    <Panel className="p-5 sm:p-6">
      <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-teal-600">
        Audience
      </p>

      <h3 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">
        Account status
      </h3>

      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Active vs other account statuses
      </p>

      <div className="relative mx-auto mt-7 grid h-48 w-48 place-items-center">
        <svg
          viewBox="0 0 160 160"
          className="h-48 w-48 -rotate-90"
          role="img"
          aria-label={`Active accounts ${activePercent.toFixed(1)} percent`}
        >
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="13"
            className="text-slate-100 dark:text-white/[0.07]"
          />

          {!loading && total > 0 && (
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="#0d9488"
              strokeWidth="13"
              strokeLinecap="round"
              strokeDasharray={`${activeLength} ${circumference}`}
              className="transition-all duration-700"
            />
          )}
        </svg>

        <div className="absolute text-center">
          <p className="text-3xl font-black tracking-tight text-slate-950 dark:text-white">
            {loading ? "—" : `${Math.round(activePercent)}%`}
          </p>

          <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Active
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-teal-50 p-3 dark:bg-teal-500/[0.08]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-teal-600" />

            <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
              Active
            </span>
          </div>

          <p className="mt-2 text-xl font-black text-slate-900 dark:text-white">
            {loading ? "—" : formatNumber(active)}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/[0.04]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-slate-400" />

            <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
              Other
            </span>
          </div>

          <p className="mt-2 text-xl font-black text-slate-900 dark:text-white">
            {loading ? "—" : formatNumber(inactive)}
          </p>
        </div>
      </div>
    </Panel>
  );
}

/* =========================================================
   QUICK ACTIONS
========================================================= */

function QuickAction({
  href,
  title,
  description,
  icon: Icon,
  color,
}: {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-lg hover:shadow-teal-950/[0.04] dark:border-white/[0.08] dark:bg-[#111821] dark:hover:border-teal-500/30"
    >
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${color}`}
      >
        <Icon size={19} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-sm font-extrabold text-slate-900 dark:text-white">
          {title}
        </span>

        <span className="mt-1 block text-[11px] leading-4 text-slate-500 dark:text-slate-400">
          {description}
        </span>
      </span>

      <ArrowRight
        size={16}
        className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-teal-600"
      />
    </Link>
  );
}

/* =========================================================
   USER TABLE
========================================================= */

function RecentUsers({
  users,
  loading,
  search,
}: {
  users: UserRecord[];
  loading: boolean;
  search: string;
}) {
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    const list = term
      ? users.filter((user) =>
          [
            user.name,
            user.username,
            user.email,
            user.role,
            user.status,
          ]
            .filter(Boolean)
            .some((value) =>
              String(value).toLowerCase().includes(term)
            )
        )
      : users;

    return list.slice(0, 6);
  }, [users, search]);

  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-white/[0.08] sm:p-6">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            User accounts
          </h3>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Latest entries returned by the users API
          </p>
        </div>

        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-teal-300 hover:text-teal-700 dark:border-white/10 dark:text-slate-300 dark:hover:text-teal-300"
        >
          All users
          <ArrowRight size={13} />
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4 p-6">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="flex animate-pulse gap-3">
              <div className="h-10 w-10 rounded-full bg-slate-100 dark:bg-white/10" />

              <div className="flex-1 space-y-2 py-1">
                <div className="h-3 w-1/3 rounded bg-slate-100 dark:bg-white/10" />
                <div className="h-2.5 w-1/2 rounded bg-slate-100 dark:bg-white/10" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description={
            search
              ? "Try a different search term."
              : "The users API returned no accounts."
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-white/[0.025]">
                <th className="px-5 py-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:px-6">
                  User
                </th>

                <th className="px-4 py-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  Role
                </th>

                <th className="px-4 py-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  Status
                </th>

                <th className="px-5 py-3 text-right text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:px-6">
                  Balance
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
              {filtered.map((user, index) => {
                const name = getDisplayName(user);
                const active = isActiveStatus(user.status);
                const role = isAdminRole(user.role)
                  ? "Admin"
                  : user.role || "User";

                return (
                  <tr
                    key={user.id ?? `${name}-${index}`}
                    className="transition hover:bg-slate-50/80 dark:hover:bg-white/[0.025]"
                  >
                    <td className="px-5 py-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-cyan-600 text-[11px] font-extrabold text-white">
                          {getInitials(name)}
                        </span>

                        <span className="min-w-0">
                          <span className="block max-w-[180px] truncate text-xs font-extrabold text-slate-900 dark:text-white">
                            {name}
                          </span>

                          <span className="mt-1 block max-w-[180px] truncate text-[10px] text-slate-500 dark:text-slate-400">
                            {user.email || user.username || "No email"}
                          </span>
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <Badge color={isAdminRole(user.role) ? "blue" : "slate"}>
                        {role}
                      </Badge>
                    </td>

                    <td className="px-4 py-4">
                      <Badge color={active ? "green" : "slate"}>
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            active ? "bg-emerald-500" : "bg-slate-400"
                          }`}
                        />
                        {user.status || "Unknown"}
                      </Badge>
                    </td>

                    <td className="px-5 py-4 text-right text-xs font-extrabold tabular-nums text-slate-900 dark:text-white sm:px-6">
                      {user.balance == null
                        ? "—"
                        : formatCurrency(Number(user.balance) || 0)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

/* =========================================================
   DEPOSIT TABLE
========================================================= */

function RecentDeposits({
  deposits,
  loading,
}: {
  deposits: DepositRecord[];
  loading: boolean;
}) {
  const latest = deposits.slice(0, 5);

  return (
    <Panel className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-white/[0.08] sm:p-6">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            Deposit queue
          </h3>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Requests returned by the deposits API
          </p>
        </div>

        <Link
          href="/admin/deposits"
          aria-label="View all deposits"
          className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-teal-300 hover:text-teal-700 dark:border-white/10 dark:hover:text-teal-300"
        >
          <ArrowRight size={16} />
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4 p-6">
          {[1, 2, 3].map((item) => (
            <div key={item} className="flex animate-pulse gap-3">
              <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-white/10" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-white/10" />
                <div className="h-2.5 w-1/3 rounded bg-slate-100 dark:bg-white/10" />
              </div>
            </div>
          ))}
        </div>
      ) : latest.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No deposit requests"
          description="No deposits were returned by the current API."
        />
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
          {latest.map((deposit, index) => {
            const name =
              deposit.user?.name ||
              deposit.user?.username ||
              deposit.user?.email ||
              `Deposit #${deposit.id ?? index + 1}`;

            const pending = isPendingStatus(deposit.status);

            return (
              <div
                key={deposit.id ?? index}
                className="flex items-center gap-3 p-4 transition hover:bg-slate-50/70 dark:hover:bg-white/[0.025] sm:px-5"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                  <CreditCard size={17} />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                    {name}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                    ID: {deposit.id ?? "Unavailable"}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs font-black tabular-nums text-slate-900 dark:text-white">
                    {deposit.amount == null
                      ? "—"
                      : formatCurrency(Number(deposit.amount) || 0)}
                  </p>

                  <div className="mt-1.5">
                    <Badge color={pending ? "amber" : "slate"}>
                      {deposit.status || "Unknown"}
                    </Badge>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="border-t border-slate-100 p-4 dark:border-white/[0.08]">
        <Link
          href="/admin/deposits"
          className="flex items-center justify-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs font-extrabold text-slate-700 transition hover:bg-teal-50 hover:text-teal-700 dark:bg-white/[0.035] dark:text-slate-300 dark:hover:bg-teal-500/[0.08] dark:hover:text-teal-300"
        >
          Open deposit management
          <ArrowRight size={14} />
        </Link>
      </div>
    </Panel>
  );
}

/* =========================================================
   MAIN ADMIN DASHBOARD
========================================================= */

export default function AdminDashboard() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [deposits, setDeposits] = useState<DepositRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [usersResponse, depositsResponse] = await Promise.all([
        fetch("/api/admin/users", {
          cache: "no-store",
        }),
        fetch("/api/admin/deposits", {
          cache: "no-store",
        }),
      ]);

      const usersData = await usersResponse.json();
      const depositsData = await depositsResponse.json();

      if (!usersResponse.ok) {
        throw new Error(
          usersData.error || "Could not load users."
        );
      }

      if (!depositsResponse.ok) {
        throw new Error(
          depositsData.error || "Could not load deposits."
        );
      }

      const nextUsers = Array.isArray(usersData.users)
        ? usersData.users
        : [];

      const nextDeposits = Array.isArray(depositsData.deposits)
        ? depositsData.deposits
        : [];

      setUsers(nextUsers);
      setDeposits(nextDeposits);
      setLastUpdated(new Date());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(
      "dreamsmm-admin-theme"
    );

    if (savedTheme === "dark") {
      setDarkMode(true);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(
      "dreamsmm-admin-theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  const stats = useMemo<DashboardStats>(() => {
    const activeUsers = users.filter((user) =>
      isActiveStatus(user.status)
    ).length;

    const admins = users.filter((user) =>
      isAdminRole(user.role)
    ).length;

    const inactiveUsers = Math.max(
      0,
      users.length - activeUsers
    );

    const totalDepositsAmount = deposits.reduce(
      (sum, deposit) => sum + (Number(deposit.amount) || 0),
      0
    );

    return {
      totalUsers: users.length,
      activeUsers,
      admins,
      pendingDeposits: deposits.filter((deposit) =>
        isPendingStatus(deposit.status)
      ).length,
      inactiveUsers,
      totalDepositsAmount,
    };
  }, [users, deposits]);

  const matchingActions = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return NAVIGATION;

    return NAVIGATION.filter((item) =>
      `${item.label} ${item.description || ""}`
        .toLowerCase()
        .includes(term)
    );
  }, [search]);

  const toggleTheme = () => {
    setDarkMode((current) => !current);
  };

  return (
    <main
      className={
        darkMode
          ? "dark min-h-screen bg-[#0b1016] text-slate-100"
          : "min-h-screen bg-[#f7f9fc] text-slate-900"
      }
    >
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <div className="min-h-screen lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
        {/* =================================================
            SIDEBAR
        ================================================= */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[250px] flex-col border-r border-slate-200/80 bg-white px-4 py-5 transition-transform duration-300 dark:border-white/[0.07] dark:bg-[#0e141c] lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
            sidebarOpen
              ? "translate-x-0"
              : "-translate-x-full"
          }`}
        >
          {/* Brand */}
          <Link
            href="/admin"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 rounded-xl px-2 py-1"
          >
            <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-teal-500 via-teal-600 to-cyan-600 text-lg font-black text-white shadow-lg shadow-teal-600/20">
              D

              <span className="absolute -bottom-2 -right-2 h-6 w-6 rounded-full bg-white/20 blur-sm" />
            </span>

            <span>
              <span className="block text-[18px] font-black tracking-tight text-slate-950 dark:text-white">
                Dream<span className="text-teal-600">SMM</span>
              </span>

              <span className="mt-0.5 block text-[9px] font-extrabold uppercase tracking-[0.2em] text-slate-400">
                Admin workspace
              </span>
            </span>

            <button
              type="button"
              aria-label="Close sidebar"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setSidebarOpen(false);
              }}
              className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 lg:hidden"
            >
              <X size={17} />
            </button>
          </Link>

          {/* Workspace selector */}
          <div className="mt-8 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/[0.07] dark:bg-white/[0.025]">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-teal-600 shadow-sm dark:bg-white/[0.06] dark:text-teal-300">
                <Globe size={17} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-extrabold text-slate-800 dark:text-slate-100">
                  Main workspace
                </span>

                <span className="mt-1 block text-[10px] text-slate-500">
                  DreamSMM Panel
                </span>
              </span>

              <ChevronDown
                size={14}
                className="text-slate-400"
              />
            </div>
          </div>

          {/* Navigation */}
          <div className="mt-8">
            <p className="mb-3 px-3 text-[9px] font-extrabold uppercase tracking-[0.2em] text-slate-400">
              Workspace
            </p>

            <nav className="space-y-1" aria-label="Admin navigation">
              {NAVIGATION.map((item) => {
                const Icon = item.icon;
                const active = item.href === "/admin";

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-bold transition duration-200 ${
                      active
                        ? "bg-teal-50 text-teal-700 dark:bg-teal-500/[0.12] dark:text-teal-300"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.045] dark:hover:text-white"
                    }`}
                  >
                    {active && (
                      <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-teal-600" />
                    )}

                    <Icon
                      size={17}
                      strokeWidth={active ? 2.3 : 1.8}
                    />

                    <span className="flex-1">{item.label}</span>

                    {item.label === "Deposits" &&
                      stats.pendingDeposits > 0 && (
                        <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[9px] font-black text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                          {stats.pendingDeposits}
                        </span>
                      )}

                    {active && (
                      <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Support card */}
          <div className="mt-auto">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 p-4 text-white dark:from-teal-950 dark:to-slate-900">
              <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-teal-500/20 blur-xl" />

              <div className="relative">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-teal-300">
                  <LifeBuoy size={18} />
                </span>

                <p className="mt-3 text-xs font-extrabold">
                  Need assistance?
                </p>

                <p className="mt-1 text-[10px] leading-5 text-slate-300">
                  Manage your panel from one central workspace.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="mt-4 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-xs font-bold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.05]"
            >
              {darkMode ? (
                <Sun size={17} />
              ) : (
                <Moon size={17} />
              )}

              <span className="flex-1 text-left">
                {darkMode ? "Light appearance" : "Dark appearance"}
              </span>

              <span
                className={`relative h-5 w-9 rounded-full transition ${
                  darkMode ? "bg-teal-600" : "bg-slate-200"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                    darkMode ? "left-[18px]" : "left-0.5"
                  }`}
                />
              </span>
            </button>

            <div className="mt-2 flex items-center gap-3 border-t border-slate-100 px-2 pt-4 dark:border-white/[0.07]">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-cyan-600 text-xs font-black text-white">
                A
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  Administrator
                </span>

                <span className="mt-1 block text-[10px] text-slate-500">
                  Control center
                </span>
              </span>

              <ShieldCheck
                size={17}
                className="text-emerald-500"
              />
            </div>
          </div>
        </aside>

        {/* =================================================
            MAIN CONTENT
        ================================================= */}
        <div className="min-w-0">
          {/* Topbar */}
          <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#0b1016]/90">
            <div className="flex min-h-[72px] items-center gap-3 px-4 sm:px-6 lg:px-9">
              <button
                type="button"
                aria-label="Open sidebar"
                onClick={() => setSidebarOpen(true)}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-600 lg:hidden dark:border-white/10 dark:text-slate-300"
              >
                <Menu size={19} />
              </button>

              <div className="hidden min-w-0 sm:block">
                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
                  <span>DreamSMM</span>
                  <span>/</span>
                  <span className="text-slate-700 dark:text-slate-200">
                    Overview
                  </span>
                </div>

                <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  Dashboard
                </p>
              </div>

              {/* Search */}
              <div className="relative ml-auto w-full max-w-[320px]">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search admin tools..."
                  aria-label="Search admin tools"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-10 text-xs font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-4 focus:ring-teal-500/10 dark:border-white/[0.08] dark:bg-white/[0.025] dark:text-white dark:focus:border-teal-500 dark:focus:bg-white/[0.04]"
                />

                <span className="absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[9px] font-bold text-slate-400 sm:flex dark:border-white/10 dark:bg-white/[0.04]">
                  <Command size={10} /> K
                </span>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-teal-300 hover:text-teal-700 dark:border-white/10 dark:text-slate-300"
              >
                {darkMode ? (
                  <Sun size={17} />
                ) : (
                  <Moon size={17} />
                )}
              </button>

              <button
                type="button"
                aria-label="Refresh dashboard"
                disabled={loading}
                onClick={() => void loadDashboard()}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-600 text-white shadow-lg shadow-teal-600/20 transition hover:bg-teal-700 disabled:opacity-60"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
            </div>
          </header>

          {/* Page content */}
          <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-9">
            {/* Welcome banner */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f766e] via-[#0d9488] to-[#0891b2] p-6 text-white shadow-xl shadow-teal-900/[0.12] sm:p-8 lg:p-9">
              <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/[0.06]" />

              <div className="absolute -bottom-28 right-1/3 h-60 w-60 rounded-full bg-cyan-300/[0.12] blur-3xl" />

              <div className="absolute right-12 top-8 hidden h-24 w-24 rotate-12 rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-md sm:block" />

              <div className="relative flex flex-col justify-between gap-7 xl:flex-row xl:items-end">
                <div className="max-w-2xl">
                  <Badge color="green">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Control center
                  </Badge>

                  <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl lg:text-[42px]">
                    Welcome back,
                    <br className="sm:hidden" /> Administrator.
                  </h1>

                  <p className="mt-3 max-w-xl text-sm leading-6 text-teal-50/90">
                    Your DreamSMM workspace is ready. Monitor
                    account totals, review deposit requests and
                    manage your panel from one place.
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      href="/admin/users"
                      className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-extrabold text-teal-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-teal-50"
                    >
                      <Users size={15} />
                      Manage users
                      <ArrowRight size={14} />
                    </Link>

                    <Link
                      href="/admin/deposits"
                      className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/[0.08] px-4 py-3 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white/[0.15]"
                    >
                      <Wallet size={15} />
                      Review deposits
                    </Link>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 xl:flex-col xl:items-end">
                  <div className="rounded-2xl border border-white/15 bg-white/[0.08] px-4 py-3 backdrop-blur-md">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-teal-50/80">
                      <Database size={13} />
                      DATA CONNECTION
                    </div>

                    <p className="mt-2 text-sm font-extrabold">
                      {loading
                        ? "Synchronizing..."
                        : error
                          ? "Connection issue"
                          : "Dashboard loaded"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void loadDashboard()}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.08] px-4 py-3 text-xs font-bold text-white transition hover:bg-white/[0.15] disabled:opacity-60"
                  >
                    <RefreshCw
                      size={14}
                      className={loading ? "animate-spin" : ""}
                    />
                    {loading ? "Refreshing..." : "Refresh data"}
                  </button>
                </div>
              </div>
            </section>

            {/* Error notice */}
            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800 dark:border-rose-500/20 dark:bg-rose-500/[0.07] dark:text-rose-200"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-100 dark:bg-rose-500/10">
                  <Activity size={17} />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold">
                    Could not refresh dashboard
                  </p>

                  <p className="mt-1 break-words text-xs leading-5">
                    {error}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void loadDashboard()}
                  className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold hover:bg-rose-100 dark:border-rose-500/20 dark:hover:bg-rose-500/10"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Stats */}
            <section className="mt-7">
              <SectionHeading
                eyebrow="Performance snapshot"
                title="Your panel at a glance"
                description="Current account and deposit totals."
                action={
                  <span className="inline-flex items-center gap-2 text-[10px] font-bold text-slate-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {lastUpdated
                      ? `Updated ${lastUpdated.toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`
                      : "Awaiting data"}
                  </span>
                }
              />

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
                <StatCard
                  title="Total users"
                  value={stats.totalUsers}
                  description="Registered accounts"
                  icon={Users}
                  accent="from-teal-500 to-cyan-500"
                  loading={loading}
                />

                <StatCard
                  title="Active users"
                  value={stats.activeUsers}
                  description="Accounts marked ACTIVE"
                  icon={Activity}
                  accent="from-emerald-500 to-teal-400"
                  loading={loading}
                />

                <StatCard
                  title="Administrators"
                  value={stats.admins}
                  description="Accounts with ADMIN role"
                  icon={ShieldCheck}
                  accent="from-indigo-500 to-blue-500"
                  loading={loading}
                />

                <StatCard
                  title="Pending deposits"
                  value={stats.pendingDeposits}
                  description="Requests marked PENDING"
                  icon={Wallet}
                  accent="from-amber-500 to-orange-400"
                  loading={loading}
                />
              </div>
            </section>

            {/* Charts */}
            <section className="mt-8">
              <SectionHeading
                eyebrow="Analytics center"
                title="Account analytics"
                description="Visual summaries generated from current API records."
              />

              <div className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_0.8fr]">
                <ActivityChart stats={stats} />

                <DonutChart
                  active={stats.activeUsers}
                  inactive={stats.inactiveUsers}
                  loading={loading}
                />
              </div>
            </section>

            {/* Quick actions */}
            <section className="mt-9">
              <SectionHeading
                eyebrow="Quick access"
                title="Manage your business"
                description="Jump directly into your existing admin sections."
                action={
                  <Badge color="blue">
                    <Zap size={12} />
                    {matchingActions.length} tools
                  </Badge>
                }
              />

              {matchingActions.length > 0 ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {matchingActions.map((item) => (
                    <QuickAction
                      key={item.href}
                      href={item.href}
                      title={item.label}
                      description={item.description || ""}
                      icon={item.icon}
                      color={
                        item.label === "Deposits"
                          ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
                          : item.label === "Users"
                            ? "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300"
                            : item.label === "Services"
                              ? "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                              : "bg-slate-100 text-slate-700 dark:bg-white/[0.06] dark:text-slate-300"
                      }
                    />
                  ))}
                </div>
              ) : (
                <Panel className="mt-5">
                  <EmptyState
                    icon={Search}
                    title="No matching tools"
                    description="Try searching for users, services, deposits or settings."
                  />
                </Panel>
              )}

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-teal-700 hover:text-teal-900 dark:text-teal-300"
                >
                  <X size={13} />
                  Clear search
                </button>
              )}
            </section>

            {/* Tables */}
            <section className="mt-9">
              <SectionHeading
                eyebrow="Live records"
                title="Recent activity"
                description="Account and deposit records returned by your current APIs."
              />

              <div className="mt-5 grid items-start gap-5 2xl:grid-cols-[1.3fr_0.9fr]">
                <RecentUsers
                  users={users}
                  loading={loading}
                  search={search}
                />

                <RecentDeposits
                  deposits={deposits}
                  loading={loading}
                />
              </div>
            </section>

            {/* Bottom overview */}
            <section className="mt-9 grid gap-5 lg:grid-cols-2">
              <Panel className="p-5 sm:p-6">
                <div className="flex items-start gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <CheckCircle2 size={20} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Workspace overview
                    </h3>

                    <p className="mt-1.5 text-xs leading-5 text-slate-500 dark:text-slate-400">
                      Summary of the records available to this
                      dashboard.
                    </p>

                    <div className="mt-5 space-y-3">
                      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-white/[0.07]">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Total accounts
                        </span>

                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {loading
                            ? "—"
                            : formatNumber(stats.totalUsers)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-white/[0.07]">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Active accounts
                        </span>

                        <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-300">
                          {loading
                            ? "—"
                            : formatNumber(stats.activeUsers)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Deposit records
                        </span>

                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {loading
                            ? "—"
                            : formatNumber(deposits.length)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </Panel>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-[#132a36] to-teal-950 p-6 text-white shadow-lg shadow-slate-900/[0.08]">
                <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full border-[25px] border-white/[0.04]" />

                <div className="relative">
                  <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/20 bg-teal-400/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-teal-300">
                    <LockKeyhole size={12} />
                    Admin workspace
                  </span>

                  <h3 className="mt-4 text-xl font-black tracking-tight">
                    Keep your panel organized.
                  </h3>

                  <p className="mt-2 max-w-md text-xs leading-6 text-slate-300">
                    Review deposit requests, maintain account
                    settings and manage services using your existing
                    admin pages.
                  </p>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      href="/admin/deposits"
                      className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-teal-400"
                    >
                      Review deposits
                      <ArrowRight size={14} />
                    </Link>

                    <Link
                      href="/admin/settings"
                      className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-3 text-xs font-bold text-white transition hover:bg-white/[0.1]"
                    >
                      <Settings size={14} />
                      Settings
                    </Link>
                  </div>
                </div>
              </div>
            </section>

            {/* Footer */}
            <footer className="mt-10 flex flex-col justify-between gap-3 border-t border-slate-200/80 py-6 text-[10px] font-medium text-slate-400 sm:flex-row sm:items-center dark:border-white/[0.07]">
              <p>
                © {new Date().getFullYear()} DreamSMM · Admin workspace
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Dashboard interface ready
                </span>

                <button
                  type="button"
                  onClick={() => void loadDashboard()}
                  className="inline-flex items-center gap-1.5 transition hover:text-teal-600"
                >
                  <RefreshCw size={11} />
                  Refresh data
                </button>
              </div>
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}