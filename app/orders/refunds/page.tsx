"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Refund = {
  id: string;
  type: string;
  amount: string;
  note: string | null;
  createdAt: string;
};

type ApiResponse = {
  success: boolean;
  transactions: Refund[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  error?: string;
};

export default function RefundsPage() {
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  async function loadRefunds(currentPage = 1) {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `/api/transactions?page=${currentPage}&limit=10&type=REFUND`,
        { cache: "no-store" }
      );
      const data: ApiResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load refunds.");
      }

      setRefunds(data.transactions || []);
      setTotal(data.pagination?.total || 0);
      setTotalPages(data.pagination?.totalPages || 1);
      setPage(currentPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRefunds(1);
  }, []);

  const pageAmount = refunds.reduce(
    (sum, refund) => sum + Number(refund.amount || 0),
    0
  );

  function getOrderId(note: string | null) {
    if (!note) return "—";
    const match = note.match(/order\s*#?\s*([a-zA-Z0-9_-]+)/i);
    return match ? `#${match[1]}` : "—";
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <main className="min-h-screen bg-[#eafafa] px-4 py-6 text-[#17233b] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px] space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#00b8ad]" />
              <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#00a99e]">
                Wallet Center
              </span>
            </div>
            <h1 className="text-3xl font-black tracking-tight text-[#101a2e]">
              Refunds
            </h1>
            <p className="mt-1 text-sm font-medium text-[#71839e]">
              View and track refunds credited to your DreamSMM wallet.
            </p>
          </div>

          <button
            onClick={() => loadRefunds(page)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#c9f2f2] bg-white px-5 py-3 text-sm font-bold text-[#087f7a] shadow-[0_5px_18px_rgba(20,120,130,0.06)] transition hover:-translate-y-0.5 hover:border-[#00b8ad] disabled:opacity-50 sm:self-auto"
          >
            <span className="text-base">↻</span>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </header>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#07131d] to-[#073b3b] p-6 text-white shadow-[0_14px_35px_rgba(4,45,55,0.16)]">
            <div className="absolute -bottom-16 -right-8 h-44 w-44 rounded-full border border-white/10" />
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#8eece1]">
                  Refund Activity
                </p>
                <p className="mt-4 text-4xl font-black">{total}</p>
                <p className="mt-2 text-xs font-bold uppercase tracking-[0.16em] text-[#54e3d4]">
                  Total Refunds
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#00d8c4] to-[#009d9b] text-2xl text-[#062b32] shadow-lg">
                ↩
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[24px] border border-[#d7f3f3] bg-white p-6 shadow-[0_12px_30px_rgba(29,112,128,0.07)]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#8194ad]">
                  Current Page
                </p>
                <p className="mt-4 text-4xl font-black text-[#101a2e]">
                  ₹{pageAmount.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
                <p className="mt-2 text-xs font-bold uppercase tracking-[0.16em] text-[#00a99e]">
                  Refund Amount
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#dffffa] text-2xl text-[#009f96]">
                ₹
              </div>
            </div>
          </div>

          <div className="rounded-[24px] border border-[#d7f3f3] bg-white p-6 shadow-[0_12px_30px_rgba(29,112,128,0.07)] md:col-span-2 xl:col-span-1">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#8194ad]">
              Wallet Records
            </p>
            <p className="mt-4 text-4xl font-black text-[#101a2e]">
              {refunds.length}
            </p>
            <p className="mt-2 text-xs font-bold uppercase tracking-[0.16em] text-[#00a99e]">
              Showing on this page
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-[26px] border border-[#d5f1f2] bg-white shadow-[0_14px_40px_rgba(32,105,120,0.08)]">
          <div className="flex flex-col justify-between gap-3 border-b border-[#e8f4f5] px-6 py-5 sm:flex-row sm:items-center">
            <div>
              <div className="text-[10px] font-black uppercase tracking-[0.2em] text-[#00a99e]">
                Account Records
              </div>
              <h2 className="mt-1 text-xl font-black text-[#101a2e]">
                Refund History
              </h2>
              <p className="mt-1 text-sm text-[#8292a9]">
                A record of refunds added to your wallet.
              </p>
            </div>
            <span className="inline-flex w-fit items-center rounded-full bg-[#e5fbf8] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#009b91]">
              {total} Records
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center">
              <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#00b8ad] border-t-transparent" />
              <p className="mt-4 text-sm font-semibold text-[#8292a9]">
                Loading refund history...
              </p>
            </div>
          ) : error ? (
            <div className="px-6 py-16 text-center">
              <p className="font-semibold text-red-500">{error}</p>
              <button
                onClick={() => loadRefunds(page)}
                className="mt-4 rounded-xl bg-[#00a99e] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#008f87]"
              >
                Try Again
              </button>
            </div>
          ) : refunds.length === 0 ? (
            <div className="flex min-h-[330px] flex-col items-center justify-center px-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#e4fbf8] text-3xl text-[#00a99e]">
                ↩
              </div>
              <h3 className="mt-5 text-lg font-black text-[#17233b]">
                No Refunds Yet
              </h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-[#8292a9]">
                Your refunded orders will appear here once a refund is issued.
              </p>
              <Link
                href="/orders"
                className="mt-5 rounded-xl bg-[#00a99e] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#00a99e]/20 transition hover:-translate-y-0.5 hover:bg-[#008f87]"
              >
                View Orders
              </Link>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left">
                  <thead className="bg-[#f4fcfc] text-[10px] font-black uppercase tracking-[0.14em] text-[#8194ad]">
                    <tr>
                      <th className="px-6 py-4">Order ID</th>
                      <th className="px-6 py-4">Refund Details</th>
                      <th className="px-6 py-4">Amount</th>
                      <th className="px-6 py-4">Date</th>
                      <th className="px-6 py-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf5f6]">
                    {refunds.map((refund) => (
                      <tr key={refund.id} className="transition hover:bg-[#f8fefe]">
                        <td className="px-6 py-5 text-sm font-extrabold text-[#263954]">
                          {getOrderId(refund.note)}
                        </td>
                        <td className="max-w-[300px] truncate px-6 py-5 text-sm font-medium text-[#71839e]">
                          {refund.note || "Wallet refund"}
                        </td>
                        <td className="px-6 py-5 text-sm font-black text-[#00a58f]">
                          +₹{Number(refund.amount).toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="whitespace-nowrap px-6 py-5 text-sm font-medium text-[#71839e]">
                          {formatDate(refund.createdAt)}
                        </td>
                        <td className="px-6 py-5">
                          <span className="inline-flex items-center gap-2 rounded-full border border-[#c9f2e7] bg-[#edfcf6] px-3 py-1.5 text-[11px] font-extrabold text-[#07966f]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#0bb985]" />
                            Credited
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col gap-3 border-t border-[#e8f4f5] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-semibold text-[#8292a9]">
                  Page {page} of {totalPages} · {total} total refunds
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => loadRefunds(page - 1)}
                    disabled={page <= 1 || loading}
                    className="rounded-xl border border-[#dceff0] bg-white px-4 py-2.5 text-xs font-bold text-[#526780] transition hover:border-[#00b8ad] hover:text-[#008f87] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => loadRefunds(page + 1)}
                    disabled={page >= totalPages || loading}
                    className="rounded-xl bg-[#00a99e] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#008f87] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
