"use client";

import { useState } from "react";
import { Pencil, PlusCircle, Trash2, X } from "lucide-react";
import { listResults, request } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Role = {
  id: number;
  code: string;
  name: string;
  description: string;
  is_system: boolean;
  permissions: string[];
  users: number;
};
type Permission = { code: string; resource: string; description: string };
const emptyForm = { code: "", name: "", description: "" };

export default function AdminRolesPage() {
  const rolesResource = useApiResource<Role[]>("/admin/roles/");
  const permissionsResource = useApiResource<Permission[]>("/admin/permissions/");
  const roles = listResults(rolesResource.data ?? []);
  const permissions = listResults(permissionsResource.data ?? []);
  const [form, setForm] = useState(emptyForm);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [editing, setEditing] = useState<Role | null>(null);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function startEdit(role: Role) {
    setEditing(role);
    setForm({ code: role.code, name: role.name, description: role.description });
    setSelectedPermissions(role.permissions);
    setError("");
    setNotice("");
  }

  function clearForm() {
    setEditing(null);
    setForm(emptyForm);
    setSelectedPermissions([]);
  }

  function togglePermission(code: string) {
    setSelectedPermissions((current) => current.includes(code) ? current.filter((value) => value !== code) : [...current, code]);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const body = editing
        ? { ...(editing.is_system ? {} : { name: form.name.trim() }), description: form.description.trim(), permissions: selectedPermissions }
        : { code: form.code.trim(), name: form.name.trim(), description: form.description.trim(), permissions: selectedPermissions };
      await request<Role>(editing ? `/admin/roles/${editing.id}/` : "/admin/roles/", { method: editing ? "PATCH" : "POST", body });
      setNotice(editing ? `Role "${form.name}" updated.` : `Role "${form.name}" created.`);
      clearForm();
      await rolesResource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save this role.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(role: Role) {
    if (!window.confirm(`Delete role "${role.name}"?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<void>(`/admin/roles/${role.id}/`, { method: "DELETE" });
      setNotice(`Role "${role.name}" deleted.`);
      if (editing?.id === role.id) clearForm();
      await rolesResource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete this role.");
    } finally {
      setBusy(false);
    }
  }

  const filteredPermissions = permissions.filter((permission) => {
    const text = `${permission.code} ${permission.resource} ${permission.description}`.toLowerCase();
    return text.includes(search.toLowerCase());
  });
  const permissionGroups = Object.groupBy(filteredPermissions, (permission) => permission.resource);

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Access control</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Roles & permissions</h1><p className="mt-1 text-slate-600">Create custom roles and assign only permissions that your account is allowed to grant.</p></header>
      <RequestNotice loading={rolesResource.loading || permissionsResource.loading} error={rolesResource.error || permissionsResource.error} />
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <form onSubmit={save} className="space-y-4 border border-slate-200 bg-white p-5">
        <h2 className="font-heading text-lg font-bold text-slate-900">{editing ? `Edit ${editing.name}` : "Create a role"}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {!editing && <label className="text-sm font-medium text-slate-700">Role code<input required pattern="[a-zA-Z0-9_-]+" maxLength={40} value={form.code} onChange={(event) => setForm((current) => ({ ...current, code: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3" placeholder="content_moderator" /></label>}
          <label className="text-sm font-medium text-slate-700">Name<input required maxLength={80} disabled={Boolean(editing?.is_system)} value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 disabled:bg-slate-50" /></label>
          <label className="text-sm font-medium text-slate-700 md:col-span-2">Description<textarea maxLength={300} rows={2} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="mt-1 w-full border border-slate-200 p-3" /></label>
        </div>
        <div className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="font-semibold text-slate-900">Permission grants</h3><p className="text-xs text-slate-500">Selected: {selectedPermissions.length}</p></div><input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Filter permissions" placeholder="Filter permissions..." className="h-9 border border-slate-200 px-3 text-sm" /></div>
          <div className="max-h-[28rem] space-y-4 overflow-auto border border-slate-200 p-4">{Object.entries(permissionGroups).map(([resource, group]) => <fieldset key={resource}><legend className="mb-2 text-sm font-bold capitalize text-emerald-900">{resource}</legend><div className="grid gap-2 sm:grid-cols-2">{(group ?? []).map((permission) => <label key={permission.code} className="flex items-start gap-2 border border-slate-100 p-2 text-xs text-slate-700"><input type="checkbox" checked={selectedPermissions.includes(permission.code)} onChange={() => togglePermission(permission.code)} /><span><strong>{permission.code}</strong><span className="block text-slate-500">{permission.description}</span></span></label>)}</div></fieldset>)}</div>
        </div>
        <div className="flex gap-2"><button type="submit" disabled={busy || permissionsResource.loading} className="inline-flex items-center gap-2 bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><PlusCircle className="h-4 w-4" />{busy ? "Saving..." : editing ? "Save role" : "Create role"}</button>{editing && <button type="button" onClick={clearForm} className="inline-flex items-center gap-2 border border-slate-300 px-4 py-2 text-sm"><X className="h-4 w-4" />Cancel</button>}</div>
      </form>
      <section className="space-y-3">{roles.map((role) => <article key={role.id} className="flex flex-wrap items-start justify-between gap-4 border border-slate-200 bg-white p-4"><div><p className="font-semibold text-slate-900">{role.name} <span className="ml-2 text-xs font-normal text-slate-400">{role.code}</span>{role.is_system && <span className="ml-2 text-xs text-emerald-700">System</span>}</p><p className="mt-1 text-sm text-slate-600">{role.description || "No description"}</p><p className="mt-1 text-xs text-slate-500">{role.permissions.length} permissions · {role.users} assigned users</p></div><div className="flex gap-2"><button type="button" disabled={role.code === "super_admin"} onClick={() => startEdit(role)} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs font-semibold disabled:opacity-40"><Pencil className="h-3.5 w-3.5" />Edit</button><button type="button" disabled={busy || role.is_system} onClick={() => void remove(role)} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-40"><Trash2 className="h-3.5 w-3.5" />Delete</button></div></article>)}</section>
    </div>
  );
}
