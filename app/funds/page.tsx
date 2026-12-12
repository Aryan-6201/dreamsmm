"use client";

import { useEffect, useMemo, useState } from "react";

const DEFAULT_UPI_ID = "aryan251@ybl";
const DEFAULT_QR_IMAGE = "/qr.jpeg";
const DEFAULT_PAYMENT_NAME = "Aryan";
const DEFAULT_PAYMENT_DESCRIPTION =
  "Scan the QR code using any UPI app and complete your payment. After payment, enter the exact UTR / Transaction ID below and submit your deposit request.";

const MIN_AMOUNT = 10;
const PRESETS = [50, 100, 250, 500, 1000, 2000];

const PAYMENT_METHODS = [
  "PhonePe [JP]",
  "Paytm / Google Pay / PhonePe",
  "Debit / Credit Card - Visa / MasterCard / American Express [Up to 5% Bonus]",
  "Heleket - USDT / BTC / LTC / TRX",
  "Cryptomus - USDT / BTC / LTC / TRX",
  "EasyPaisa / JazzCash / Pakistan Bank Transfer",
  "Bank Transfer - USA / Europe / Mexico",
  "bKash - Bangladesh",
  "GCash Manual - Philippines",
  "EasyPaisa / JazzCash / Coin Pay",
  "Turkey Bank Havale / EFT",
  "Payoneer - 3-5% Bonus",
];

const FAQS = [
  [
    "Where can I find my UTR?",
    "After completing your payment, open the payment receipt in your UPI app. Your UTR or Transaction ID will be shown there.",
  ],
  [
    "When will my balance be added?",
    "Your deposit request is reviewed by the admin. Balance is added after the payment is verified.",
  ],
  [
    "What is the minimum deposit?",
    `The minimum deposit amount is Rs ${MIN_AMOUNT}.`,
  ],
];

export default function FundsPage() {
  const [paymentSettings, setPaymentSettings] = useState({
    payment_upi_id: DEFAULT_UPI_ID,
    payment_description: DEFAULT_PAYMENT_DESCRIPTION,
    payment_name: DEFAULT_PAYMENT_NAME,
    payment_qr: DEFAULT_QR_IMAGE,
  });

  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [utr, setUtr] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/payment-settings", {
      cache: "no-store",
    })
      .then((response) => response.json())
      .then((data) => {
        if (data?.settings) {
          setPaymentSettings(data.settings);
        }
      })
      .catch(() => {});
  }, []);

  const numberAmount = Number(amount);

  const validAmount =
    Number.isFinite(numberAmount) && numberAmount >= MIN_AMOUNT;

  const validUtr = utr.trim().length >= 4;

  const displayAmount = useMemo(() => {
    if (!validAmount) return "Rs 0.00";

    return `Rs ${numberAmount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }, [numberAmount, validAmount]);

  async function copyUpi() {
    try {
      await navigator.clipboard.writeText(paymentSettings.payment_upi_id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice({
        type: "error",
        text: "UPI ID copy nahi hua. Please manually copy karein.",
      });
    }
  }

  async function submitRequest(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!validAmount) {
      setNotice({
        type: "error",
        text: `Minimum amount Rs ${MIN_AMOUNT} hai.`,
      });
      return;
    }

    if (!validUtr) {
      setNotice({
        type: "error",
        text: "Valid UTR / Transaction ID enter karein.",
      });
      return;
    }

    setLoading(true);
    setNotice(null);

    try {
      const response = await fetch("/api/fund-request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount,
          utr: utr.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setNotice({
          type: "error",
          text: data?.error || "Deposit request submit nahi ho saka.",
        });
        return;
      }

      setShowSuccessAnimation(true);

      window.setTimeout(() => {
        setShowSuccessAnimation(false);
      }, 3200);

      setNotice({
        type: "success",
        text: `Deposit request #${data.deposit.id} submitted successfully.`,
      });

      setAmount("");
      setUtr("");
    } catch {
      setNotice({
        type: "error",
        text: "Server connect nahi hua. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  const successOverlay = showSuccessAnimation ? (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-sm overflow-hidden rounded-[32px] border border-white/10 bg-white p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-3xl font-black text-white">
            ✓
          </div>
        </div>

        <p className="mt-6 text-xs font-black uppercase tracking-[0.22em] text-emerald-600">
          Payment Submitted
        </p>

        <h2 className="mt-2 text-3xl font-black text-slate-950">
          {displayAmount}
        </h2>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          Your deposit request has been submitted successfully.
        </p>
      </div>
    </div>
  ) : null;

  return (
    <main className="min-h-screen bg-[#070b14] text-white">
      <style>{`
        @keyframes fundFade {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .fund-page {
          animation: fundFade .45s ease-out;
        }

        @media (prefers-reduced-motion: reduce) {
          .fund-page {
            animation: none;
          }
        }
      `}</style>

      {successOverlay}

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[420px] w-[420px] rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-[420px] w-[420px] rounded-full bg-violet-500/10 blur-3xl" />
      </div>

      <div className="fund-page relative mx-auto w-full max-w-7xl px-3 py-3 sm:px-6 sm:py-6 lg:px-8 lg:py-10">

        {/* HEADER */}
        <div className="mb-3 sm:mb-7">
          <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.025] p-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:gap-3">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-gradient-to-br from-teal-500 via-cyan-500 to-[#ffd84d] text-white shadow-[0_8px_22px_rgba(13,148,136,.24)]">
              <span className="relative z-10 text-2xl font-black tracking-tight">D</span>
              <span className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent" />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">
                Wallet
              </p>

              <h1 className="mt-1 text-xl font-black tracking-tight sm:text-3xl">
                Add Funds
              </h1>
            </div>
          </div>

          <p className="mt-1 max-w-2xl text-xs leading-5 sm:mt-3 sm:text-sm sm:leading-6 text-slate-400">
            Add money to your account using the available payment method.
            Complete the payment first, then submit your UTR.
          </p>
        </div>

        {/* MAIN GRID */}
        <div className="grid gap-3 sm:gap-6 lg:grid-cols-[1.05fr_.95fr]">

          {/* LEFT - FORM */}
          <section className="overflow-hidden rounded-2xl sm:rounded-[28px] border border-white/10 bg-white/[0.045] shadow-2xl shadow-black/20 backdrop-blur-xl">

            <div className="border-b border-white/10 px-4 py-2.5 sm:px-7 sm:py-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-black">
                    Deposit Details
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Enter your payment information below.
                  </p>
                </div>

                <div className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-400">
                  Secure
                </div>
              </div>
            </div>

            <form
              onSubmit={submitRequest}
              className="space-y-3 p-3 sm:space-y-5 sm:p-7"
            >

              {/* NOTICE */}
              {notice && (
                <div
                  role="alert"
                  className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
                    notice.type === "success"
                      ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                      : "border-red-400/20 bg-red-400/10 text-red-300"
                  }`}
                >
                  {notice.text}
                </div>
              )}

              {/* PAYMENT METHOD */}
              <div>
                <label
                  htmlFor="paymentMethod"
                  className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-400"
                >
                  Payment Method
                </label>

                <select
                  id="paymentMethod"
                  value={paymentMethod}
                  onChange={(event) => {
                    setPaymentMethod(event.target.value);
                    setNotice(null);
                  }}
                  className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.06] px-4 text-sm font-semibold text-white outline-none transition focus:border-cyan-400/50 focus:bg-white/[0.09]"
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option
                      key={method}
                      value={method}
                      className="bg-slate-900 text-white"
                    >
                      {method}
                    </option>
                  ))}
                </select>
              </div>

              {/* UTR */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label
                    htmlFor="utr"
                    className="text-xs font-black uppercase tracking-wider text-slate-400"
                  >
                    UTR / Transaction ID
                  </label>

                  <span
                    className={`text-[10px] font-bold ${
                      validUtr
                        ? "text-emerald-400"
                        : "text-slate-500"
                    }`}
                  >
                    {validUtr ? "Ready ✓" : "Required"}
                  </span>
                </div>

                <input
                  id="utr"
                  type="text"
                  value={utr}
                  onChange={(event) => {
                    setUtr(event.target.value);
                    setNotice(null);
                  }}
                  placeholder="Enter UTR or transaction reference"
                  autoComplete="off"
                  required
                  className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.06] px-4 text-sm font-semibold text-white placeholder:text-slate-600 outline-none transition focus:border-cyan-400/50 focus:bg-white/[0.09]"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Copy the exact UTR from your payment receipt.
                </p>
              </div>

              {/* AMOUNT */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="amount"
                    className="text-xs font-black uppercase tracking-wider text-slate-400"
                  >
                    Amount
                  </label>

                  <span className="text-[10px] font-bold text-slate-500">
                    Minimum Rs {MIN_AMOUNT}
                  </span>
                </div>

                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-black text-cyan-400">
                      Rs
                    </span>

                    <input
                      id="amount"
                      type="number"
                      min={MIN_AMOUNT}
                      step="0.01"
                      value={amount}
                      onChange={(event) => {
                        setAmount(event.target.value);
                        setNotice(null);
                      }}
                      placeholder="0.00"
                      required
                      className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.06] pl-12 pr-4 text-lg font-black text-white placeholder:text-slate-600 outline-none transition focus:border-cyan-400/50 focus:bg-white/[0.09]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!validAmount || !validUtr || loading}
                    className="h-12 min-w-[100px] rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 text-sm font-black text-white shadow-lg shadow-cyan-500/20 transition hover:-translate-y-0.5 hover:shadow-cyan-500/30 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {loading ? "Sending..." : "Submit"}
                  </button>
                </div>

                {/* PRESETS */}
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setAmount(String(preset));
                        setNotice(null);
                      }}
                      className={`rounded-xl border py-2.5 text-xs font-black transition ${
                        numberAmount === preset
                          ? "border-cyan-400/40 bg-cyan-400/15 text-cyan-300"
                          : "border-white/10 bg-white/[0.035] text-slate-400 hover:border-cyan-400/30 hover:text-cyan-300"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* INFO */}
              <div className="rounded-2xl border border-cyan-400/10 bg-cyan-400/[0.04] p-4">
                <div className="flex gap-3">
                  <div className="mt-0.5 text-cyan-400">
                    i
                  </div>

                  <div>
                    <p className="text-xs font-bold text-slate-300">
                      Important
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Make sure the amount and UTR match your payment
                      receipt. Incorrect details may delay verification.
                    </p>
                  </div>
                </div>
              </div>
            </form>
          </section>

          {/* RIGHT - PAYMENT */}
          <aside className="overflow-hidden rounded-2xl sm:rounded-[28px] border border-white/10 bg-white/[0.045] shadow-2xl shadow-black/20 backdrop-blur-xl lg:sticky lg:top-6 lg:self-start">

            <div className="border-b border-white/10 px-4 py-2.5 sm:px-7 sm:py-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-400">
                    Pay securely
                  </p>

                  <h2 className="mt-1 text-lg font-black">
                    Scan & Pay
                  </h2>
                </div>

                <div className="rounded-xl bg-white p-2">
                  <img
                    src={paymentSettings.payment_qr}
                    alt="UPI payment QR code"
                    className="h-20 w-20 object-contain"
                  />
                </div>
              </div>
            </div>

            <div className="p-3 sm:p-7">

              {/* QR */}
              <div className="flex justify-center rounded-2xl border border-white/10 bg-white p-2.5 sm:rounded-3xl sm:p-5">
                <img
                  src={paymentSettings.payment_qr}
                  alt="UPI payment QR code"
                  className="h-auto w-full max-w-[175px] sm:max-w-[300px] rounded-2xl object-contain"
                />
              </div>

              {/* UPI */}
              <div className="mt-2.5 rounded-2xl border border-cyan-400/10 bg-cyan-400/[0.05] p-4">
                <p className="text-[10px] font-black uppercase tracking-wider text-cyan-400">
                  UPI ID
                </p>

                <div className="mt-2 flex items-center gap-3">
                  <p className="min-w-0 flex-1 truncate text-sm font-black text-white">
                    {paymentSettings.payment_upi_id}
                  </p>

                  <button
                    type="button"
                    onClick={copyUpi}
                    className="shrink-0 rounded-xl bg-cyan-400/10 px-3 py-2 text-xs font-black text-cyan-300 transition hover:bg-cyan-400/20"
                  >
                    {copied ? "Copied ✓" : "Copy"}
                  </button>
                </div>
              </div>

              {/* DESCRIPTION */}
              <div className="mt-2.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Instructions
                </p>

                <p className="mt-2 whitespace-pre-line text-xs leading-6 text-slate-400">
                  {paymentSettings.payment_description}
                </p>
              </div>

              {/* STEPS */}
              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:mt-5 sm:block sm:space-y-3">
                {[
                  ["01", "Scan the QR code"],
                  ["02", "Complete the payment"],
                  ["03", "Copy your UTR"],
                  ["04", "Submit the form"],
                ].map(([number, text]) => (
                  <div
                    key={number}
                    className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.025] p-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:gap-3"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[10px] font-black text-cyan-400">
                      {number}
                    </div>

                    <p className="text-xs font-semibold text-slate-400">
                      {text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>

        {/* FAQ */}
        <section className="mt-3 rounded-2xl border border-white/10 bg-white/[0.045] p-3 shadow-2xl shadow-black/10 backdrop-blur-xl sm:mt-6 sm:rounded-[28px] sm:p-7">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-400">
                Help Center
              </p>

              <h2 className="mt-1 text-xl font-black">
                Common Questions
              </h2>
            </div>

            <span className="hidden text-xs text-slate-600 sm:block">
              Tap a question to expand
            </span>
          </div>

          <div className="mt-3 grid gap-2 sm:mt-5 sm:gap-3 md:grid-cols-3">
            {FAQS.map(([question, answer], index) => (
              <div
                key={question}
                className={`overflow-hidden rounded-2xl border transition ${
                  openFaq === index
                    ? "border-cyan-400/20 bg-cyan-400/[0.05]"
                    : "border-white/10 bg-white/[0.02]"
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenFaq(openFaq === index ? null : index)
                  }
                  className="flex w-full items-center justify-between gap-3 p-3 text-left sm:p-4"
                >
                  <span className="text-xs font-black text-slate-300">
                    {question}
                  </span>

                  <span
                    className={`text-lg font-light text-cyan-400 transition ${
                      openFaq === index ? "rotate-45" : ""
                    }`}
                  >
                    +
                  </span>
                </button>

                {openFaq === index && (
                  <p className="border-t border-white/10 px-3 pb-3 pt-2.5 text-xs leading-5 sm:px-4 sm:pb-4 sm:pt-3 text-slate-500">
                    {answer}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        <p className="mt-6 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-slate-700">
          Secure payment • Manual verification
        </p>
      </div>
    </main>
  );
}