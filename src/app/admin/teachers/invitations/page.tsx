"use client";

import { useState } from "react";
import { Plus, RotateCw, XCircle } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Invitation = {
  id: number;
  email: string;
  name: string;
  commission_percent: string | null;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
  status: "pending" | "accepted" | "revoked" | "expired";
};

const stateStyle: Record<Invitation["status"], string> = {
  pending: "bg-emerald-50 text-emerald-800",
  accepted: "bg-sky-50 text-sky-800",
  revoked: "bg-slate-100 text-slate-600",
  expired: "bg-amber-50 text-amber-800",
};

export default function TeacherInvitationsPage() {
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const invitationsResource = useApiResource<Page<Invitation> | Invitation[]>("/admin/teachers/invitations/");
  const invitations = listResults(invitationsResource.data ?? []);

  async function createInvitation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setNotice("");
    setErrorMessage("");
    setBusy(true);
    try {
      const commission = String(values.get("commission_percent") ?? "").trim();
      await request("/admin/teachers/invitations/", {
        method: "POST",
        body: {
          email: String(values.get("email") ?? ""),
          name: String(values.get("name") ?? ""),
          ...(commission ? { commission_percent: commission } : {}),
        },
      });
      form.reset();
      setNotice("Invitation sent. The acceptance link is delivered to the teacher by email.");
      await invitationsResource.reload();
    } catch (reason) {
      setErrorMessage(reason instanceof Error ? reason.message : "Unable to send teacher invitation.");
    } finally {
      setBusy(false);
    }
  }

  async function revokeInvitation(invitation: Invitation) {
    setNotice("");
    setErrorMessage("");
    setBusy(true);
    try {
      await request(`/admin/teachers/invitations/${invitation.id}/revoke/`, { method: "POST" });
      setNotice(`Invitation for ${invitation.email} revoked.`);
      await invitationsResource.reload();
    } catch (reason) {
      setErrorMessage(reason instanceof Error ? reason.message : "Unable to revoke invitation.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-2xl font-bold text-slate-900">Teacher invitations</h1>
        <p className="mt-1 text-slate-600">Invite instructors using a one-time email link. The acceptance token is never displayed here.</p>
      </header>
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {errorMessage && <p role="alert" className="border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{errorMessage}</p>}

      <form onSubmit={createInvitation} className="grid gap-4 border border-slate-200 bg-white p-5 md:grid-cols-2">
        <h2 className="font-heading text-lg font-bold text-slate-900 md:col-span-2">Send an invitation</h2>
        <label className="text-sm font-medium text-slate-700">Teacher name<input name="name" maxLength={150} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
        <label className="text-sm font-medium text-slate-700">Email address<input name="email" type="email" required maxLength={254} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
        <label className="text-sm font-medium text-slate-700">Commission percent (optional)<input name="commission_percent" type="number" min="0" max="100" step="0.01" className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
        <div className="flex items-end">
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"><Plus className="h-4 w-4" />{busy ? "Sending..." : "Send invitation"}</button>
        </div>
      </form>

      <section className="overflow-hidden border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <h2 className="font-heading text-lg font-bold text-slate-900">Invitation history</h2>
          <button type="button" onClick={() => void invitationsResource.reload()} className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800"><RotateCw className="h-4 w-4" />Refresh</button>
        </div>
        <div className="p-5"><RequestNotice loading={invitationsResource.loading} error={invitationsResource.error} /></div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Invitee</th><th className="px-5 py-3 font-medium">Commission</th><th className="px-5 py-3 font-medium">Created</th><th className="px-5 py-3 font-medium">Expires</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 text-right font-medium">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {invitations.map((invitation) => <tr key={invitation.id}>
                <td className="px-5 py-4"><p className="font-medium text-slate-900">{invitation.name || "Teacher"}</p><p className="text-xs text-slate-500">{invitation.email}</p></td>
                <td className="px-5 py-4 text-slate-700">{invitation.commission_percent == null ? "Default" : `${invitation.commission_percent}%`}</td>
                <td className="px-5 py-4 text-slate-600">{new Date(invitation.created_at).toLocaleDateString()}</td>
                <td className="px-5 py-4 text-slate-600">{new Date(invitation.expires_at).toLocaleDateString()}</td>
                <td className="px-5 py-4"><span className={`px-2.5 py-1 text-xs font-semibold capitalize ${stateStyle[invitation.status]}`}>{invitation.status}</span></td>
                <td className="px-5 py-4 text-right">{invitation.status === "pending" && <button type="button" disabled={busy} onClick={() => void revokeInvitation(invitation)} className="inline-flex items-center gap-1 border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-50"><XCircle className="h-3.5 w-3.5" />Revoke</button>}</td>
              </tr>)}
              {!invitationsResource.loading && !invitationsResource.error && invitations.length === 0 && <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-500">No invitations yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
