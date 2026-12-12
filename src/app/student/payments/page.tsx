"use client";

import { useMemo, useState } from "react";
import { Download, CreditCard, RefreshCw, Receipt } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Order = {
  id: number;
  number: string;
  status: string;
  total: string;
  currency: string;
  created_at: string;
  paid_at: string | null;
  invoice_number: string | null;
  items: { id: number; title: string; refundable: string }[];
};

type Refund = {
  id: number;
  order: number;
  order_number: string;
  order_item: number | null;
  amount: string;
  reason: string;
  status: string;
  reject_reason: string;
  failure_reason: string;
  created_at: string;
};

const badge = (status: string) => {
  if (["paid", "processed"].includes(status)) return "bg-emerald-50 text-emerald-700";
  if (["pending", "requested", "approved", "processing"].includes(status)) return "bg-amber-50 text-amber-700";
  if (status === "refunded" || status === "partially_refunded") return "bg-slate-100 text-slate-700";
  if (["rejected", "failed", "cancelled"].includes(status)) return "bg-rose-50 text-rose-700";
  return "bg-slate-100 text-slate-700";
};

export default function PaymentsPage() {
  const { data: ordersData, loading, error, reload } = useApiResource<Page<Order> | Order[]>("/orders/");
  const refundsResource = useApiResource<Page<Refund> | Refund[]>("/refunds/");
  const { data: refundsData } = refundsResource;
  const [notice, setNotice] = useState("");
  const [noticeIsError, setNoticeIsError] = useState(false);
  const [refundTarget, setRefundTarget] = useState<{ id: number; title: string } | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [refundBusy, setRefundBusy] = useState(false);
  const orders = listResults(ordersData ?? []);
  const refunds = listResults(refundsData ?? []);
  const openRefundItemIds = new Set(
    refunds
      .filter((refund) => ["requested", "approved", "processing"].includes(refund.status))
      .map((refund) => refund.order_item)
      .filter((id): id is number => id !== null),
  );
  const metrics = useMemo(() => {
    const paidOrders = orders.filter((order) => ["paid", "partially_refunded", "refunded"].includes(order.status));
    const spent = paidOrders.reduce((sum, order) => sum + Number(order.total), 0);
    return [
      { label: "Total Spent", value: `${paidOrders[0]?.currency ?? "INR"} ${spent.toFixed(2)}`, icon: CreditCard },
      { label: "Successful Payments", value: String(paidOrders.length), icon: Receipt },
      { label: "Refunds", value: String(refunds.length), icon: RefreshCw },
    ];
  }, [orders, refunds.length]);

  async function getInvoice(orderId: number) {
    setNotice("");
    setNoticeIsError(false);
    try {
      const result = await request<{ url: string }>(`/orders/${orderId}/invoice/`);
      window.location.assign(result.url);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to download invoice.");
      setNoticeIsError(true);
    }
  }

  async function submitRefund(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = refundReason.trim();
    if (!refundTarget || !reason) {
      setNotice("Enter a reason for the refund request.");
      setNoticeIsError(true);
      return;
    }
    setNotice("");
    setNoticeIsError(false);
    setRefundBusy(true);
    try {
      await request(`/orders/items/${refundTarget.id}/refund/`, {
        method: "POST",
        body: { reason },
      });
      setRefundTarget(null);
      setRefundReason("");
      setNotice("Refund request submitted.");
      await Promise.all([reload(), refundsResource.reload()]);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to submit the refund request.");
      setNoticeIsError(true);
    } finally {
      setRefundBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Payments & Invoices</h1>
          <p className="mt-1 text-slate-600">View your payment history, download invoices, and manage refunds.</p>
        </div>
        <button type="button" onClick={() => void reload()} className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><RefreshCw className="h-4 w-4" /> Refresh</button>
      </div>
      {notice && <p role={noticeIsError ? "alert" : "status"} className={noticeIsError ? "text-sm text-rose-700" : "text-sm text-emerald-700"}>{notice}</p>}
      <RequestNotice loading={loading} error={error} />
      <div className="grid gap-4 sm:grid-cols-3">
        {metrics.map((item) => { const Icon = item.icon; return (
          <div key={item.label} className="rounded-none border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-3"><span className="inline-flex h-10 w-10 items-center justify-center rounded-none bg-emerald-50 text-emerald-700"><Icon className="h-5 w-5" /></span><div><p className="text-xs text-slate-500">{item.label}</p><p className="font-heading text-xl font-bold text-slate-900">{item.value}</p></div></div>
          </div>
        );})}
      </div>
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Invoice</th><th className="px-5 py-3 font-medium">Course</th><th className="px-5 py-3 font-medium">Date</th><th className="px-5 py-3 font-medium">Amount</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium text-right">Receipt</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/50">
                  <td className="px-5 py-4 font-medium text-slate-900">{order.invoice_number ?? order.number}</td>
                  <td className="px-5 py-4 text-slate-600">
                    <div className="space-y-2">
                      {order.items.map((item) => {
                        const hasOpenRefund = openRefundItemIds.has(item.id);
                        return (
                          <div key={item.id} className="flex flex-wrap items-center justify-between gap-2">
                            <span>{item.title}</span>
                            {["paid", "partially_refunded"].includes(order.status) && Number(item.refundable) > 0 && !hasOpenRefund && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRefundTarget({ id: item.id, title: item.title });
                                  setRefundReason("");
                                  setNotice("");
                                }}
                                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                              >
                                Request refund
                              </button>
                            )}
                            {hasOpenRefund && <span className="text-xs text-amber-700">Refund in progress</span>}
                          </div>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{new Date(order.paid_at ?? order.created_at).toLocaleDateString()}</td>
                  <td className="px-5 py-4 font-medium text-slate-900">{order.currency} {order.total}</td>
                  <td className="px-5 py-4"><span className={`inline-flex rounded-none px-2.5 py-1 text-xs font-semibold capitalize ${badge(order.status)}`}>{order.status.replace("_", " ")}</span></td>
                  <td className="px-5 py-4 text-right">{order.invoice_number ? <button onClick={() => void getInvoice(order.id)} className="inline-flex items-center gap-1.5 rounded-none border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5" /> PDF</button> : <span className="text-xs text-slate-400">Pending</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && !error && !orders.length && <p className="p-5 text-sm text-slate-500">No orders or payments yet.</p>}
        </div>
      </div>

      <section className="rounded-none border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-heading text-lg font-bold text-slate-900">Refund history</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {refunds.map((refund) => (
            <div key={refund.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 text-sm">
              <div>
                <p className="font-medium text-slate-900">{refund.order_number} · {refund.amount}</p>
                <p className="mt-1 text-slate-600">{refund.reason}</p>
                <p className="mt-1 text-xs text-slate-500">{new Date(refund.created_at).toLocaleDateString()}</p>
                {refund.reject_reason && <p className="mt-1 text-xs text-rose-700">Rejected: {refund.reject_reason}</p>}
                {refund.failure_reason && <p className="mt-1 text-xs text-rose-700">Processing issue: {refund.failure_reason}</p>}
              </div>
              <span className={`inline-flex rounded-none px-2.5 py-1 text-xs font-semibold capitalize ${badge(refund.status)}`}>{refund.status.replaceAll("_", " ")}</span>
            </div>
          ))}
          {!refundsResource.loading && !refundsResource.error && refunds.length === 0 && (
            <p className="px-5 py-6 text-sm text-slate-500">No refund requests yet.</p>
          )}
          <RequestNotice loading={refundsResource.loading} error={refundsResource.error} />
        </div>
      </section>

      {refundTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="refund-dialog-title"
            onSubmit={submitRefund}
            className="w-full max-w-lg space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div>
              <h2 id="refund-dialog-title" className="font-heading text-lg font-bold text-slate-900">Request a refund</h2>
              <p className="mt-1 text-sm text-slate-600">Course: {refundTarget.title}. Refund requests are reviewed before processing.</p>
            </div>
            <label htmlFor="refund-reason" className="block text-sm font-medium text-slate-700">Reason</label>
            <textarea
              id="refund-reason"
              value={refundReason}
              onChange={(event) => setRefundReason(event.target.value)}
              required
              maxLength={500}
              rows={4}
              autoFocus
              className="w-full rounded-md border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500"
            />
            {noticeIsError && notice && <p role="alert" className="text-sm text-rose-700">{notice}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" disabled={refundBusy} onClick={() => setRefundTarget(null)} className="rounded-md border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">Cancel</button>
              <button type="submit" disabled={refundBusy || !refundReason.trim()} className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">{refundBusy ? "Submitting..." : "Submit request"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
