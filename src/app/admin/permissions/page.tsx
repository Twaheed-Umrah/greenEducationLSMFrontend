"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { listResults } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Permission = { code: string; resource: string; description: string };

export default function AdminPermissionsPage() {
  const resource = useApiResource<Permission[]>("/admin/permissions/");
  const [query, setQuery] = useState("");
  const permissions = listResults(resource.data ?? []).filter((permission) =>
    `${permission.code} ${permission.resource} ${permission.description}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Access control</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Permission catalog</h1><p className="mt-1 text-slate-600">Read-only list of permission codes and their backend resource descriptions.</p></header>
      <RequestNotice loading={resource.loading} error={resource.error} />
      <label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 w-full border border-slate-200 bg-white pl-9 pr-3 text-sm" placeholder="Search code, resource, or description" /></label>
      <div className="overflow-hidden border border-slate-200 bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Code</th><th className="px-5 py-3 font-medium">Resource</th><th className="px-5 py-3 font-medium">Description</th></tr></thead><tbody className="divide-y divide-slate-100">{permissions.map((permission) => <tr key={permission.code}><td className="px-5 py-3 font-mono text-xs font-semibold text-emerald-900">{permission.code}</td><td className="px-5 py-3 capitalize text-slate-700">{permission.resource}</td><td className="px-5 py-3 text-slate-600">{permission.description}</td></tr>)}</tbody></table>
        {!resource.loading && !resource.error && permissions.length === 0 && <p className="p-5 text-sm text-slate-500">No permissions match this search.</p>}
      </div>
    </div>
  );
}
