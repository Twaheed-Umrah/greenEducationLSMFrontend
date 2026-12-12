"use client";

import { FormEvent, useState } from "react";
import { Search } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Contact = { id: number; name: string; email: string; subject: string; message: string; status: "new" | "handled" | "spam"; handled_by: number | null; created_at: string };
const input = "h-10 rounded-md border border-slate-200 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-none";

export default function CmsInboxPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [applied, setApplied] = useState({ query: "", status: "" });
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ page: String(page) });
  if (applied.query) params.set("q", applied.query);
  if (applied.status) params.set("status", applied.status);
  const resource = useApiResource<Page<Contact> | Contact[]>(`/admin/cms/contact/?${params.toString()}`);
  const contacts = listResults(resource.data ?? []);
  const pageInfo = Array.isArray(resource.data) ? null : resource.data;
  const [selected, setSelected] = useState<Contact | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setApplied({ query: query.trim(), status });
    setSelected(null);
  }
  async function showDetails(contact: Contact) {
    setSelected(contact);
    setBusy(true);
    setError("");
    try {
      setSelected(await request<Contact>(`/admin/cms/contact/${contact.id}/`));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load contact details.");
    } finally {
      setBusy(false);
    }
  }
  async function setContactStatus(contact: Contact, next: Contact["status"]) {
    setBusy(true); setNotice(""); setError("");
    try {
      const updated = await request<Contact>(`/admin/cms/contact/${contact.id}/`, { method: "PATCH", body: { status: next } });
      setSelected(updated);
      setNotice(`Submission marked ${next}.`);
      await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update the submission."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Content studio / Support</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Contact inbox</h1><p className="mt-1 text-sm text-slate-600">Search inbound requests and mark messages new, handled, or spam.</p></header>
      {notice && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      <form onSubmit={search} className="flex flex-col gap-3 rounded-xl border border-emerald-100 bg-white p-4 shadow-sm sm:flex-row">
        <label className="sr-only" htmlFor="contact-search">Search contacts</label><input id="contact-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, or subject" className={`${input} min-w-0 flex-1`} />
        <label className="sr-only" htmlFor="contact-status">Filter by status</label><select id="contact-status" value={status} onChange={(e) => setStatus(e.target.value)} className={input}><option value="">All statuses</option><option value="new">New</option><option value="handled">Handled</option><option value="spam">Spam</option></select>
        <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900"><Search className="h-4 w-4" />Search</button>
      </form>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)]">
        <section className="rounded-xl border border-emerald-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-heading text-lg font-semibold text-slate-900">Submissions</h2></div>
          <RequestNotice loading={resource.loading} error={resource.error} />
          <div className="divide-y divide-slate-100">
            {contacts.map((contact) => <button key={contact.id} type="button" disabled={busy} onClick={() => void showDetails(contact)} className={`block w-full px-5 py-4 text-left transition hover:bg-emerald-50/50 disabled:opacity-60 ${selected?.id === contact.id ? "bg-emerald-50" : ""}`}>
              <span className="flex items-start justify-between gap-3"><span className="min-w-0"><span className="block truncate font-semibold text-slate-900">{contact.subject || "(No subject)"}</span><span className="mt-1 block text-sm text-slate-600">{contact.name} · {contact.email}</span></span><span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${contact.status === "new" ? "bg-amber-50 text-amber-800" : contact.status === "handled" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{contact.status}</span></span>
              <span className="mt-2 block line-clamp-2 text-sm text-slate-500">{contact.message}</span><span className="mt-2 block text-xs text-slate-400">{new Date(contact.created_at).toLocaleString()}</span>
            </button>)}
            {!resource.loading && !resource.error && contacts.length === 0 && <p className="p-6 text-sm text-slate-500">No contact submissions match this filter.</p>}
          </div>
          {pageInfo && <nav aria-label="Contact pagination" className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((v) => Math.max(1, v - 1))} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} submissions</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((v) => v + 1)} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Next</button></nav>}
        </section>
        <aside className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm">
          <h2 className="font-heading text-lg font-semibold text-slate-900">Message details</h2>
          {selected ? <div className="mt-4 space-y-4">
            <div><p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">{selected.status} · {new Date(selected.created_at).toLocaleString()}</p><h3 className="mt-1 text-xl font-semibold text-slate-900">{selected.subject || "(No subject)"}</h3></div>
            <dl className="grid gap-2 text-sm sm:grid-cols-2"><div><dt className="text-xs text-slate-500">From</dt><dd className="font-medium text-slate-800">{selected.name}</dd></div><div><dt className="text-xs text-slate-500">Email</dt><dd><a className="font-medium text-emerald-800 hover:underline" href={`mailto:${selected.email}`}>{selected.email}</a></dd></div></dl>
            <p className="whitespace-pre-wrap rounded-lg bg-emerald-50/60 p-4 text-sm leading-6 text-slate-700">{selected.message}</p>
            <div className="flex flex-wrap gap-2">{(["new", "handled", "spam"] as const).map((next) => <button key={next} type="button" disabled={busy || selected.status === next} onClick={() => void setContactStatus(selected, next)} className={`rounded-md px-3 py-2 text-sm font-semibold capitalize disabled:opacity-40 ${next === "spam" ? "border border-rose-200 text-rose-700 hover:bg-rose-50" : "bg-emerald-800 text-white hover:bg-emerald-900"}`}>{busy ? "Updating..." : `Mark ${next}`}</button>)}</div>
          </div> : <p className="mt-3 text-sm text-slate-500">Choose a submission to review its full message and update its status.</p>}
        </aside>
      </div>
    </div>
  );
}
