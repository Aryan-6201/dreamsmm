"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users, Wallet, Clock, CheckCircle2, XCircle,
  RefreshCw, Search, Settings2, TrendingUp,
  Check, Ban, Filter, IndianRupee
} from "lucide-react";

type Commission = {
  id: number;
  amount: string;
  rate: string;
  status: string;
  createdAt: string;
  referrer: {
    id: string;
    name: string | null;
    email: string;
    username: string | null;
  };
  referredUser: {
    name: string | null;
    email: string;
    username: string | null;
  };
  order: { id: number; charge: string; status: string };
};

type Stats = {
  totalReferrals: number;
  totalCommissions: number;
  pendingAmount: string;
  paidAmount: string;
  rejectedAmount: string;
  pendingCount: number;
  paidCount: number;
  rejectedCount: number;
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-white/10 dark:bg-[#0c121a] dark:text-white dark:placeholder:text-slate-500";

const panelClass =
  "rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.025] dark:border-white/[0.08] dark:bg-[#111821]";

function money(value: string | number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300",
    PAID:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300",
    REJECTED:
      "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300",
  };

  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${styles[status] || styles.PENDING}`}>
      {status}
    </span>
  );
}

function StatCard({
  label,
  value,
  description,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string | number;
  description: string;
  icon: React.ElementType;
  accent: string;
}) {
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/[0.08] dark:bg-[#111821]">
      <div className={`absolute inset-x-0 top-0 h-[3px] ${accent}`} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-3 break-words text-2xl font-black tracking-tight text-slate-950 dark:text-white">
            {value}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300">
          <Icon size={19} />
        </div>
      </div>
    </article>
  );
}

export default function AdminReferralsPage() {
  const [enabled, setEnabled] = useState(true);
  const [rate, setRate] = useState("3");
  const [minimum, setMinimum] = useState("100");
  const [stats, setStats] = useState<Stats>({
    totalReferrals: 0,
    totalCommissions: 0,
    pendingAmount: "0",
    paidAmount: "0",
    rejectedAmount: "0",
    pendingCount: 0,
    paidCount: 0,
    rejectedCount: 0,
  });

  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | number | null>(null);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/referrals", { cache: "no-store" });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Unable to load referrals");

      setEnabled(data.settings.referral_enabled === "true");
      setRate(data.settings.referral_commission_rate || "3");
      setMinimum(data.settings.referral_min_payout || "100");
      setStats(data.stats);
      setCommissions(data.commissions);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function saveSettings() {
    setSaving(true);
    setMessage("");

    try {
      const res = await fetch("/api/admin/referrals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referral_enabled: enabled,
          referral_commission_rate: rate,
          referral_min_payout: minimum,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Settings could not be saved");

      setMessage("Referral settings saved successfully.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function payReferrer(referrerId: string) {
    const pending = commissions.filter(
      c => c.referrer.id === referrerId && c.status === "PENDING"
    );
    const total = pending.reduce((sum, c) => sum + Number(c.amount), 0);

    if (total < Number(minimum)) {
      setMessage(`Minimum payout required: ${money(minimum)}`);
      return;
    }

    if (!confirm(`Pay ${money(total)} for ${pending.length} pending commission(s)?`)) {
      return;
    }

    setActionId(referrerId);
    setMessage("");

    try {
      const res = await fetch("/api/admin/referrals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "pay_referrer",
          referrerId,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Payment failed");

      setMessage(data.message || "Payment completed successfully.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Payment failed");
    } finally {
      setActionId(null);
    }
  }

  async function rejectCommission(id: number) {
    if (!confirm("Reject this pending commission? This will not credit the wallet.")) {
      return;
    }

    setActionId(id);
    setMessage("");

    try {
      const res = await fetch("/api/admin/referrals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject", id }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reject failed");

      setMessage(data.message || "Commission rejected.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Reject failed");
    } finally {
      setActionId(null);
    }
  }

  const referrerTotals = useMemo(() => {
    const map = new Map<string, number>();

    commissions.forEach(c => {
      if (c.status === "PENDING") {
        map.set(
          c.referrer.id,
          (map.get(c.referrer.id) || 0) + Number(c.amount)
        );
      }
    });

    return map;
  }, [commissions]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return commissions.filter(c => {
      if (filter !== "ALL" && c.status !== filter) return false;

      const searchable = [
        c.referrer.name,
        c.referrer.username,
        c.referrer.email,
        c.referredUser.name,
        c.referredUser.username,
        c.referredUser.email,
        String(c.order.id),
      ].filter(Boolean).join(" ").toLowerCase();

      return !term || searchable.includes(term);
    });
  }, [commissions, search, filter]);

  function Actions({ commission }: { commission: Commission }) {
    if (commission.status !== "PENDING") {
      return <span className="text-xs text-slate-400">No action required</span>;
    }

    const total = referrerTotals.get(commission.referrer.id) || 0;
    const canPay = total >= Number(minimum);

    return (
      <div className="flex flex-wrap gap-2">
        <button
          disabled={!canPay || actionId !== null}
          onClick={() => payReferrer(commission.referrer.id)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Wallet size={13} />
          {actionId === commission.referrer.id ? "Paying..." : "Pay All"}
        </button>
        <button
          disabled={actionId !== null}
          onClick={() => rejectCommission(commission.id)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-40 dark:border-rose-500/20 dark:text-rose-300 dark:hover:bg-rose-500/10"
        >
          <Ban size={13} />
          Reject
        </button>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-900 dark:bg-[#0b1118] dark:text-white sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1500px] space-y-6">

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-teal-600 dark:text-teal-400">
              DreamSMM / Administration
            </p>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              Referral Management
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Manage referral commissions, settings and wallet payouts.
            </p>
          </div>

          <button
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/10 dark:bg-[#111821] dark:text-slate-200 dark:hover:bg-white/5"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </header>

        {message && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800 dark:border-teal-500/20 dark:bg-teal-500/10 dark:text-teal-200">
            <span>{message}</span>
            <button onClick={() => setMessage("")} aria-label="Dismiss message">✕</button>
          </div>
        )}

        <section className={`${panelClass} p-5 sm:p-6`}>
          <div className="mb-5 flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300">
              <Settings2 size={19} />
            </div>
            <div>
              <h2 className="font-extrabold">Referral Settings</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure commission and payout rules.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <label className="block">
              <span className="mb-2 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Commission percentage
              </span>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={rate}
                  onChange={e => setRate(e.target.value)}
                  className={`${inputClass} pr-10`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">%</span>
              </div>
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Minimum payout amount
              </span>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={minimum}
                  onChange={e => setMinimum(e.target.value)}
                  className={`${inputClass} pl-9`}
                />
                <IndianRupee size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </label>

            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Referral programme
              </span>
              <button
                type="button"
                onClick={() => setEnabled(!enabled)}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
                  enabled
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
                    : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
                }`}
              >
                {enabled ? "Programme enabled" : "Programme disabled"}
                <span className={`h-2.5 w-2.5 rounded-full ${enabled ? "bg-emerald-500" : "bg-rose-500"}`} />
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current minimum payout: <strong className="text-slate-700 dark:text-slate-200">{money(minimum)}</strong>
            </p>
            <button
              onClick={saveSettings}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-50"
            >
              <Check size={16} />
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Referrals"
            value={stats.totalReferrals}
            description="Users invited"
            icon={Users}
            accent="bg-gradient-to-r from-teal-500 to-emerald-400"
          />
          <StatCard
            label="Total Commissions"
            value={stats.totalCommissions}
            description="Generated commissions"
            icon={TrendingUp}
            accent="bg-gradient-to-r from-blue-500 to-cyan-400"
          />
          <StatCard
            label="Pending Payout"
            value={money(stats.pendingAmount)}
            description={`${stats.pendingCount} pending commissions`}
            icon={Clock}
            accent="bg-gradient-to-r from-amber-500 to-orange-400"
          />
          <StatCard
            label="Paid Commission"
            value={money(stats.paidAmount)}
            description={`${stats.paidCount} successful payouts`}
            icon={CheckCircle2}
            accent="bg-gradient-to-r from-emerald-500 to-green-400"
          />
        </section>

        <section className={`${panelClass} p-5 sm:p-6`}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-extrabold">Commission Summary</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Current commission status breakdown.
              </p>
            </div>
            <Filter size={18} className="text-slate-400" />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-amber-200/70 bg-amber-50/70 p-4 dark:border-amber-500/10 dark:bg-amber-500/[0.06]">
              <p className="text-xs font-bold text-amber-700 dark:text-amber-300">Pending</p>
              <p className="mt-2 text-xl font-black text-slate-900 dark:text-white">{stats.pendingCount}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{money(stats.pendingAmount)}</p>
            </div>
            <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/70 p-4 dark:border-emerald-500/10 dark:bg-emerald-500/[0.06]">
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Paid</p>
              <p className="mt-2 text-xl font-black text-slate-900 dark:text-white">{stats.paidCount}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{money(stats.paidAmount)}</p>
            </div>
            <div className="rounded-xl border border-rose-200/70 bg-rose-50/70 p-4 dark:border-rose-500/10 dark:bg-rose-500/[0.06]">
              <p className="text-xs font-bold text-rose-700 dark:text-rose-300">Rejected</p>
              <p className="mt-2 text-xl font-black text-slate-900 dark:text-white">{stats.rejectedCount}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{money(stats.rejectedAmount)}</p>
            </div>
          </div>
        </section>

        <section className={panelClass}>
          <div className="border-b border-slate-100 p-5 dark:border-white/[0.06] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold">Commission History</h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Review referral activity and process payouts.
                </p>
              </div>
              <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 dark:bg-white/5 dark:text-slate-300">
                {filtered.length} records
              </span>
            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-[1fr_190px]">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search name, username, email or order ID..."
                  className={`${inputClass} pl-9`}
                />
              </div>
              <select
                value={filter}
                onChange={e => setFilter(e.target.value)}
                className={inputClass}
              >
                <option value="ALL">All statuses</option>
                <option value="PENDING">Pending</option>
                <option value="PAID">Paid</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
              <RefreshCw size={16} className="animate-spin" />
              Loading commissions...
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/5">
                <Wallet size={21} />
              </div>
              <h3 className="mt-4 text-sm font-bold text-slate-800 dark:text-slate-100">
                No commissions found
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try changing your search or status filter.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:bg-white/[0.025] dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3">Referrer</th>
                      <th className="px-5 py-3">Referred user</th>
                      <th className="px-5 py-3">Order</th>
                      <th className="px-5 py-3">Rate</th>
                      <th className="px-5 py-3">Commission</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(c => (
                      <tr key={c.id} className="border-t border-slate-100 transition hover:bg-slate-50/70 dark:border-white/[0.05] dark:hover:bg-white/[0.02]">
                        <td className="px-5 py-4">
                          <p className="font-bold text-slate-800 dark:text-slate-100">
                            {c.referrer.name || c.referrer.username || "User"}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">{c.referrer.email}</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm text-slate-700 dark:text-slate-300">
                            {c.referredUser.name || c.referredUser.username || "User"}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">{c.referredUser.email}</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold">#{c.order.id}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{c.order.status}</p>
                        </td>
                        <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{c.rate}%</td>
                        <td className="px-5 py-4 font-extrabold text-emerald-600 dark:text-emerald-400">{money(c.amount)}</td>
                        <td className="px-5 py-4"><StatusBadge status={c.status} /></td>
                        <td className="px-5 py-4"><Actions commission={c} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid gap-3 p-4 lg:hidden">
                {filtered.map(c => {
                  const pendingTotal = referrerTotals.get(c.referrer.id) || 0;

                  return (
                    <article key={c.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#0c121a]">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="break-words text-sm font-extrabold text-slate-900 dark:text-white">
                            {c.referrer.name || c.referrer.username || "User"}
                          </p>
                          <p className="mt-1 break-all text-xs text-slate-500">{c.referrer.email}</p>
                        </div>
                        <StatusBadge status={c.status} />
                      </div>

                      <div className="my-4 grid grid-cols-2 gap-3 border-y border-slate-100 py-3 dark:border-white/[0.06]">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase text-slate-400">Referred user</p>
                          <p className="mt-1 break-words text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {c.referredUser.name || c.referredUser.username || c.referredUser.email}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Order</p>
                          <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                            #{c.order.id} · {c.order.status}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Commission</p>
                          <p className="mt-1 text-sm font-black text-emerald-600 dark:text-emerald-400">{money(c.amount)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Rate</p>
                          <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">{c.rate}%</p>
                        </div>
                      </div>

                      {c.status === "PENDING" && (
                        <div>
                          <p className="mb-2 text-xs text-slate-500">
                            Referrer's pending total: <strong className="text-slate-800 dark:text-slate-200">{money(pendingTotal)}</strong>
                          </p>
                          <Actions commission={c} />
                          {pendingTotal < Number(minimum) && (
                            <p className="mt-2 text-[11px] text-amber-600 dark:text-amber-300">
                              Minimum payout of {money(minimum)} not reached.
                            </p>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>

        <p className="pb-3 text-center text-[10px] text-slate-400">
          DreamSMM · Referral Administration
        </p>
      </div>
    </main>
  );
}
