/* =========================================================
   DREAMSMM — PREMIUM ORDERS / ORDER HISTORY PAGE
   UI-only upgrade: keeps existing /api/orders + /api/orders/sync
========================================================= */

"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import Sidebar from "@/app/components/Sidebar";

type Order = {
  id: number;
  link: string;
  quantity: number;
  charge: string;
  status: string;
  startCount: number | null;
  remains: number | null;
  providerId: string | null;
  createdAt: string;
  updatedAt: string;
  service: {
    name: string;
    platform: string;
    category: string | null;
    refill: boolean | string | null;
  };
};

type OrdersResponse = {
  success: boolean;
  orders: Order[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  error?: string;
};

const filters = [
  ["ALL", "◉", "All Orders"],
  ["PENDING", "◷", "Pending"],
  ["PROCESSING", "◌", "Processing"],
  ["COMPLETED", "✓", "Completed"],
  ["PARTIAL", "◐", "Partial"],
  ["CANCELLED", "×", "Cancelled"],
  ["REFUNDED", "↩", "Refunded"],
] as const;

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("ALL");
  const [actionMessage, setActionMessage] = useState("");

  const loadOrders = useCallback(
    async (
      nextPage: number,
      nextStatus: string,
      nextSearch: string,
      silent = false,
    ) => {
      if (!silent) setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(nextPage),
          limit: "10",
          status: nextStatus,
        });

        if (nextSearch.trim()) {
          params.set("search", nextSearch.trim());
        }

        const response = await fetch(`/api/orders?${params.toString()}`, {
          cache: "no-store",
        });

        const raw = await response.text();

        let data: OrdersResponse;
        try {
          data = JSON.parse(raw);
        } catch {
          throw new Error(
            `Orders API returned an invalid response (${response.status}).`,
          );
        }

        if (!response.ok) {
          throw new Error(data.error || "Unable to load orders.");
        }

        setOrders(Array.isArray(data.orders) ? data.orders : []);
        setPagination(
          data.pagination || {
            page: nextPage,
            limit: 10,
            total: 0,
            totalPages: 1,
          },
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load orders.",
        );
        if (!silent) setOrders([]);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    loadOrders(page, status, search);
  }, [page, status, search, loadOrders]);

  useEffect(() => {
    let stopped = false;

    const syncAndRefresh = async () => {
      if (document.visibilityState !== "visible") return;

      setSyncing(true);

      try {
        await fetch("/api/orders/sync", {
          method: "POST",
          cache: "no-store",
        });
      } catch {
        // Keep the last known orders if provider sync fails.
      }

      if (!stopped) {
        await loadOrders(page, status, search, true);
      }

      if (!stopped) setSyncing(false);
    };

    const interval = window.setInterval(syncAndRefresh, 5000);

    return () => {
      stopped = true;
      window.clearInterval(interval);
    };
  }, [page, status, search, loadOrders]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function clearSearch() {
    setSearchInput("");
    setSearch("");
    setPage(1);
  }

  function changeStatus(nextStatus: string) {
    setStatus(nextStatus);
    setPage(1);
  }

  async function refreshNow() {
    setSyncing(true);

    try {
      await fetch("/api/orders/sync", {
        method: "POST",
        cache: "no-store",
      });
    } catch {
      // The refresh can still load the latest locally available orders.
    }

    await loadOrders(page, status, search, true);
    setSyncing(false);
  }

  async function copyLink(order: Order) {
    try {
      await navigator.clipboard.writeText(order.link);
      setCopiedId(order.id);
      window.setTimeout(() => setCopiedId(null), 1400);
    } catch {
      // Ignore clipboard permission failures.
    }
  }

  const counts = useMemo(() => {
    const result: Record<string, number> = {
      PENDING: 0,
      PROCESSING: 0,
      COMPLETED: 0,
      PARTIAL: 0,
      CANCELLED: 0,
      REFUNDED: 0,
    };

    for (const order of orders) {
      const key = normalizeStatus(order.status);
      if (key in result) result[key] += 1;
    }

    return result;
  }, [orders]);

  const visibleOrders = useMemo(() => {
    const now = Date.now();

    return orders.filter((order) => {
      const platform = String(order.service?.platform || "").toLowerCase();
      const platformMatches =
        platformFilter === "ALL" ||
        platform.includes(platformFilter.toLowerCase());

      if (!platformMatches) return false;

      if (dateFilter !== "ALL") {
        const created = new Date(order.createdAt).getTime();
        const days = Number(dateFilter);
        if (!Number.isNaN(created) && now - created > days * 86400000) {
          return false;
        }
      }

      return true;
    });
  }, [orders, platformFilter, dateFilter]);

  function clearAdvancedFilters() {
    setPlatformFilter("ALL");
    setDateFilter("ALL");
  }

  async function reorder(order: Order) {
    try {
      await navigator.clipboard.writeText(order.link);
    } catch {
      // Clipboard is only a convenience for the reorder flow.
    }

    setActionMessage(
      `Order #${order.id} link copied. Open New Order and paste the link to reorder.`,
    );
    window.setTimeout(() => setActionMessage(""), 3500);
  }

  return (
    <main className="min-h-screen bg-[#eafafa] text-slate-900">
      <Sidebar />

      <div className="min-h-screen md:ml-64">
        <div className="mx-auto max-w-[1700px] px-3 py-3 sm:px-5 lg:px-7 lg:py-5">
          {/* TOP BAR */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <form
              onSubmit={submitSearch}
              className="flex h-12 min-w-0 flex-1 max-w-2xl items-center rounded-2xl border border-slate-200 bg-white px-2 shadow-[0_8px_30px_rgba(30,41,59,0.05)]"
            >
              <span className="px-3 text-lg text-slate-400">⌕</span>
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search Order ID, service or link..."
                className="min-w-0 flex-1 bg-transparent pr-2 text-sm font-medium outline-none placeholder:text-slate-400"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="mr-1 flex h-8 w-8 items-center justify-center rounded-xl text-lg text-slate-400 hover:bg-slate-100"
                >
                  ×
                </button>
              )}
              <button
                type="submit"
                className="hidden rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 px-5 py-2.5 text-xs font-black text-white shadow-[0_8px_20px_rgba(0,169,158,0.25)] sm:block"
              >
                Search
              </button>
            </form>

            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => setFiltersOpen((value) => !value)}
                className={`flex h-12 items-center gap-2 rounded-2xl border px-4 text-sm font-bold shadow-[0_8px_30px_rgba(30,41,59,0.05)] transition hover:-translate-y-0.5 ${
                  filtersOpen || platformFilter !== "ALL" || dateFilter !== "ALL"
                    ? "border-teal-200 bg-teal-50 text-teal-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-teal-200 hover:text-teal-600"
                }`}
              >
                <span>☷</span>
                <span className="hidden sm:inline">Filters</span>
              </button>

              <button
                type="button"
                onClick={refreshNow}
                className="flex h-12 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-600 shadow-[0_8px_30px_rgba(30,41,59,0.05)] transition hover:-translate-y-0.5 hover:border-teal-200 hover:text-teal-600"
              >
                <span className={syncing ? "animate-spin" : ""}>↻</span>
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>

          {/* ADVANCED FILTERS */}
          {filtersOpen && (
            <section className="mt-4 rounded-[22px] border border-teal-100 bg-white p-4 shadow-[0_15px_45px_rgba(0,169,158,0.07)]">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="grid flex-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-[9px] font-black uppercase tracking-wider text-slate-400">
                      Platform
                    </span>
                    <select
                      value={platformFilter}
                      onChange={(event) => setPlatformFilter(event.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 outline-none focus:border-teal-300 focus:ring-4 focus:ring-teal-50"
                    >
                      <option value="ALL">All Platforms</option>
                      <option value="Instagram">Instagram</option>
                      <option value="YouTube">YouTube</option>
                      <option value="TikTok">TikTok</option>
                      <option value="Telegram">Telegram</option>
                      <option value="Facebook">Facebook</option>
                      <option value="Twitter">X / Twitter</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[9px] font-black uppercase tracking-wider text-slate-400">
                      Date Range
                    </span>
                    <select
                      value={dateFilter}
                      onChange={(event) => setDateFilter(event.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 outline-none focus:border-teal-300 focus:ring-4 focus:ring-teal-50"
                    >
                      <option value="ALL">All Time</option>
                      <option value="1">Last 24 Hours</option>
                      <option value="7">Last 7 Days</option>
                      <option value="30">Last 30 Days</option>
                    </select>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={clearAdvancedFilters}
                  className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-xs font-black text-slate-500 hover:border-teal-200 hover:text-teal-600"
                >
                  Reset Filters
                </button>
              </div>

              <p className="mt-3 text-[10px] font-semibold text-slate-400">
                Showing {visibleOrders.length} loaded order{visibleOrders.length === 1 ? "" : "s"} after filters.
              </p>
            </section>
          )}

          {/* KPI CARDS */}
          <div className="mt-3 grid grid-cols-2 gap-2.5 xl:grid-cols-4">
            <SummaryCard
              icon="✓"
              title="Completed"
              value={counts.COMPLETED}
              subtitle="On this page"
              iconClass="bg-emerald-50 text-emerald-600"
            />
            <SummaryCard
              icon="◌"
              title="Processing"
              value={counts.PROCESSING}
              subtitle="Currently running"
              iconClass="bg-teal-50 text-teal-600"
            />
            <SummaryCard
              icon="◷"
              title="Pending"
              value={counts.PENDING}
              subtitle="Waiting to start"
              iconClass="bg-amber-50 text-amber-600"
            />
            <SummaryCard
              icon="×"
              title="Cancelled"
              value={counts.CANCELLED}
              subtitle="On this page"
              iconClass="bg-rose-50 text-rose-600"
            />
          </div>

          {/* FILTER WORKSPACE */}
          <section className="mt-4 overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-[0_15px_45px_rgba(15,23,42,0.05)]">
            <div className="border-b border-slate-100 p-3 sm:p-4">
              <div className="overflow-x-auto">
                <div className="flex min-w-max gap-2">
                  {filters.map(([value, icon, label]) => {
                    const active = status === value;
                    const count =
                      value === "ALL"
                        ? pagination.total
                        : counts[value] ?? 0;

                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => changeStatus(value)}
                        className={[
                          "flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-black transition",
                          active
                            ? "bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-[0_8px_20px_rgba(0,169,158,0.22)]"
                            : "text-slate-500 hover:bg-teal-50 hover:text-teal-700",
                        ].join(" ")}
                      >
                        <span>{icon}</span>
                        {label}
                        <span
                          className={[
                            "rounded-md px-1.5 py-0.5 text-[10px]",
                            active
                              ? "bg-white/15 text-white"
                              : "bg-slate-100 text-slate-400",
                          ].join(" ")}
                        >
                          {count.toLocaleString("en-IN")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/60 px-4 py-3">
              <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400">
                <span
                  className={`h-2 w-2 rounded-full ${
                    syncing
                      ? "animate-pulse bg-amber-400"
                      : "bg-emerald-500"
                  }`}
                />
                {syncing ? "Syncing latest provider status..." : "Live sync active"}
              </div>

              <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400">
                {search ? (
                  <>
                    Search:
                    <span className="rounded-lg bg-white px-2 py-1 text-slate-700 shadow-sm">
                      {search}
                    </span>
                    <button
                      type="button"
                      onClick={clearSearch}
                      className="text-teal-600 hover:underline"
                    >
                      Clear
                    </button>
                  </>
                ) : (
                  "Showing latest orders"
                )}
              </div>
            </div>
          </section>

          {/* ERROR */}
          {error && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-600">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => loadOrders(page, status, search)}
                className="rounded-lg bg-white px-3 py-1.5 text-xs shadow-sm"
              >
                Retry
              </button>
            </div>
          )}

          {/* ORDERS */}
          <section className="mt-4">
            {loading ? (
              <LoadingCards />
            ) : visibleOrders.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="space-y-3">
                {visibleOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    copied={copiedId === order.id}
                    onCopy={() => copyLink(order)}
                    onDetails={() => setSelectedOrder(order)}
                    onReorder={() => reorder(order)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* PAGINATION */}
          {!loading && pagination.totalPages > 1 && (
            <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-bold text-slate-400">
                Page{" "}
                <span className="text-slate-800">{pagination.page}</span> of{" "}
                <span className="text-slate-800">{pagination.totalPages}</span>
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-black text-slate-600 transition hover:border-teal-300 hover:text-teal-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ← Previous
                </button>

                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) =>
                      Math.min(pagination.totalPages, p + 1),
                    )
                  }
                  className="rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 px-5 py-2.5 text-xs font-black text-white shadow-[0_8px_18px_rgba(0,169,158,0.20)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next →
                </button>
              </div>
            </div>
          )}

          <p className="mt-5 pb-4 text-center text-[10px] font-semibold text-slate-400">
            Orders automatically refresh every 5 seconds with the latest provider status.
          </p>

          {actionMessage && (
            <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-2xl bg-slate-950 px-4 py-3 text-xs font-bold text-white shadow-[0_15px_45px_rgba(15,23,42,0.25)]">
              ✓ {actionMessage}
            </div>
          )}
        </div>
      </div>

      {/* DETAILS MODAL */}
      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onCopy={() => copyLink(selectedOrder)}
          copied={copiedId === selectedOrder.id}
        />
      )}
    </main>
  );
}

function SummaryCard({
  icon,
  title,
  value,
  subtitle,
  iconClass,
}: {
  icon: string;
  title: string;
  value: number;
  subtitle: string;
  iconClass: string;
}) {
  return (
    <div className="group flex min-h-[104px] items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-3 py-3 shadow-[0_8px_24px_rgba(15,23,42,0.04)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.07)] sm:min-h-[112px] sm:gap-4 sm:px-4">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base font-black sm:h-10 sm:w-10 ${iconClass}`}
      >
        {icon}
      </div>

      <div className="min-w-0">
        <p className="truncate text-[11px] font-bold text-slate-500 sm:text-xs">
          {title}
        </p>
        <p className="mt-0.5 text-xl font-black leading-tight tracking-tight text-slate-900 sm:text-2xl">
          {value.toLocaleString("en-IN")}
        </p>
      </div>
    </div>
  );
}

function OrderCard({
  order,
  copied,
  onCopy,
  onDetails,
  onReorder,
}: {
  order: Order;
  copied: boolean;
  onCopy: () => void;
  onDetails: () => void;
  onReorder: () => void;
}) {
  const status = normalizeStatus(order.status);
  const quantity = Number(order.quantity || 0);
  const remains = order.remains === null ? 0 : Number(order.remains || 0);
  const delivered = Math.max(0, quantity - remains);
  const progress =
    quantity > 0
      ? Math.min(100, Math.max(0, (delivered / quantity) * 100))
      : status === "COMPLETED"
        ? 100
        : 0;

  return (
    <article className="group overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-[0_12px_35px_rgba(15,23,42,0.045)] transition duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-[0_20px_55px_rgba(0,169,158,0.09)]">
      <div className="flex flex-col gap-4 p-4 lg:p-5">
        {/* ID + SERVICE */}
        <div className="flex min-w-0 items-start gap-3">
          <PlatformIcon platform={order.service?.platform} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black text-slate-900">
                #{order.id}
              </span>
              <StatusBadge status={status} />
              {order.service?.refill ? (
                <span className="rounded-full bg-teal-50 px-2 py-1 text-[9px] font-black text-teal-600">
                  REFILL
                </span>
              ) : null}
            </div>

            <p className="mt-1 line-clamp-2 text-sm font-black leading-5 text-slate-800">
              {order.service?.name || "Unknown service"}
            </p>

            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-400">
              <span>{order.service?.platform || "Social Media"}</span>
              {order.service?.category ? (
                <>
                  <span className="text-slate-300">•</span>
                  <span>{order.service.category}</span>
                </>
              ) : null}
              {order.providerId ? (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="text-teal-500">Provider linked</span>
                </>
              ) : null}
            </div>
          </div>

          <div className="hidden shrink-0 text-right sm:block">
            <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
              Amount
            </p>
            <p className="mt-1 text-lg font-black text-slate-900">
              {order.charge}
            </p>
          </div>
        </div>

        {/* DATA GRID */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-6">
          <InfoBox
            label="Quantity"
            value={quantity.toLocaleString("en-IN")}
          />
          <InfoBox
            label="Start Count"
            value={
              order.startCount === null
                ? "—"
                : Number(order.startCount).toLocaleString("en-IN")
            }
          />
          <InfoBox
            label="Remains"
            value={
              order.remains === null
                ? "—"
                : Number(order.remains).toLocaleString("en-IN")
            }
          />
          <InfoBox
            label="Date"
            value={formatShortDate(order.createdAt)}
          />
          <div className="col-span-2 rounded-xl bg-slate-50 px-3 py-2.5">
            <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
              Progress
            </p>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-600 to-cyan-500 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="w-9 text-right text-[10px] font-black text-teal-600">
                {Math.round(progress)}%
              </span>
            </div>
          </div>
        </div>

        {/* LINK + ACTIONS */}
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
          <a
            href={order.link}
            target="_blank"
            rel="noreferrer"
            className="min-w-0 flex-1 truncate rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold text-teal-600 transition hover:bg-teal-50 hover:text-teal-800"
            title={order.link}
          >
            🔗 {order.link}
          </a>

          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={onCopy}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[10px] font-black text-slate-600 transition hover:border-teal-200 hover:text-teal-600"
            >
              {copied ? "✓ Copied" : "Copy Link"}
            </button>

            <button
              type="button"
              onClick={onReorder}
              className="rounded-xl border border-teal-100 bg-teal-50 px-3 py-2.5 text-[10px] font-black text-teal-700 transition hover:bg-teal-100"
            >
              Reorder
            </button>

            <button
              type="button"
              onClick={onDetails}
              className="rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 px-4 py-2.5 text-[10px] font-black text-white shadow-[0_7px_18px_rgba(0,169,158,0.18)] transition hover:-translate-y-0.5"
            >
              View Details →
            </button>
          </div>
        </div>

        {/* MOBILE AMOUNT */}
        <div className="flex items-center justify-between sm:hidden">
          <span className="text-[10px] font-bold text-slate-400">Amount</span>
          <span className="text-base font-black text-slate-900">
            {order.charge}
          </span>
        </div>
      </div>
    </article>
  );
}

function InfoBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2.5">
      <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p className="mt-1 truncate text-xs font-black text-slate-800">
        {value}
      </p>
    </div>
  );
}

function PlatformIcon({ platform }: { platform?: string }) {
  const value = String(platform || "").toLowerCase();

  if (value.includes("instagram")) {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 via-fuchsia-500 to-orange-400 text-white shadow-[0_8px_20px_rgba(236,72,153,0.20)]">
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-current" strokeWidth="1.9">
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.4" cy="6.7" r="1" className="fill-current stroke-none" />
        </svg>
      </div>
    );
  }

  if (value.includes("youtube")) {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600 shadow-[0_8px_20px_rgba(239,68,68,0.12)]">
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current">
          <path d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.8 4.7 12 4.7 12 4.7s-5.8 0-7.6.5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.8.5 7.6.5 7.6.5s5.8 0 7.6-.5a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.8ZM10 15.5v-7l6 3.5-6 3.5Z" />
        </svg>
      </div>
    );
  }

  if (value.includes("tiktok")) {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-[0_8px_20px_rgba(15,23,42,0.16)]">
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current">
          <path d="M14.2 3h3.1c.3 1.9 1.4 3.4 3.2 4.2v3.1c-1.2-.1-2.4-.5-3.4-1.1v6.3a5.6 5.6 0 1 1-5.6-5.6c.4 0 .8 0 1.2.1v3.1a2.5 2.5 0 1 0 1.3 2.2V3Z" />
        </svg>
      </div>
    );
  }

  if (value.includes("telegram")) {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-500 shadow-[0_8px_20px_rgba(14,165,233,0.14)]">
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current">
          <path d="M21.7 4.4 18.6 19c-.2 1- .8 1.2-1.6.7l-4.4-3.3-2.1 2c-.2.2-.4.4-.8.4l.3-4.5 8.2-7.4c.4-.3-.1-.5-.6-.2L7.5 13 3.2 11.6c-.9-.3-.9-.9.2-1.3L20.2 3.7c.8-.3 1.5.2 1.5.7Z" />
        </svg>
      </div>
    );
  }

  if (value.includes("facebook")) {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 shadow-[0_8px_20px_rgba(37,99,235,0.12)]">
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current">
          <path d="M13.7 21v-8h2.7l.4-3.1h-3.1V8c0-.9.3-1.5 1.6-1.5H17V3.7c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.3H8.2V13h2.6v8h2.9Z" />
        </svg>
      </div>
    );
  }

  if (value.includes("twitter") || value === "x" || value.includes(" x ")) {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-[0_8px_20px_rgba(15,23,42,0.16)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
          <path d="M18.9 2.5h3.2l-7 8 8.2 11h-6.4l-5-6.7-5.8 6.7H2.9l7.5-8.6L2.5 2.5h6.6l4.5 6 5.3-6Zm-1.1 17h1.8L8.1 4.4H6.2L17.8 19.5Z" />
        </svg>
      </div>
    );
  }

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 shadow-[0_8px_20px_rgba(0,169,158,0.10)]">
      <svg viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-current" strokeWidth="1.8">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M8.5 14.5 15.5 9.5M9.5 9.5h5v5" />
      </svg>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING: "bg-amber-50 text-amber-700 ring-amber-100",
    PROCESSING: "bg-teal-50 text-teal-700 ring-teal-100",
    COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    PARTIAL: "bg-orange-50 text-orange-700 ring-orange-100",
    CANCELLED: "bg-rose-50 text-rose-700 ring-rose-100",
    REFUNDED: "bg-slate-100 text-slate-600 ring-slate-200",
  };

  const labels: Record<string, string> = {
    PENDING: "Pending",
    PROCESSING: "Processing",
    COMPLETED: "Completed",
    PARTIAL: "Partial",
    CANCELLED: "Cancelled",
    REFUNDED: "Refunded",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-black ring-1 ${
        styles[status] || "bg-slate-100 text-slate-600 ring-slate-200"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {labels[status] || status}
    </span>
  );
}

function OrderDetailsModal({
  order,
  onClose,
  onCopy,
  copied,
}: {
  order: Order;
  onClose: () => void;
  onCopy: () => void;
  copied: boolean;
}) {
  const status = normalizeStatus(order.status);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-[0_30px_100px_rgba(15,23,42,0.30)]">
        <div className="relative overflow-hidden bg-[#0a0a1b] p-6 text-white">
          <div className="absolute -right-20 -top-28 h-64 w-64 rounded-full bg-teal-600/30 blur-3xl" />

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-teal-300">
                Order Details
              </p>
              <h2 className="mt-1 text-2xl font-black">#{order.id}</h2>
              <div className="mt-2">
                <StatusBadge status={status} />
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-lg text-white hover:bg-white/15"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-5">
          <div className="mb-5 rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50 to-cyan-50 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[9px] font-black uppercase tracking-wider text-teal-500">
                  Delivery progress
                </p>
                <p className="mt-1 text-xl font-black text-slate-900">
                  {getProgress(order)}%
                </p>
              </div>
              <div className="h-3 w-40 overflow-hidden rounded-full bg-white shadow-inner">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-600 to-cyan-500"
                  style={{ width: `${getProgress(order)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <TimelineStep label="Placed" active />
            <TimelineStep label="Processing" active={["PROCESSING", "COMPLETED", "PARTIAL"].includes(status)} />
            <TimelineStep label="Delivered" active={status === "COMPLETED"} />
            <TimelineStep label={status === "PARTIAL" ? "Partial" : "Final"} active={status === "COMPLETED" || status === "PARTIAL"} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <DetailItem label="Service" value={order.service?.name || "Unknown service"} />
            <DetailItem label="Platform" value={order.service?.platform || "—"} />
            <DetailItem
              label="Quantity"
              value={Number(order.quantity || 0).toLocaleString("en-IN")}
            />
            <DetailItem
              label="Start Count"
              value={
                order.startCount === null
                  ? "—"
                  : Number(order.startCount).toLocaleString("en-IN")
              }
            />
            <DetailItem
              label="Remains"
              value={
                order.remains === null
                  ? "—"
                  : Number(order.remains).toLocaleString("en-IN")
              }
            />
            <DetailItem label="Charge" value={order.charge} />
            <DetailItem label="Created" value={formatShortDate(order.createdAt)} />
            <DetailItem label="Updated" value={formatShortDate(order.updatedAt)} />

            <div className="sm:col-span-2">
              <p className="mb-1.5 text-[9px] font-black uppercase tracking-wider text-slate-400">
                Target Link
              </p>
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-2">
                <a
                  href={order.link}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 flex-1 truncate px-2 text-xs font-semibold text-teal-600"
                >
                  {order.link}
                </a>
                <button
                  type="button"
                  onClick={onCopy}
                  className="shrink-0 rounded-lg bg-white px-3 py-2 text-[10px] font-black text-slate-600 shadow-sm"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/70 p-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-black text-slate-600"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function getProgress(order: Order) {
  const status = normalizeStatus(order.status);
  if (status === "COMPLETED") return 100;

  const quantity = Number(order.quantity || 0);
  const remains = Number(order.remains || 0);

  if (quantity <= 0) return 0;

  return Math.min(100, Math.max(0, Math.round(((quantity - remains) / quantity) * 100)));
}

function TimelineStep({ label, active }: { label: string; active: boolean }) {
  return (
    <div
      className={`rounded-xl border px-3 py-2 text-center ${
        active
          ? "border-teal-200 bg-teal-50 text-teal-700"
          : "border-slate-100 bg-slate-50 text-slate-400"
      }`}
    >
      <div className="mx-auto mb-1 flex h-5 w-5 items-center justify-center rounded-full bg-current/10 text-[10px] font-black">
        {active ? "✓" : "•"}
      </div>
      <p className="text-[9px] font-black uppercase tracking-wider">{label}</p>
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
      <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p className="mt-1 break-words text-xs font-black text-slate-800">
        {value}
      </p>
    </div>
  );
}

function LoadingCards() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-[24px] border border-slate-200 bg-white p-5"
        >
          <div className="flex gap-3">
            <div className="h-11 w-11 rounded-2xl bg-slate-100" />
            <div className="flex-1">
              <div className="h-3 w-32 rounded bg-slate-100" />
              <div className="mt-3 h-4 w-2/3 rounded bg-slate-100" />
            </div>
          </div>
          <div className="mt-5 grid grid-cols-4 gap-2">
            {Array.from({ length: 4 }).map((__, cell) => (
              <div key={cell} className="h-12 rounded-xl bg-slate-100" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-[28px] border border-dashed border-slate-300 bg-white px-6 py-20 text-center shadow-sm">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-teal-50 text-3xl text-teal-500">
        ◫
      </div>
      <h3 className="mt-5 text-lg font-black text-slate-800">
        No orders found
      </h3>
      <p className="mx-auto mt-2 max-w-sm text-xs font-semibold leading-5 text-slate-400">
        Try another search term or change the status filter to find your order.
      </p>
    </div>
  );
}

function normalizeStatus(status: string) {
  return String(status || "PENDING").toUpperCase();
}

function formatShortDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}
