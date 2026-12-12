"use client";

import { useState } from "react";
import Link from "next/link";
import { request } from "@/lib/api";

type Refund = { id: number; order: number; order_number: string; order_item: number | null; amount: string; reason: string; status: string; revoke_access: boolean; razorpay_refund_id: string | null };
export default function AdminCreateRefundPage() {
  const [orderItem, setOrderItem] = useState("");
  const [amount, setAmount] = useState("");
  const [reasonText, setReasonText] = useState("");
  const [revokeAccess, setRevokeAccess] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [refund, setRefund] = useState<Refund | null>(null);
  async function createRefund(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const itemId = Number(orderItem);
    const refundAmount = Number(amount);
    if (!Number.isInteger(itemId) || itemId < 1 || !Number.isFinite(refundAmount) || refundAmount <= 0 || !reasonText.trim()) {
      setError("Enter a valid order item ID, positive amount, and reason.");
      return;
    }
    if (!window.confirm(`Initiate a ₹${refundAmount.toFixed(2)} refund for order item #${itemId}? This requests a gateway refund.`)) return;
    setBusy(true); setError(""); setRefund(null);
    try {
      setRefund(await request<Refund>("/admin/refunds/create/", { method: "POST", body: { order_item: itemId, amount: refundAmount.toFixed(2), reason: reasonText.trim(), revoke_access: revokeAccess } }));
      setOrderItem(""); setAmount(""); setReasonText("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to initiate refund."); }
    finally { setBusy(false); }
  }
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Finance · refunds</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Initiate an administrative refund</h1><p className="mt-1 text-slate-600">This creates and submits a refund against a specific paid order item. Confirm the item and amount carefully.</p></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {refund && <div role="status" className="space-y-2 border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><p className="font-semibold">Refund #{refund.id} submitted · {refund.order_number} · {refund.status}</p><p>Amount ₹{refund.amount} · access revocation {refund.revoke_access ? "requested" : "not requested"} · gateway refund {refund.razorpay_refund_id ?? "pending"}</p><Link href="/admin/payments" className="font-semibold underline">View refund status</Link></div>}
      <form onSubmit={createRefund} className="space-y-4 border border-slate-200 bg-white p-5"><label className="block text-sm font-medium text-slate-700">Order item ID<input required type="number" min="1" step="1" value={orderItem} onChange={(event) => setOrderItem(event.target.value)} className="mt-1 h-11 w-full border border-slate-200 px-3" /><span className="mt-1 block text-xs text-slate-500">Find item IDs from the order detail screen.</span></label><label className="block text-sm font-medium text-slate-700">Amount (INR)<input required type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-1 h-11 w-full border border-slate-200 px-3" /></label><label className="block text-sm font-medium text-slate-700">Reason<textarea required maxLength={500} rows={4} value={reasonText} onChange={(event) => setReasonText(event.target.value)} className="mt-1 w-full border border-slate-200 p-3" /></label><label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={revokeAccess} onChange={(event) => setRevokeAccess(event.target.checked)} />Revoke course access as applicable</label><button disabled={busy} className="w-full bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Submitting…" : "Initiate refund"}</button></form>
    </div>
  );
}
