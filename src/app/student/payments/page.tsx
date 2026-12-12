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

type Refund = { id: number; status: string; amount: string };

const badge = (status: string) => {
  if (status === "paid") return "bg-emerald-50 text-emerald-700";
  if (status === "pending") return "bg-amber-50 text-amber-700";
  if (status === "refunded" || status === "partially_refunded") return "bg-slate-100 text-slate-700";
  return "bg-rose-50 text-rose-700";
};

export default function PaymentsPage() {
  const { data: ordersData, loading, error, reload } = useApiResource<Page<Order> | Order[]>("/orders/");
  const { data: refundsData } = useApiResource<Page<Refund> | Refund[]>("/refunds/");
  const [notice, setNotice] = useState("");
  const orders = listResults(ordersData ?? []);
  const refunds = listResults(refundsData ?? []);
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
    try {
      const result = await request<{ url: string }>(`/orders/${orderId}/invoice/`);
      window.location.assign(result.url);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to download invoice.");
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
      {notice && <p role="alert" className="text-sm text-rose-700">{notice}</p>}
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
                  <td className="px-5 py-4 text-slate-600">{order.items.map((item) => item.title).join(", ")}</td>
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
    </div>
  );
}
