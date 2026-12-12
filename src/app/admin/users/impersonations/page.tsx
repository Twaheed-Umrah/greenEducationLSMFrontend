"use client";

import { listResults, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Impersonation = {
  id: number;
  admin: { id: number; name: string };
  target: { id: number; name: string };
  reason: string;
  created_at: string;
  ended_at: string | null;
};

export default function ImpersonationHistoryPage() {
  const resource = useApiResource<Page<Impersonation> | Impersonation[]>("/admin/users/impersonations/");
  const records = listResults(resource.data ?? []);
  return (
    <div className="space-y-6">
      <header><h1 className="font-heading text-2xl font-bold text-slate-900">Impersonation history</h1><p className="mt-1 text-slate-600">Audited support access: who started a session, which account was targeted, and the required reason.</p></header>
      <section className="overflow-hidden border border-slate-200 bg-white">
        <div className="p-5"><RequestNotice loading={resource.loading} error={resource.error} /></div>
        <div className="overflow-x-auto"><table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Administrator</th><th className="px-5 py-3 font-medium">Target account</th><th className="px-5 py-3 font-medium">Reason</th><th className="px-5 py-3 font-medium">Started</th><th className="px-5 py-3 font-medium">Ended</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{records.map((record) => <tr key={record.id}>
            <td className="px-5 py-4 text-slate-800">{record.admin.name} <span className="text-xs text-slate-400">#{record.admin.id}</span></td>
            <td className="px-5 py-4 text-slate-800">{record.target.name} <span className="text-xs text-slate-400">#{record.target.id}</span></td>
            <td className="max-w-sm px-5 py-4 text-slate-600">{record.reason}</td>
            <td className="px-5 py-4 text-slate-600">{new Date(record.created_at).toLocaleString()}</td>
            <td className="px-5 py-4 text-slate-600">{record.ended_at ? new Date(record.ended_at).toLocaleString() : "Active"}</td>
          </tr>)}
          {!resource.loading && !resource.error && records.length === 0 && <tr><td colSpan={5} className="px-5 py-8 text-center text-slate-500">No impersonation sessions have been recorded.</td></tr>}</tbody>
        </table></div>
      </section>
    </div>
  );
}
