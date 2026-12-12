"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Plus, Download, Ban, CheckCircle2, Eye, Upload } from "lucide-react";
import { downloadFile, listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";
import { useAuth } from "@/lib/AuthProvider";

type User = {
  id: number;
  name: string;
  email: string;
  mobile: string;
  role: string;
  status: string;
  date_joined: string;
};
type UserDetail = User & {
  profile: Record<string, string>;
  enrollments: { id: number; course__title: string; status: string; progress_percent: string; source: string }[];
  certificates: { id: number; number: string; course_title: string; status: string; issued_at: string }[];
  payments: { orders: number; paid: number };
  active_sessions: number;
  two_factor: boolean;
};
type UserActivity = {
  audit: { id: number; action: string; created_at: string; ip_address: string | null; target_repr: string }[];
  logins: { success: boolean; reason: string; ip_address: string | null; created_at: string }[];
};
type UserOrder = { number: string; status: string; total: string; currency: string; paid_at: string | null; created_at: string };
type UserImportResult = {
  dry_run: boolean;
  total: number;
  created: number;
  errors: number;
  results: { row: number; email: string; status: "ok" | "created" | "error"; error?: string }[];
};
type RbacRole = { id: number; code: string; name: string; description: string; is_system: boolean; permissions: string[]; users: number };

function UserRoleAssignment({ userId, actorId }: { userId: number; actorId?: number }) {
  const rolesResource = useApiResource<RbacRole[]>("/admin/roles/");
  const assignmentsResource = useApiResource<{ roles: string[] }>(`/admin/users/${userId}/roles/`);
  if (rolesResource.loading || assignmentsResource.loading) {
    return <p role="status" className="text-sm text-slate-500">Loading role assignments...</p>;
  }
  const error = rolesResource.error || assignmentsResource.error;
  if (error) return <p role="alert" className="text-sm text-rose-700">{error}</p>;
  if (!rolesResource.data || !assignmentsResource.data) return <p role="alert" className="text-sm text-rose-700">Role assignments were not returned by the server.</p>;
  return <RoleAssignmentForm key={userId} userId={userId} isSelf={actorId === userId} roles={rolesResource.data} initialCodes={assignmentsResource.data.roles} />;
}

function RoleAssignmentForm({ userId, isSelf, roles, initialCodes }: { userId: number; isSelf: boolean; roles: RbacRole[]; initialCodes: string[] }) {
  const [selected, setSelected] = useState(initialCodes);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function toggle(code: string) {
    setSelected((current) => current.includes(code) ? current.filter((value) => value !== code) : [...current, code]);
  }

  async function saveAssignments() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await request<{ roles: string[] }>(`/admin/users/${userId}/roles/`, {
        method: "PUT",
        body: { roles: selected },
      });
      setSelected(result.roles);
      setNotice("Additional role assignments saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update additional roles.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 border border-slate-200 bg-slate-50 p-4">
      <div><h3 className="font-semibold text-slate-900">Additional role assignments</h3><p className="text-xs text-slate-500">Primary account role is managed separately. Permission escalation is checked by the backend.</p></div>
      {isSelf && <p className="text-xs text-amber-800">You cannot change your own role assignments.</p>}
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}
      <div className="grid gap-2 sm:grid-cols-2">{roles.filter((role) => role.code !== "super_admin").map((role) => <label key={role.code} className="flex items-start gap-2 border border-slate-200 bg-white p-3 text-sm text-slate-700"><input type="checkbox" disabled={isSelf || busy} checked={selected.includes(role.code)} onChange={() => toggle(role.code)} /><span><strong>{role.name}</strong><span className="block text-xs text-slate-500">{role.code} · {role.permissions.length} permissions</span></span></label>)}</div>
      <button type="button" disabled={isSelf || busy} onClick={() => void saveAssignments()} className="bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Save role assignments"}</button>
    </section>
  );
}

function PrimaryRoleEditor({ userId, currentRole, actorId, actorRole, onSaved }: { userId: number; currentRole: string; actorId?: number; actorRole?: string; onSaved: () => Promise<unknown> }) {
  const [role, setRole] = useState(currentRole);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const isSelf = actorId === userId;
  const choices = ["super_admin", "admin", "sub_admin", "support", "teacher", "student"];

  async function saveRole() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<{ role: string }>(`/admin/users/${userId}/primary-role/`, { method: "PUT", body: { role } });
      setNotice("Primary role changed. The user’s active sessions were revoked.");
      await onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to change primary role.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 border border-slate-200 bg-slate-50 p-4">
      <div><h3 className="font-semibold text-slate-900">Primary account role</h3><p className="text-xs text-slate-500">Changing this role revokes the user’s sessions. You cannot change your own role.</p></div>
      <div className="flex flex-wrap items-center gap-2"><select value={role} disabled={isSelf || busy} onChange={(event) => setRole(event.target.value)} className="h-9 border border-slate-200 bg-white px-2 text-sm">{choices.map((choice) => <option key={choice} value={choice} disabled={actorRole !== "super_admin" && (choice === "super_admin" || choice === "admin" || currentRole === "super_admin" || currentRole === "admin")}>{choice.replaceAll("_", " ")}</option>)}</select><button type="button" disabled={isSelf || busy || role === currentRole} onClick={() => void saveRole()} className="bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Change primary role"}</button></div>
      {isSelf && <p className="text-xs text-amber-800">Role changes are disabled for your own account.</p>}
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}
    </section>
  );
}

const badge = (status: string) => status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700";

export default function AdminUsersPage() {
  const { beginImpersonation, user: currentUser } = useAuth();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [blockTarget, setBlockTarget] = useState<User | null>(null);
  const [blockReason, setBlockReason] = useState("");
  const [blockError, setBlockError] = useState("");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [importNotice, setImportNotice] = useState("");
  const [importError, setImportError] = useState("");
  const [importResult, setImportResult] = useState<UserImportResult | null>(null);
  const [importDryRun, setImportDryRun] = useState(true);
  const [exportFormat, setExportFormat] = useState<"csv" | "xlsx">("csv");
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (role) params.set("role", role);
  if (status) params.set("status", status);
  const { data, loading, error, reload } = useApiResource<Page<User> | User[]>(`/admin/users/?${params.toString()}`);
  const users = listResults(data ?? []);
  const detail = useApiResource<UserDetail>(selectedUser ? `/admin/users/${selectedUser.id}/` : null, true, Boolean(selectedUser));
  const activity = useApiResource<UserActivity>(selectedUser ? `/admin/users/${selectedUser.id}/activity/` : null, true, Boolean(selectedUser));
  const orders = useApiResource<Page<UserOrder> | UserOrder[]>(selectedUser ? `/admin/users/${selectedUser.id}/orders/` : null, true, Boolean(selectedUser));

  async function createUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setBusy(true);
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      await request("/admin/users/", {
        method: "POST",
        body: {
          name: String(values.get("name") ?? ""),
          email: String(values.get("email") ?? ""),
          mobile: String(values.get("mobile") ?? ""),
          role: String(values.get("role") ?? "student"),
        },
      });
      form.reset();
      setShowCreate(false);
      setNotice("User created. A password reset code will be sent to the user.");
      await reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to create user.");
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(user: User) {
    setNotice("");
    if (user.status === "active") {
      setBlockTarget(user);
      setBlockReason("");
      setBlockError("");
      return;
    }
    if (user.status !== "blocked" && user.status !== "deactivated") return;
    setBusy(true);
    try {
      const action = "unblock";
      await request(`/admin/users/${user.id}/${action}/`, { method: "POST", body: {} });
      await reload();
      setNotice("User access restored.");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to update user status.");
    } finally {
      setBusy(false);
    }
  }

  async function blockUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = blockReason.trim();
    if (!blockTarget || !reason) {
      setBlockError("Enter a reason before blocking this user.");
      return;
    }
    setBlockError("");
    setNotice("");
    setBusy(true);
    try {
      await request(`/admin/users/${blockTarget.id}/block/`, {
        method: "POST",
        body: { reason },
      });
      setBlockTarget(null);
      setBlockReason("");
      setNotice("User blocked and active sessions revoked.");
      await reload();
    } catch (reason) {
      setBlockError(reason instanceof Error ? reason.message : "Unable to block this user.");
    } finally {
      setBusy(false);
    }
  }

  async function exportUsers() {
    setNotice("");
    try {
      await downloadFile(`/admin/users/export/?fmt=${exportFormat}`, `users.${exportFormat}`);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to export users.");
    }
  }

  async function importUsers(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!(form.get("file") instanceof File)) {
      setImportError("Choose a CSV file first.");
      return;
    }
    form.set("dry_run", String(importDryRun));
    setImportBusy(true);
    setImportNotice("");
    setImportError("");
    try {
      const result = await request<UserImportResult>("/admin/users/import/", { method: "POST", body: form });
      setImportResult(result);
      setImportNotice(importDryRun
        ? `Validation complete: ${result.total - result.errors} valid row(s), ${result.errors} invalid row(s). No users were created.`
        : `Import complete: ${result.created} user(s) created, ${result.errors} row(s) rejected.`);
      if (!importDryRun) await reload();
    } catch (reason) {
      setImportError(reason instanceof Error ? reason.message : "Unable to import users.");
    } finally {
      setImportBusy(false);
    }
  }

  async function userAction(path: string, method: "POST" | "PATCH" | "DELETE", body?: object, successMessage = "User record updated.") {
    if (!selectedUser) return;
    setBusy(true);
    setNotice("");
    try {
      await request(path, { method, body });
      setNotice(successMessage);
      if (method === "DELETE") setSelectedUser(null);
      await Promise.all([reload(), detail.reload(), activity.reload(), orders.reload()]);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to complete the user action.");
    } finally {
      setBusy(false);
    }
  }

  async function impersonateSelected() {
    if (!selectedUser) return;
    const reason = window.prompt(`Why do you need to open a support session as ${selectedUser.name}?`)?.trim();
    if (!reason) return;
    setBusy(true);
    setNotice("");
    try {
      const tokens = await request<{ access: string }>(`/admin/users/${selectedUser.id}/impersonate/`, {
        method: "POST",
        body: { reason },
      });
      const target = await beginImpersonation(tokens.access);
      window.location.assign(target.role === "teacher" ? "/teacher/dashboard" : "/student/dashboard");
    } catch (reasonValue) {
      setNotice(reasonValue instanceof Error ? reasonValue.message : "Unable to start a support session.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-heading text-2xl font-bold text-slate-900">User Management</h1><p className="mt-1 text-slate-600">View, add, edit, and manage all platform users and roles. Public signup is student-only; teacher accounts are created by administrators/super admins.</p></div>
        <div className="flex flex-wrap gap-2"><Link href="/admin/users/deletion-requests" className="border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">Deletion queue</Link><Link href="/admin/users/impersonations" className="border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">Impersonation log</Link><select aria-label="Export format" value={exportFormat} onChange={(event) => setExportFormat(event.target.value as "csv" | "xlsx")} className="border border-slate-200 bg-white px-2 text-sm"><option value="csv">CSV</option><option value="xlsx">Excel</option></select><button onClick={() => void exportUsers()} className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" /> Export</button><button onClick={() => setShowCreate((value) => !value)} className="inline-flex items-center gap-2 rounded-none bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"><Plus className="h-4 w-4" /> Add User</button></div>
      </div>
      {notice && <p role="status" className="text-sm text-slate-700">{notice}</p>}
      <form onSubmit={importUsers} className="flex flex-wrap items-end gap-3 border border-slate-200 bg-white p-4">
        <label className="flex-1 text-sm font-medium text-slate-700">Bulk user import (CSV: name,email[,mobile][,role])<input name="file" type="file" accept=".csv,text/csv" required className="mt-1 block w-full text-sm" /></label>
        <label className="flex items-center gap-2 pb-2 text-sm text-slate-700"><input type="checkbox" checked={importDryRun} onChange={(event) => setImportDryRun(event.target.checked)} /> Validate only (safe preview)</label>
        <button type="submit" disabled={importBusy} className="inline-flex items-center gap-2 bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Upload className="h-4 w-4" />{importBusy ? "Importing..." : importDryRun ? "Validate CSV" : "Create users"}</button>
        {importNotice && <p role="status" className="w-full text-sm text-emerald-800">{importNotice}</p>}
        {importError && <p role="alert" className="w-full text-sm text-rose-700">{importError}</p>}
        {importResult && importResult.errors > 0 && <ul className="w-full list-inside list-disc text-xs text-rose-700">{importResult.results.filter((row) => row.status === "error").map((row) => <li key={`${row.row}-${row.email}`}>Row {row.row} ({row.email || "no email"}): {row.error}</li>)}</ul>}
      </form>
      {showCreate && (
        <form onSubmit={createUser} className="grid gap-4 rounded-none border border-slate-200 bg-white p-5 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">Full name<input name="name" required minLength={2} className="mt-1.5 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="text-sm font-medium text-slate-700">Email<input name="email" type="email" required className="mt-1.5 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="text-sm font-medium text-slate-700">Mobile<input name="mobile" className="mt-1.5 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="text-sm font-medium text-slate-700">Role<select name="role" className="mt-1.5 h-10 w-full border border-slate-200 bg-white px-3 text-sm">{["student", "teacher", "support", "sub_admin", "admin"].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <div className="flex gap-2 sm:col-span-2"><button disabled={busy} className="bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Creating..." : "Create User"}</button><button type="button" onClick={() => setShowCreate(false)} className="border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button></div>
        </form>
      )}
      {blockTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="block-user-title"
            onSubmit={blockUser}
            className="w-full max-w-lg space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div>
              <h2 id="block-user-title" className="font-heading text-lg font-bold text-slate-900">Block {blockTarget.name}?</h2>
              <p className="mt-1 text-sm text-slate-600">The backend will revoke this user&apos;s active sessions. A reason is required and will be recorded.</p>
            </div>
            <label htmlFor="block-user-reason" className="block text-sm font-medium text-slate-700">Reason</label>
            <textarea
              id="block-user-reason"
              value={blockReason}
              onChange={(event) => setBlockReason(event.target.value)}
              required
              minLength={1}
              maxLength={300}
              rows={4}
              autoFocus
              className="w-full rounded-md border border-slate-200 p-3 text-sm outline-none focus:border-violet-500"
            />
            {blockError && <p role="alert" className="text-sm text-rose-700">{blockError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" disabled={busy} onClick={() => setBlockTarget(null)} className="rounded-md border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">Cancel</button>
              <button type="submit" disabled={busy || !blockReason.trim()} className="rounded-md bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50">{busy ? "Blocking..." : "Block user"}</button>
            </div>
          </form>
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search users by name, email, role..." className="h-10 w-full rounded-none border border-slate-200 bg-white pl-9 pr-4 text-sm outline-none focus:border-violet-500" /></div>
        <select value={role} onChange={(event) => setRole(event.target.value)} className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm"><option value="">All Roles</option>{["student", "teacher", "support", "sub_admin", "admin", "super_admin"].map((item) => <option key={item}>{item}</option>)}</select>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm"><option value="">All Status</option>{["active", "blocked", "deactivated", "pending_deletion"].map((item) => <option key={item}>{item}</option>)}</select>
      </div>
      <RequestNotice loading={loading} error={error} />
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">User</th><th className="px-5 py-3 font-medium">Role</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Joined</th><th className="px-5 py-3 font-medium text-right">Actions</th></tr></thead>
      <tbody className="divide-y divide-slate-100">{users.map((user) => (<tr key={user.id} className="hover:bg-slate-50/50"><td className="px-5 py-4"><div className="flex items-center gap-3"><span className="inline-flex h-9 w-9 items-center justify-center rounded-none bg-emerald-100 text-xs font-bold uppercase text-emerald-800">{user.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span><div><p className="font-medium text-slate-900">{user.name}</p><p className="text-xs text-slate-500">{user.email}</p></div></div></td><td className="px-5 py-4 capitalize text-slate-700">{user.role.replace("_", " ")}</td><td className="px-5 py-4"><span className={`rounded-none px-2.5 py-1 text-xs font-semibold capitalize ${badge(user.status)}`}>{user.status.replace("_", " ")}</span></td><td className="px-5 py-4 text-slate-500">{new Date(user.date_joined).toLocaleDateString()}</td><td className="px-5 py-4 text-right"><div className="flex justify-end gap-2"><button type="button" onClick={() => setSelectedUser(user)} aria-label={`View ${user.name}`} className="inline-flex items-center gap-1 border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700"><Eye className="h-3.5 w-3.5" />View</button>{["active", "blocked", "deactivated"].includes(user.status) && <button disabled={busy} onClick={() => void changeStatus(user)} className="inline-flex items-center gap-1 rounded-none border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50">{user.status === "active" ? <Ban className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}{user.status === "active" ? "Block" : "Reactivate"}</button>}</div></td></tr>))}</tbody></table></div>
      {!loading && !error && !users.length && <p className="p-5 text-sm text-slate-500">No users match these filters.</p>}</div>
      {selectedUser && <div role="dialog" aria-modal="true" aria-label="User details" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
        <section className="max-h-[90vh] w-full max-w-4xl overflow-y-auto border border-slate-200 bg-white p-5 shadow-xl">
          <div className="flex items-start justify-between gap-3"><div><h2 className="font-heading text-xl font-bold text-slate-900">{detail.data?.name ?? selectedUser.name}</h2><p className="text-sm text-slate-500">{detail.data?.email ?? selectedUser.email} · {detail.data?.role ?? selectedUser.role}</p></div><button type="button" onClick={() => setSelectedUser(null)} className="text-sm font-semibold text-emerald-800 hover:underline">Close</button></div>
          <div className="mt-4"><RequestNotice loading={detail.loading} error={detail.error} /></div>
          {notice && <p role="status" className="mt-3 text-sm text-slate-700">{notice}</p>}
          {detail.data && <div className="mt-5 space-y-6">
            <form onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              void userAction(`/admin/users/${selectedUser.id}/`, "PATCH", {
                name: String(values.get("name") ?? ""),
                email: String(values.get("email") ?? ""),
                mobile: String(values.get("mobile") ?? ""),
              }, "User details saved.");
            }} className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs font-semibold text-slate-600">Name<input name="name" required maxLength={150} defaultValue={detail.data.name} className="mt-1 h-9 w-full border border-slate-200 px-2 text-sm" /></label>
              <label className="text-xs font-semibold text-slate-600">Email<input name="email" type="email" required defaultValue={detail.data.email} className="mt-1 h-9 w-full border border-slate-200 px-2 text-sm" /></label>
              <label className="text-xs font-semibold text-slate-600">Mobile<input name="mobile" maxLength={20} defaultValue={detail.data.mobile} className="mt-1 h-9 w-full border border-slate-200 px-2 text-sm" /></label>
              <button disabled={busy} className="justify-self-start bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Save changes</button>
            </form>

            <div className="flex flex-wrap gap-2 border-y border-slate-100 py-4">
              <button type="button" disabled={busy} onClick={() => void userAction(`/admin/users/${selectedUser.id}/force-logout/`, "POST", {}, "All user sessions were revoked.")} className="border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">Force logout</button>
              <button type="button" disabled={busy} onClick={() => { if (window.confirm(`Send a password reset code to ${detail.data?.email}?`)) void userAction(`/admin/users/${selectedUser.id}/reset-password/`, "POST", {}, "Password reset email queued."); }} className="border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">Send password reset</button>
              <button type="button" disabled={busy} onClick={() => void userAction(`/admin/users/${selectedUser.id}/verify/`, "POST", { which: "email" }, "Email marked verified.")} className="border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">Verify email</button>
              <button type="button" disabled={busy} onClick={() => void userAction(`/admin/users/${selectedUser.id}/verify/`, "POST", { which: "mobile" }, "Mobile marked verified.")} className="border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">Verify mobile</button>
              <button type="button" disabled={busy} onClick={() => void impersonateSelected()} className="border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-900">Start support session</button>
              <button type="button" disabled={busy} onClick={() => { const reason = window.prompt("Enter a reason for deactivating this account:")?.trim(); if (reason) void userAction(`/admin/users/${selectedUser.id}/deactivate/`, "POST", { reason }, "User account deactivated."); }} className="border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-800">Deactivate</button>
              <button type="button" disabled={busy} onClick={() => { if (!window.confirm(`Anonymize ${detail.data?.name}? This action cannot be undone.`)) return; const reason = window.prompt("Enter the anonymization reason:")?.trim(); if (reason) void userAction(`/admin/users/${selectedUser.id}/`, "DELETE", { reason }, "User account anonymized."); }} className="border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">Anonymize account</button>
            </div>

            <PrimaryRoleEditor userId={selectedUser.id} currentRole={detail.data.role} actorId={currentUser?.id} actorRole={currentUser?.role} onSaved={detail.reload} />
            <UserRoleAssignment userId={selectedUser.id} actorId={currentUser?.id} />

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="border border-slate-100 p-3"><p className="text-xs text-slate-500">Active sessions</p><p className="mt-1 text-lg font-bold text-slate-900">{detail.data.active_sessions}</p></div>
              <div className="border border-slate-100 p-3"><p className="text-xs text-slate-500">Two-factor</p><p className="mt-1 text-lg font-bold text-slate-900">{detail.data.two_factor ? "Enabled" : "Disabled"}</p></div>
              <div className="border border-slate-100 p-3"><p className="text-xs text-slate-500">Orders / paid</p><p className="mt-1 text-lg font-bold text-slate-900">{detail.data.payments.orders} / {detail.data.payments.paid}</p></div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div><h3 className="font-semibold text-slate-900">Enrollments & certificates</h3><ul className="mt-2 divide-y divide-slate-100 text-sm">{detail.data.enrollments.map((item) => <li key={`enrollment-${item.id}`} className="py-2"><span className="font-medium">{item.course__title}</span><span className="text-slate-500"> · {item.status} · {item.progress_percent}%</span></li>)}{detail.data.certificates.map((item) => <li key={`certificate-${item.id}`} className="py-2"><span className="font-medium">{item.course_title}</span><span className="text-slate-500"> · {item.number} · {item.status}</span></li>)}{!detail.data.enrollments.length && !detail.data.certificates.length && <li className="py-2 text-slate-500">No learning records.</li>}</ul></div>
              <div><h3 className="font-semibold text-slate-900">Recent orders</h3><RequestNotice loading={orders.loading} error={orders.error} /><ul className="mt-2 divide-y divide-slate-100 text-sm">{listResults(orders.data ?? []).slice(0, 10).map((item) => <li key={item.number} className="py-2"><span className="font-medium">{item.number}</span><span className="text-slate-500"> · {item.status} · {item.currency} {item.total}</span></li>)}{!orders.loading && !orders.error && !listResults(orders.data ?? []).length && <li className="py-2 text-slate-500">No orders.</li>}</ul></div>
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <div><h3 className="font-semibold text-slate-900">Recent audit activity</h3><RequestNotice loading={activity.loading} error={activity.error} /><ul className="mt-2 divide-y divide-slate-100 text-xs">{(activity.data?.audit ?? []).slice(0, 10).map((item) => <li key={item.id} className="py-2">{item.action} · {new Date(item.created_at).toLocaleString()}</li>)}{!activity.loading && !activity.error && !activity.data?.audit.length && <li className="py-2 text-slate-500">No audit activity.</li>}</ul></div>
              <div><h3 className="font-semibold text-slate-900">Recent login events</h3><ul className="mt-2 divide-y divide-slate-100 text-xs">{(activity.data?.logins ?? []).slice(0, 10).map((item, index) => <li key={`${item.created_at}-${index}`} className="py-2">{item.success ? "Successful" : `Failed${item.reason ? ` (${item.reason})` : ""}`} · {item.ip_address ?? "IP unavailable"} · {new Date(item.created_at).toLocaleString()}</li>)}{!activity.loading && !activity.error && !activity.data?.logins.length && <li className="py-2 text-slate-500">No login events.</li>}</ul></div>
            </div>
          </div>}
        </section>
      </div>}
    </div>
  );
}
