"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/app/components/Sidebar";
import {
  Users, Wallet, Clock, CheckCircle2, Copy, Check,
  Gift, ArrowUpRight, Loader2, Share2
} from "lucide-react";

type ReferralData = {
  enabled: boolean;
  referralCode: string;
  referralCount: number;
  pending: string;
  paid: string;
  commissions: {
    id: string;
    amount: string;
    status: string;
    createdAt: string;
    orderId: number;
    referredName: string;
  }[];
};

export default function ReferralsPage() {
  const [data, setData] = useState<ReferralData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/referrals", { cache: "no-store" })
      .then(async (res) => {
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || "Unable to load referrals.");
        setData(result);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const referralLink = data
    ? `https://dreamsmm-panel.vercel.app/register?ref=${data.referralCode}`
    : "";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy link. Please copy it manually.");
    }
  }

  const money = (value: string) =>
    `\u20B9${Number(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <main className="min-h-screen bg-[#fbfaff] text-slate-900">
      <Sidebar />
      <div className="min-w-0 lg:ml-[260px]">
        <div className="h-[3px] bg-gradient-to-r from-teal-600 via-cyan-500 to-teal-500" />
        <div className="mx-auto max-w-[1200px] px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
          <p className="text-[10px] font-black uppercase tracking-[.25em] text-teal-600">
            DreamSMM Rewards
          </p>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-4xl">
            Referral Program
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Invite friends and earn commission on their completed orders.
          </p>

          {loading ? (
            <div className="mt-16 flex justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
            </div>
          ) : error ? (
            <div className="mt-8 rounded-2xl border border-red-100 bg-red-50 p-5 text-sm font-semibold text-red-600">
              {error}
            </div>
          ) : data ? (
            <>
              {!data.enabled && (
                <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-800">
                  Referral program is currently disabled by the administrator.
                </div>
              )}

              <section className="mt-7 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#042f2e] via-[#064e3b] to-[#0e7490] p-4 sm:rounded-[28px] sm:p-9 text-white shadow-xl sm:p-9">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
                    <Gift className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-teal-200">
                      Your referral code
                    </p>
                    <p className="mt-1 break-all text-xl font-black tracking-wider sm:text-2xl">
                      {data.referralCode}
                    </p>
                  </div>
                </div>

                <p className="mt-5 max-w-xl text-sm leading-6 text-white/75">
                  Share your personal referral link. When someone joins using
                  your link and completes an eligible order, you earn commission.
                </p>

                <div className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:gap-3">
                  <div className="flex col-span-2 flex min-w-0 items-center rounded-xl border border-white/15 bg-white/10 px-3 py-3 text-[11px] sm:col-span-1 sm:flex-1 sm:px-4 sm:text-xs text-white/90">
                    <span className="truncate">{referralLink}</span>
                  </div>
                  <button
                    onClick={copyLink}
                    disabled={!data.enabled}
                    className="inline-flex h-12 min-w-0 items-center justify-center gap-2 rounded-xl bg-white px-2 text-[11px] sm:px-5 sm:text-xs text-xs font-black text-teal-800 transition hover:bg-teal-50 disabled:opacity-50"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Copied!" : "Copy referral link"}
                  </button>
                  <button
                    onClick={() => window.open(
                      `https://wa.me/?text=${encodeURIComponent("Join DreamSMM using my referral link: " + referralLink)}`,
                      "_blank"
                    )}
                    disabled={!data.enabled}
                    className="inline-flex h-12 min-w-0 items-center justify-center gap-2 rounded-xl border border-white/25 px-2 text-[11px] sm:px-5 sm:text-xs text-xs font-black text-white transition hover:bg-white/10 disabled:opacity-50"
                  >
                    <Share2 className="h-4 w-4" />
                    Share
                  </button>
                </div>
              </section>

              <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Stat icon={<Users />} label="Total Referrals" value={data.referralCount.toLocaleString()} />
                <Stat icon={<Clock />} label="Pending Commission" value={money(data.pending)} />
                <Stat icon={<CheckCircle2 />} label="Paid Earnings" value={money(data.paid)} />
              </section>

              <section className="mt-7 overflow-hidden rounded-[26px] border border-slate-100 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-5 sm:p-6">
                  <h2 className="text-lg font-black text-slate-950">Commission History</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Track your referral earnings and payouts.
                  </p>
                </div>

                {data.commissions.length === 0 ? (
                  <div className="px-5 py-16 text-center">
                    <Users className="mx-auto h-10 w-10 text-slate-300" />
                    <p className="mt-4 font-bold text-slate-700">No referrals yet</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Share your referral link to start earning.
                    </p>
                  </div>
                ) : (
                  <><div className="space-y-3 p-3 sm:hidden">
                    {data.commissions.map((item) => (
                      <div key={item.id} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="break-words text-sm font-bold text-slate-800">{item.referredName}</p>
                            <p className="mt-1 text-xs text-slate-400">Order #{item.orderId}</p>
                          </div>
                          <span className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-black ${
                            item.status === "PAID"
                              ? "bg-emerald-50 text-emerald-700"
                              : item.status === "PENDING"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-slate-200 text-slate-600"
                          }`}>
                            {item.status}
                          </span>
                        </div>
                        <div className="mt-4 flex items-end justify-between border-t border-slate-200/70 pt-3">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Commission</p>
                            <p className="mt-1 text-lg font-black text-slate-900">{money(item.amount)}</p>
                          </div>
                          <p className="text-xs text-slate-500">
                            {new Date(item.createdAt).toLocaleDateString("en-IN")}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-5 py-4">User</th>
                          <th className="px-5 py-4">Order</th>
                          <th className="px-5 py-4">Commission</th>
                          <th className="px-5 py-4">Date</th>
                          <th className="px-5 py-4">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.commissions.map((item) => (
                          <tr key={item.id}>
                            <td className="px-5 py-4 font-bold text-slate-700">{item.referredName}</td>
                            <td className="px-5 py-4 text-slate-500">#{item.orderId}</td>
                            <td className="px-5 py-4 font-black text-slate-900">{money(item.amount)}</td>
                            <td className="px-5 py-4 text-xs text-slate-500">
                              {new Date(item.createdAt).toLocaleDateString("en-IN")}
                            </td>
                            <td className="px-5 py-4">
                              <span className={`rounded-full px-3 py-1 text-[10px] font-black ${
                                item.status === "PAID"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : item.status === "PENDING"
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-slate-100 text-slate-600"
                              }`}>
                                {item.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div></>
                )}
              </section>

              <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
                <ArrowUpRight className="h-4 w-4" />
                Commission is generated only after an eligible order is completed.
              </div>
            </>
          ) : null}
        </div>
      </div>
    </main>
  );
}

function Stat({ icon, label, value }: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-violet-100/80 bg-gradient-to-br from-white via-white to-violet-50/80 p-5 shadow-[0_8px_30px_rgba(91,33,182,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_35px_rgba(91,33,182,0.12)] sm:rounded-3xl sm:p-6">
      <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-violet-100/50 blur-2xl transition-all group-hover:bg-violet-200/70" />
      <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-violet-100 bg-white text-violet-600 shadow-sm">
        {icon}
      </div>
      <p className="relative mt-5 break-words text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">{value}</p>
      <p className="relative mt-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400 sm:text-xs">{label}</p>
    </div>
  );
}