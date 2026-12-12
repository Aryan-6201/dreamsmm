"use client";

import { useEffect, useState } from "react";

type Settings = {
  payment_upi_id: string;
  payment_name: string;
  payment_qr: string;
  payment_description: string;
  daily_reward_enabled: string;
  daily_reward_amount: string;
};

const DEFAULT_SETTINGS: Settings = {
  payment_upi_id: "aryan251@ybl",
  payment_name: "Aryan",
  payment_qr: "/qr.jpeg",
  payment_description: "Scan the QR code using any UPI app and complete your payment. After payment, enter the exact UTR / Transaction ID below and submit your deposit request.",
  daily_reward_enabled: "true",
  daily_reward_amount: "5.00",
};

export default function AdminSettingsPage() {
  const [rewardClaims, setRewardClaims] = useState<
    Array<{
      id: number;
      userId: string;
      name: string | null;
      username: string | null;
      email: string;
      amount: string;
      claimDate: string;
      claimedAt: string;
    }>
  >([]);

  const [rewardStats, setRewardStats] = useState({
    totalClaims: 0,
    totalAmount: "0",
  });

  const [claimsLoading, setClaimsLoading] = useState(false);

  async function loadRewardClaims() {
    try {
      setClaimsLoading(true);

      const response = await fetch("/api/admin/daily-reward/claims", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load reward claims.");
      }

      setRewardClaims(data.claims || []);
      setRewardStats(
        data.stats || {
          totalClaims: 0,
          totalAmount: "0",
        }
      );
    } catch (error) {
      console.error("Daily Reward claims:", error);
    } finally {
      setClaimsLoading(false);
    }
  }

  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  async function loadSettings() {
    try {
      const response = await fetch("/api/admin/payment-settings", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Could not load settings.");
        return;
      }

      setSettings(data.settings || DEFAULT_SETTINGS);
    } catch {
      setMessage("Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRewardClaims();
  }, []);

  useEffect(() => {
    loadSettings();
  }, []);

  async function uploadQr(file: File) {
    setUploading(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/admin/payment-settings/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Could not upload QR image.");
        return;
      }

      setSettings((current) => ({
        ...current,
        payment_qr: data.payment_qr,
      }));

      setMessage("QR image uploaded successfully.");
    } catch {
      setMessage("Could not connect to the server.");
    } finally {
      setUploading(false);
    }
  }
  async function saveSettings() {
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/payment-settings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settings),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Could not save settings.");
        return;
      }

      setSettings(data.settings);
      setMessage("Payment settings updated successfully.");
    } catch {
      setMessage("Could not connect to the server.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <p>Loading payment settings...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-white sm:p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Payment Settings</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage the UPI details and QR code displayed on the funds page.
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-slate-900/90 p-6 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-8">
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-200">
                UPI ID
              </label>

              <input
                value={settings.payment_upi_id}
                onChange={(e) =>
                  setSettings((current) => ({
                    ...current,
                    payment_upi_id: e.target.value,
                  }))
                }
                placeholder="example@upi"
                className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-200">
                Payment Name
              </label>

              <input
                value={settings.payment_name}
                onChange={(e) =>
                  setSettings((current) => ({
                    ...current,
                    payment_name: e.target.value,
                  }))
                }
                placeholder="Account holder name"
                className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-slate-200">
                Payment Description / Instructions
              </label>

              <textarea
                value={settings.payment_description}
                onChange={(e) =>
                  setSettings((current) => ({
                    ...current,
                    payment_description: e.target.value,
                  }))
                }
                rows={5}
                placeholder="Enter payment instructions shown below the QR code..."
                className="w-full resize-y rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm leading-6 text-white placeholder:text-slate-500 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20"
              />

              <p className="mt-2 text-xs text-slate-500">
                This text will appear below the QR code on the Add Funds page.
              </p>
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-slate-200">
                QR Code
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <label className="cursor-pointer rounded-xl border border-teal-400/30 bg-teal-500/10 px-5 py-3 text-sm font-bold text-teal-300 transition hover:bg-teal-500/20">
                  {uploading ? "Uploading..." : "Upload New QR"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadQr(file);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>

                <span className="text-xs text-slate-400">
                  JPG, PNG or WEBP &#8226; Max 5 MB
                </span>
              </div>

              <p className="mt-2 break-all text-xs text-slate-400">
                Current QR: /uploads/payment-qr/qr-7ccdf1450df9d9dc.jpg
              </p>
            </div>

            <div className="md:col-span-2 mt-2">
              <div className="rounded-2xl border border-violet-400/20 bg-violet-500/5 p-5">
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-white">
                    Daily Reward</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Give users a daily scratch-card reward directly to their balance.
                  </p>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-200">
                      Reward Amount (Rs.)
                    </label>

                    <input
                      type="number"
                      min="0.01"
                      max="100000"
                      step="0.01"
                      value={settings.daily_reward_amount}
                      onChange={(e) =>
                        setSettings((current) => ({
                          ...current,
                          daily_reward_amount: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
                    />

                    <p className="mt-2 text-xs text-slate-500">
                      Example: 5 = users receive Rs.5 once every day.
                    </p>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-200">
                      Reward Status
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        setSettings((current) => ({
                          ...current,
                          daily_reward_enabled:
                            current.daily_reward_enabled === "true"
                              ? "false"
                              : "true",
                        }))
                      }
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 transition ${
                        settings.daily_reward_enabled === "true"
                          ? "border-emerald-400/30 bg-emerald-500/10"
                          : "border-white/10 bg-slate-950"
                      }`}
                    >
                      <span className="text-left">
                        <span className="block text-sm font-semibold text-white">
                          {settings.daily_reward_enabled === "true"
                            ? "Enabled"
                            : "Disabled"}
                        </span>
                        <span className="mt-1 block text-xs text-slate-400">
                          {settings.daily_reward_enabled === "true"
                            ? "Users can claim the Daily Reward."
                            : "Daily Reward is hidden and disabled."}
                        </span>
                      </span>

                      <span
                        className={`relative h-6 w-11 rounded-full transition ${
                          settings.daily_reward_enabled === "true"
                            ? "bg-emerald-500"
                            : "bg-slate-700"
                        }`}
                      >
                        <span
                          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${
                            settings.daily_reward_enabled === "true"
                              ? "left-6"
                              : "left-1"
                          }`}
                        />
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="mb-3 block text-sm font-medium">
                QR Preview
              </label>

              <div className="flex min-h-72 items-center justify-center rounded-2xl border border-white/10 bg-slate-950 p-6">
                {settings.payment_qr ? (
                  <img
                    src={settings.payment_qr}
                    alt="Payment QR"
                    className="h-60 w-60 rounded-2xl border border-white/10 bg-white p-2 object-contain shadow-2xl shadow-black/40"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <p className="text-sm text-slate-500">
                    No QR image configured.
                  </p>
                )}
              </div>
            </div>
          </div>

        <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-bold text-white">
                Daily Reward Claims
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                See who redeemed the Daily Reward and how much was distributed.
              </p>
            </div>

            <button
              type="button"
              onClick={loadRewardClaims}
              disabled={claimsLoading}
              className="rounded-xl border border-white/10 bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {claimsLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-slate-950 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Total Claims
              </p>
              <p className="mt-2 text-2xl font-bold text-white">
                {rewardStats.totalClaims}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-950 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Total Distributed
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-400">
                &#8377;{rewardStats.totalAmount}
              </p>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto rounded-xl border border-white/10">
            {claimsLoading && rewardClaims.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                Loading reward claims...
              </div>
            ) : rewardClaims.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                No one has redeemed the Daily Reward yet.
              </div>
            ) : (
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="border-b border-white/10 bg-slate-950">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-slate-300">
                      User
                    </th>
                    <th className="px-4 py-3 font-semibold text-slate-300">
                      Email
                    </th>
                    <th className="px-4 py-3 font-semibold text-slate-300">
                      Amount
                    </th>
                    <th className="px-4 py-3 font-semibold text-slate-300">
                      Claim Date
                    </th>
                    <th className="px-4 py-3 font-semibold text-slate-300">
                      Claimed At
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {rewardClaims.map((claim) => (
                    <tr key={claim.id} className="transition hover:bg-white/[0.02]">
                      <td className="px-4 py-4">
                        <p className="font-semibold text-white">
                          {claim.name || claim.username || "Unknown User"}
                        </p>
                        {claim.username && (
                          <p className="mt-1 text-xs text-slate-500">
                            @{claim.username}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4 text-slate-400">
                        {claim.email}
                      </td>

                      <td className="px-4 py-4 font-bold text-emerald-400">
                        &#8377;{claim.amount}
                      </td>

                      <td className="px-4 py-4 text-slate-300">
                        {claim.claimDate}
                      </td>

                      <td className="px-4 py-4 text-slate-400">
                        {new Date(claim.claimedAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
          {message && (
            <div className="mt-6 rounded-xl border border-teal-400/20 bg-teal-500/10 px-4 py-3 text-sm font-medium text-teal-200">
              {message}
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={saveSettings}
              disabled={saving}
              className="rounded-xl bg-teal-500 px-6 py-3 font-bold text-white shadow-lg shadow-teal-500/20 transition hover:bg-teal-400 hover:shadow-teal-500/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Payment Settings"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
