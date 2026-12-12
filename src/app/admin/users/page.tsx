"use client";

import { useState } from "react";
import { Search, Plus, Download, Ban, CheckCircle2 } from "lucide-react";
import { downloadFile, listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type User = {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  date_joined: string;
};

const badge = (status: string) => status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700";

export default function AdminUsersPage() {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (role) params.set("role", role);
  if (status) params.set("status", status);
  const { data, loading, error, reload } = useApiResource<Page<User> | User[]>(`/admin/users/?${params.toString()}`);
  const users = listResults(data ?? []);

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
    setBusy(true);
    try {
      const action = user.status === "blocked" ? "unblock" : "block";
      await request(`/admin/users/${user.id}/${action}/`, { method: "POST", body: {} });
      await reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to update user status.");
    } finally {
      setBusy(false);
    }
  }

  async function exportUsers() {
    setNotice("");
    try {
      await downloadFile("/admin/users/export/", "users.csv");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to export users.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-heading text-2xl font-bold text-slate-900">User Management</h1><p className="mt-1 text-slate-600">View, add, edit, and manage all platform users and roles. Public signup is student-only; teacher accounts are created by administrators/super admins.</p></div>
        <div className="flex gap-2"><button onClick={() => void exportUsers()} className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" /> Export</button><button onClick={() => setShowCreate((value) => !value)} className="inline-flex items-center gap-2 rounded-none bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"><Plus className="h-4 w-4" /> Add User</button></div>
      </div>
      {notice && <p role="status" className="text-sm text-slate-700">{notice}</p>}
      {showCreate && (
        <form onSubmit={createUser} className="grid gap-4 rounded-none border border-slate-200 bg-white p-5 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">Full name<input name="name" required minLength={2} className="mt-1.5 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="text-sm font-medium text-slate-700">Email<input name="email" type="email" required className="mt-1.5 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="text-sm font-medium text-slate-700">Mobile<input name="mobile" className="mt-1.5 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="text-sm font-medium text-slate-700">Role<select name="role" className="mt-1.5 h-10 w-full border border-slate-200 bg-white px-3 text-sm">{["student", "teacher", "support", "sub_admin", "admin"].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <div className="flex gap-2 sm:col-span-2"><button disabled={busy} className="bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Creating..." : "Create User"}</button><button type="button" onClick={() => setShowCreate(false)} className="border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button></div>
        </form>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search users by name, email, role..." className="h-10 w-full rounded-none border border-slate-200 bg-white pl-9 pr-4 text-sm outline-none focus:border-violet-500" /></div>
        <select value={role} onChange={(event) => setRole(event.target.value)} className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm"><option value="">All Roles</option>{["student", "teacher", "support", "sub_admin", "admin", "super_admin"].map((item) => <option key={item}>{item}</option>)}</select>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm"><option value="">All Status</option>{["active", "blocked", "deactivated", "pending_deletion"].map((item) => <option key={item}>{item}</option>)}</select>
      </div>
      <RequestNotice loading={loading} error={error} />
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">User</th><th className="px-5 py-3 font-medium">Role</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Joined</th><th className="px-5 py-3 font-medium text-right">Actions</th></tr></thead>
      <tbody className="divide-y divide-slate-100">{users.map((user) => (<tr key={user.id} className="hover:bg-slate-50/50"><td className="px-5 py-4"><div className="flex items-center gap-3"><span className="inline-flex h-9 w-9 items-center justify-center rounded-none bg-violet-100 text-xs font-bold uppercase text-violet-700">{user.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span><div><p className="font-medium text-slate-900">{user.name}</p><p className="text-xs text-slate-500">{user.email}</p></div></div></td><td className="px-5 py-4 capitalize text-slate-700">{user.role.replace("_", " ")}</td><td className="px-5 py-4"><span className={`rounded-none px-2.5 py-1 text-xs font-semibold capitalize ${badge(user.status)}`}>{user.status.replace("_", " ")}</span></td><td className="px-5 py-4 text-slate-500">{new Date(user.date_joined).toLocaleDateString()}</td><td className="px-5 py-4 text-right"><button disabled={busy} onClick={() => void changeStatus(user)} className="inline-flex items-center gap-1 rounded-none border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50">{user.status === "blocked" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}{user.status === "blocked" ? "Unblock" : "Block"}</button></td></tr>))}</tbody></table></div>
      {!loading && !error && !users.length && <p className="p-5 text-sm text-slate-500">No users match these filters.</p>}</div>
    </div>
  );
}
