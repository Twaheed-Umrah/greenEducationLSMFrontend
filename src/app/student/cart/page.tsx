"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingCart, Trash2 } from "lucide-react";
import { request } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type CartLine = { course_id: number; title: string; unit_price: string; discount: string; tax: string; total: string; credit: string };
type CartItem = { id: number; course_id: number | null; bundle_id: number | null; title: string; gift_to_email: string };
type CartResponse = {
  items: CartLine[];
  cart_items: CartItem[];
  currency: string;
  subtotal: string;
  discount_total: string;
  tax_total: string;
  credit_applied: string;
  total: string;
  coupon_code?: string;
  referral_code?: string;
  credit_balance?: string;
  use_credit?: boolean;
  promo?: { kind: string; label: string; amount: string };
  tax_breakup?: Record<string, string | boolean>;
  warning?: string;
};
type Billing = { name: string; address: string; city: string; state: string; pincode: string; country: string; gstin: string };
type OrderResult = {
  order_id: number;
  order_number: string;
  status: string;
  total: string;
  currency: string;
  requires_payment: boolean;
  razorpay_order_id?: string;
  razorpay_key_id?: string;
  amount_paise?: number;
};
type RazorpaySuccess = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpaySuccess) => void;
  modal: { ondismiss: () => void };
  prefill: { name: string };
  theme: { color: string };
};
type RazorpayInstance = { open: () => void };

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

const emptyBilling: Billing = { name: "", address: "", city: "", state: "", pincode: "", country: "", gstin: "" };

function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.getElementById("razorpay-checkout");
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Razorpay checkout could not be loaded.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.id = "razorpay-checkout";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Razorpay checkout could not be loaded."));
    document.body.appendChild(script);
  });
}

export default function StudentCartPage() {
  const router = useRouter();
  const resource = useApiResource<CartResponse>("/cart/");
  const [couponCodeOverride, setCouponCodeOverride] = useState<string | null>(null);
  const [referralCodeOverride, setReferralCodeOverride] = useState<string | null>(null);
  const [useCreditOverride, setUseCreditOverride] = useState<boolean | null>(null);
  const [billing, setBilling] = useState<Billing>(emptyBilling);
  const [quote, setQuote] = useState<CartResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyItem, setBusyItem] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const cart = resource.data;
  const summary = quote ?? cart;
  const couponCode = couponCodeOverride ?? cart?.coupon_code ?? "";
  const referralCode = referralCodeOverride ?? cart?.referral_code ?? "";
  const useCredit = useCreditOverride ?? cart?.use_credit ?? false;

  async function applyPromotions(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<CartResponse>("/cart/promo/", {
        method: "POST",
        body: { coupon_code: couponCode.trim(), referral_code: referralCode.trim(), use_credit: useCredit },
      });
      setQuote(null);
      setCouponCodeOverride(null);
      setReferralCodeOverride(null);
      setUseCreditOverride(null);
      setNotice("Promotions and wallet credit updated.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to apply your promotion.");
    } finally {
      setBusy(false);
    }
  }

  async function clearPromotions() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<void>("/cart/promo/", { method: "DELETE" });
      setCouponCodeOverride("");
      setReferralCodeOverride("");
      setUseCreditOverride(null);
      setQuote(null);
      setNotice("Promotion codes removed. Wallet credit selection is unchanged.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to remove promotions.");
    } finally {
      setBusy(false);
    }
  }

  async function removeItem(item: CartItem) {
    setBusyItem(item.id);
    setError("");
    setNotice("");
    try {
      await request<void>(`/cart/items/${item.id}/`, { method: "DELETE" });
      setQuote(null);
      setNotice(`${item.title} removed from your cart.`);
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to remove this item.");
    } finally {
      setBusyItem(null);
    }
  }

  async function refreshQuote() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      setQuote(await request<CartResponse>("/checkout/quote/", { method: "POST", body: { billing } }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to calculate checkout total.");
    } finally {
      setBusy(false);
    }
  }

  async function startCheckout() {
    setBusy(true);
    setError("");
    setNotice("");
    let createdOrder: OrderResult | null = null;
    try {
      const order = await request<OrderResult>("/checkout/orders/", { method: "POST", body: { billing } });
      createdOrder = order;
      if (!order.requires_payment) {
        setNotice(`Order ${order.order_number} is complete.`);
        router.push(`/student/payments?order=${order.order_id}`);
        return;
      }
      if (!order.razorpay_order_id || !order.razorpay_key_id || !order.amount_paise) {
        throw new Error("The payment order was created, but the provider details were incomplete. Check your payment history before retrying.");
      }
      await loadRazorpay();
      if (!window.Razorpay) throw new Error("Razorpay checkout did not initialize.");
      const payment = new window.Razorpay({
        key: order.razorpay_key_id,
        amount: order.amount_paise,
        currency: order.currency,
        name: "LMS",
        description: `Order ${order.order_number}`,
        order_id: order.razorpay_order_id,
        prefill: { name: billing.name },
        theme: { color: "#047857" },
        handler: (response) => {
          void request<{ status: string; order_id: number; enrolled: boolean }>("/checkout/verify/", {
            method: "POST",
            body: { order_id: order.order_id, ...response },
          }).then((result) => {
            if (!result.enrolled) throw new Error("Payment was verified, but enrollment is still processing. Check your payment history.");
            router.push(`/student/payments?order=${order.order_id}`);
          }).catch((reason: unknown) => {
            setError(reason instanceof Error ? reason.message : "Payment verification failed. Check your payment history before retrying.");
          }).finally(() => setBusy(false));
        },
        modal: {
          ondismiss: () => {
            void request(`/checkout/orders/${order.order_id}/cancel/`, { method: "POST" })
              .then(() => setNotice("Pending order cancelled."))
              .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Unable to cancel the pending order."))
              .finally(() => setBusy(false));
          },
        },
      });
      payment.open();
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Unable to start checkout.";
      if (createdOrder?.requires_payment) {
        try {
          await request(`/checkout/orders/${createdOrder.order_id}/cancel/`, { method: "POST" });
        } catch (cancelReason) {
          const cancellationMessage = cancelReason instanceof Error ? cancelReason.message : "Pending order cancellation failed.";
          setError(`${message} ${cancellationMessage}`);
          setBusy(false);
          return;
        }
      }
      setError(message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Checkout</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Your cart</h1><p className="mt-1 text-slate-600">Review your courses, apply eligible offers, and complete payment securely.</p></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <RequestNotice loading={resource.loading} error={resource.error} />
      {cart && cart.cart_items.length > 0 ? (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
          <div className="space-y-5">
            <section className="divide-y divide-slate-100 border border-slate-200 bg-white">
              {cart.cart_items.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div><h2 className="font-semibold text-slate-900">{item.title}</h2><p className="mt-1 text-xs text-slate-500">{item.bundle_id ? "Bundle" : "Course"}{item.gift_to_email ? ` · Gift for ${item.gift_to_email}` : ""}</p></div>
                <button type="button" disabled={busyItem === item.id} onClick={() => void removeItem(item)} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" />{busyItem === item.id ? "Removing..." : "Remove"}</button>
              </article>)}
            </section>
            <form onSubmit={applyPromotions} className="space-y-4 border border-slate-200 bg-white p-5">
              <h2 className="font-heading text-lg font-bold text-slate-900">Offers &amp; wallet</h2>
              <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium text-slate-700">Coupon code<input value={couponCode} onChange={(event) => setCouponCodeOverride(event.target.value)} maxLength={40} className="mt-1 h-10 w-full border border-slate-200 px-3 uppercase" /></label><label className="text-sm font-medium text-slate-700">Referral code<input value={referralCode} onChange={(event) => setReferralCodeOverride(event.target.value)} maxLength={20} className="mt-1 h-10 w-full border border-slate-200 px-3 uppercase" /></label></div>
              <label className="flex items-start gap-2 text-sm text-slate-700"><input type="checkbox" checked={useCredit} onChange={(event) => setUseCreditOverride(event.target.checked)} className="mt-1" /><span>Use wallet credit {cart.credit_balance ? `(balance: ${cart.currency} ${cart.credit_balance})` : ""}</span></label>
              <div className="flex flex-wrap gap-2"><button type="submit" disabled={busy} className="bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Apply</button><button type="button" disabled={busy} onClick={() => void clearPromotions()} className="border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">Clear promo codes</button></div>
              {cart.warning && <p role="status" className="text-sm text-amber-700">{cart.warning}</p>}
              {cart.promo && <p className="text-sm text-emerald-800">Applied: {cart.promo.label} · {cart.currency} {cart.promo.amount}</p>}
            </form>
            <section className="space-y-4 border border-slate-200 bg-white p-5">
              <div><h2 className="font-heading text-lg font-bold text-slate-900">Billing details</h2><p className="mt-1 text-xs text-slate-500">Billing information is used to calculate applicable taxes and is stored with your order.</p></div>
              <div className="grid gap-3 sm:grid-cols-2">{([["name", "Full name"], ["address", "Address"], ["city", "City"], ["state", "State"], ["pincode", "Postal code"], ["country", "Country code (2 letters)"], ["gstin", "GSTIN"]] as const).map(([field, label]) => <label key={field} className="text-xs font-medium text-slate-700">{label}<input value={billing[field]} maxLength={field === "address" ? 300 : field === "name" ? 150 : field === "gstin" ? 15 : field === "country" ? 2 : 100} onChange={(event) => setBilling((current) => ({ ...current, [field]: field === "country" ? event.target.value.toUpperCase() : event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>)}</div>
              <button type="button" disabled={busy} onClick={() => void refreshQuote()} className="border border-emerald-700 px-4 py-2 text-sm font-semibold text-emerald-800 disabled:opacity-50">{busy ? "Updating..." : "Update tax quote"}</button>
            </section>
          </div>
          <aside className="space-y-4 border border-slate-200 bg-white p-5">
            <h2 className="font-heading text-lg font-bold text-slate-900">Order summary</h2>
            {(summary?.items ?? []).map((line, index) => <div key={`${line.course_id}-${index}`} className="flex justify-between gap-3 text-sm"><span className="text-slate-600">{line.title}</span><span className="font-medium text-slate-900">{cart.currency} {line.total}</span></div>)}
            <div className="space-y-2 border-t border-slate-100 pt-3 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{cart.currency} {summary?.subtotal ?? cart.subtotal}</span></div><div className="flex justify-between"><span>Discount</span><span>-{cart.currency} {summary?.discount_total ?? cart.discount_total}</span></div><div className="flex justify-between"><span>Tax</span><span>{cart.currency} {summary?.tax_total ?? cart.tax_total}</span></div><div className="flex justify-between"><span>Wallet credit</span><span>-{cart.currency} {summary?.credit_applied ?? cart.credit_applied}</span></div><div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold"><span>Total due</span><span>{cart.currency} {summary?.total ?? cart.total}</span></div></div>
            {summary?.tax_breakup && <p className="text-xs text-slate-500">Tax breakdown: {Object.entries(summary.tax_breakup).map(([key, value]) => `${key} ${value}`).join(" · ")}</p>}
            <button type="button" disabled={busy} onClick={() => void startCheckout()} className="w-full bg-emerald-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Processing..." : Number(summary?.total ?? cart.total) === 0 ? "Complete free order" : "Continue to secure payment"}</button>
            <Link href="/courses" className="block text-center text-sm font-semibold text-emerald-800 hover:underline">Continue browsing</Link>
          </aside>
        </div>
      ) : cart && !resource.loading && !resource.error ? (
        <div className="border border-dashed border-slate-300 bg-white p-10 text-center"><ShoppingCart className="mx-auto h-8 w-8 text-emerald-700" /><p className="mt-3 font-semibold text-slate-800">Your cart is empty</p><p className="mt-1 text-sm text-slate-500">Add courses or bundles before checking out.</p><Link href="/courses" className="mt-4 inline-flex bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">Browse courses</Link></div>
      ) : null}
    </div>
  );
}
