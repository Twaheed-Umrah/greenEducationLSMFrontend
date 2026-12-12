"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LifeBuoy, Plus, Search, MessageCircle, BookOpen } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Ticket = {
  id: number;
  subject: string;
  status: string;
  priority: string;
  updated_at: string;
};

const badge = (status: string) => {
  if (status === "open") return "bg-amber-50 text-amber-700";
  if (status === "pending") return "bg-blue-50 text-blue-700";
  return "bg-emerald-50 text-emerald-700";
};

export default function SupportPage() {
  const { data, loading, error, reload } = useApiResource<Page<Ticket> | Ticket[]>("/support/tickets/");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const tickets = useMemo(
    () => listResults(data ?? []).filter((ticket) => ticket.subject.toLowerCase().includes(query.toLowerCase())),
    [data, query],
  );

  async function createTicket(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setBusy(true);
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      await request("/support/tickets/", {
        method: "POST",
        body: {
          subject: String(values.get("subject") ?? ""),
          body: String(values.get("body") ?? ""),
          category: String(values.get("category") ?? "other"),
          priority: String(values.get("priority") ?? "normal"),
        },
      });
      form.reset();
      setCreating(false);
      setNotice("Your support ticket was created.");
      await reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to create the support ticket.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Help & Support</h1>
          <p className="mt-1 text-slate-600">Get help, browse FAQs, or contact our support team.</p>
        </div>
        <button type="button" onClick={() => setCreating((value) => !value)} className="inline-flex items-center gap-2 rounded-none bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"><Plus className="h-4 w-4" /> New Ticket</button>
      </div>
      {notice && <p role="status" className="text-sm text-slate-700">{notice}</p>}
      {creating && (
        <form onSubmit={createTicket} className="space-y-4 rounded-none border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-heading text-lg font-bold text-slate-900">Open a support ticket</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">Subject
              <input name="subject" required maxLength={200} className="mt-1.5 h-10 w-full border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" />
            </label>
            <label className="text-sm font-medium text-slate-700">Category
              <select name="category" className="mt-1.5 h-10 w-full border border-slate-200 bg-white px-3 text-sm">
                {["other", "course", "payment", "account", "technical"].map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium text-slate-700">Describe your issue
            <textarea name="body" required maxLength={5000} rows={4} className="mt-1.5 w-full border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500" />
          </label>
          <div className="flex items-center gap-3">
            <button disabled={busy} className="rounded-none bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Submitting..." : "Submit Ticket"}</button>
            <button type="button" onClick={() => setCreating(false)} className="rounded-none border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
          </div>
        </form>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { title: "FAQ & Help Center", desc: "Browse articles and common questions.", icon: BookOpen, href: "/help-center" },
          { title: "Messages", desc: "View conversations with your instructors.", icon: MessageCircle, href: "/student/community" },
          { title: "Contact Support", desc: "Reach us via email or ticket.", icon: LifeBuoy, href: "/contact" },
        ].map((item) => { const Icon = item.icon; return (
          <Link href={item.href} key={item.title} className="rounded-none border border-slate-200 bg-white p-5 hover:border-emerald-200"><span className="inline-flex h-10 w-10 items-center justify-center rounded-none bg-emerald-50 text-emerald-700"><Icon className="h-5 w-5" /></span><h3 className="mt-3 font-heading text-base font-semibold text-slate-900">{item.title}</h3><p className="mt-1 text-sm text-slate-500">{item.desc}</p></Link>
        );})}
      </div>
      <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-bold text-slate-900">My Support Tickets</h2>
          <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tickets..." className="h-9 w-56 rounded-none border border-slate-200 pl-9 pr-3 text-sm outline-none" /></div>
        </div>
        <div className="mt-3"><RequestNotice loading={loading} error={error} /></div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-slate-500"><tr><th className="py-2 pr-4 font-medium">Ticket</th><th className="py-2 pr-4 font-medium">Subject</th><th className="py-2 pr-4 font-medium">Priority</th><th className="py-2 pr-4 font-medium">Status</th><th className="py-2 font-medium">Last Updated</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {tickets.map((ticket) => (
                <tr key={ticket.id}><td className="py-3 pr-4 font-medium text-slate-900">#{ticket.id}</td><td className="py-3 pr-4 text-slate-700">{ticket.subject}</td><td className="py-3 pr-4 capitalize text-slate-600">{ticket.priority}</td><td className="py-3 pr-4"><span className={`rounded-none px-2.5 py-1 text-xs font-semibold capitalize ${badge(ticket.status)}`}>{ticket.status}</span></td><td className="py-3 text-slate-500">{new Date(ticket.updated_at).toLocaleDateString()}</td></tr>
              ))}
            </tbody>
          </table>
          {!loading && !error && !tickets.length && <p className="py-4 text-sm text-slate-500">You have no tickets matching this search.</p>}
        </div>
      </section>
    </div>
  );
}
