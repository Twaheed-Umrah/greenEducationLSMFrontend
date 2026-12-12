"use client";

import { useState } from "react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type DeletionRequest = {
  id: number;
  user: { id: number; name: string; email: string };
  scheduled_for: string;
  reason: string;
  created_at: string;
};

export default function DeletionRequestsPage() {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const resource = useApiResource<Page<DeletionRequest> | DeletionRequest[]>("/admin/users/deletion-requests/");
  const requests = listResults(resource.data ?? []);

  async function act(item: DeletionRequest, action: "cancel" | "process") {
    if (action === "process" && !window.confirm(`Permanently anonymize ${item.user.name} now? This cannot be undone.`)) return;
    setBusyId(item.id);
    setNotice("");
    setActionError("");
    try {
      await request(`/admin/users/deletion-requests/${item.id}/${action}/`, { method: "POST" });
      setNotice(action === "process" ? "Deletion processed and account anonymized." : "Pending deletion cancelled.");
      await resource.reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : `Unable to ${action} this request.`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header><h1 className="font-heading text-2xl font-bold text-slate-900">Account deletion queue</h1><p className="mt-1 text-slate-600">Review requests during the grace period. Processing immediately anonymizes the account.</p></header>
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {actionError && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{actionError}</p>}
      <section className="overflow-hidden border border-slate-200 bg-white">
        <div className="p-5"><RequestNotice loading={resource.loading} error={resource.error} /></div>
        <div className="overflow-x-auto"><table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Account</th><th className="px-5 py-3 font-medium">Requested</th><th className="px-5 py-3 font-medium">Scheduled for</th><th className="px-5 py-3 font-medium">Reason</th><th className="px-5 py-3 text-right font-medium">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{requests.map((item) => <tr key={item.id}>
            <td className="px-5 py-4"><p className="font-medium text-slate-900">{item.user.name}</p><p className="text-xs text-slate-500">{item.user.email}</p></td>
            <td className="px-5 py-4 text-slate-600">{new Date(item.created_at).toLocaleString()}</td>
            <td className="px-5 py-4 text-slate-600">{new Date(item.scheduled_for).toLocaleString()}</td>
            <td className="max-w-xs px-5 py-4 text-slate-600">{item.reason || "Not provided"}</td>
            <td className="px-5 py-4"><div className="flex justify-end gap-2"><button type="button" disabled={busyId === item.id} onClick={() => void act(item, "cancel")} className="border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50">Cancel request</button><button type="button" disabled={busyId === item.id} onClick={() => void act(item, "process")} className="border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-50">Process now</button></div></td>
          </tr>)}
          {!resource.loading && !resource.error && requests.length === 0 && <tr><td colSpan={5} className="px-5 py-8 text-center text-slate-500">No pending account deletions.</td></tr>}</tbody>
        </table></div>
      </section>
    </div>
  );
}
