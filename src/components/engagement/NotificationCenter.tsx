"use client";

import { useState } from "react";
import { Bell, Check, CheckCheck, Smartphone, Trash2 } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type NotificationItem = {
  id: number;
  category: string;
  key: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
};
type Device = { id: number; token: string; platform: "android" | "ios" | "web"; created_at: string };
type Preferences = {
  preferences: Record<string, Record<"email" | "sms" | "whatsapp" | "push", boolean>>;
  locked_email_categories: string[];
};
const channels = ["email", "sms", "whatsapp", "push"] as const;

function PreferencesForm({ initial }: { initial: Preferences }) {
  const [values, setValues] = useState(initial.preferences);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function save() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await request<Preferences>("/notifications/preferences/", { method: "PUT", body: values });
      setValues(result.preferences);
      setNotice("Notification preferences saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save notification preferences.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 border border-slate-200 bg-white p-5">
      <div><h2 className="font-heading text-lg font-bold text-slate-900">Delivery preferences</h2><p className="mt-1 text-sm text-slate-500">Email for transactional categories may be required. SMS, WhatsApp, and push need the relevant provider configured.</p></div>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}
      <div className="overflow-x-auto"><table className="w-full min-w-[36rem] text-left text-sm"><thead className="border-b border-slate-100 text-xs text-slate-500"><tr><th className="py-2 font-medium">Category</th>{channels.map((channel) => <th key={channel} className="px-2 py-2 text-center font-medium capitalize">{channel}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{Object.entries(values).map(([category, settings]) => <tr key={category}><td className="py-3 font-medium capitalize text-slate-800">{category.replaceAll("_", " ")}</td>{channels.map((channel) => <td key={channel} className="px-2 py-3 text-center"><input type="checkbox" aria-label={`${category} via ${channel}`} checked={settings[channel]} disabled={channel === "email" && initial.locked_email_categories.includes(category)} onChange={(event) => setValues((current) => ({ ...current, [category]: { ...current[category], [channel]: event.target.checked } }))} /></td>)}</tr>)}</tbody></table></div>
      <button type="button" disabled={busy} onClick={() => void save()} className="bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Save preferences"}</button>
    </section>
  );
}

export function NotificationCenter() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [deviceToken, setDeviceToken] = useState("");
  const [devicePlatform, setDevicePlatform] = useState<Device["platform"]>("web");
  const [deviceBusy, setDeviceBusy] = useState(false);
  const query = new URLSearchParams();
  if (unreadOnly) query.set("unread", "true");
  if (category) query.set("category", category);
  query.set("page", String(page));
  const notificationsResource = useApiResource<Page<NotificationItem> | NotificationItem[]>(`/notifications/?${query.toString()}`);
  const countResource = useApiResource<{ unread: number; by_category: Record<string, number> }>("/notifications/unread-count/");
  const preferencesResource = useApiResource<Preferences>("/notifications/preferences/");
  const devicesResource = useApiResource<Device[]>("/notifications/devices/");
  const notifications = listResults(notificationsResource.data ?? []);
  const devices = listResults(devicesResource.data ?? []);
  const pageData = notificationsResource.data && !Array.isArray(notificationsResource.data) ? notificationsResource.data : null;
  const categoryChoices = Object.keys(preferencesResource.data?.preferences ?? {});

  async function refreshNotifications() {
    await Promise.all([notificationsResource.reload(), countResource.reload()]);
  }

  async function readNotification(item: NotificationItem) {
    setActionError("");
    setActionNotice("");
    try {
      await request<NotificationItem>(`/notifications/${item.id}/read/`, { method: "POST" });
      await refreshNotifications();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to mark this notification as read.");
    }
  }

  async function deleteNotification(item: NotificationItem) {
    setActionError("");
    setActionNotice("");
    try {
      await request<void>(`/notifications/${item.id}/read/`, { method: "DELETE" });
      setActionNotice("Notification deleted.");
      await refreshNotifications();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to delete this notification.");
    }
  }

  async function readAll() {
    setActionError("");
    setActionNotice("");
    try {
      const result = await request<{ updated: number }>("/notifications/read-all/", { method: "POST" });
      setActionNotice(`${result.updated} notification(s) marked read.`);
      await refreshNotifications();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to mark all notifications as read.");
    }
  }

  async function registerDevice(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeviceBusy(true);
    setActionError("");
    setActionNotice("");
    try {
      await request<Device>("/notifications/devices/", { method: "POST", body: { token: deviceToken.trim(), platform: devicePlatform } });
      setDeviceToken("");
      setActionNotice("Device registered. Push delivery still depends on provider configuration.");
      await devicesResource.reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to register this device.");
    } finally {
      setDeviceBusy(false);
    }
  }

  async function removeDevice(device: Device) {
    if (!window.confirm(`Unregister this ${device.platform} device?`)) return;
    setDeviceBusy(true);
    setActionError("");
    setActionNotice("");
    try {
      await request<void>(`/notifications/devices/${device.id}/`, { method: "DELETE" });
      setActionNotice("Device unregistered.");
      await devicesResource.reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to unregister this device.");
    } finally {
      setDeviceBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Your account</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Notifications</h1><p className="mt-1 text-slate-600">View updates, control delivery channels, and manage registered devices.</p></header>
      <div className="grid gap-3 md:grid-cols-3"><div className="border border-emerald-200 bg-emerald-50 p-4"><p className="text-xs font-semibold uppercase text-emerald-800">Unread</p><p className="mt-1 text-2xl font-bold text-emerald-950">{countResource.data?.unread ?? 0}</p></div>{Object.entries(countResource.data?.by_category ?? {}).slice(0, 2).map(([name, value]) => <div key={name} className="border border-slate-200 bg-white p-4"><p className="text-xs font-semibold uppercase text-slate-500">{name.replaceAll("_", " ")}</p><p className="mt-1 text-2xl font-bold text-slate-900">{value}</p></div>)}</div>
      <RequestNotice loading={countResource.loading} error={countResource.error} />
      {actionError && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{actionError}</p>}
      {actionNotice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{actionNotice}</p>}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">Inbox</h2><p className="text-sm text-slate-500">Mark individual items or all unread items as read.</p></div><div className="flex flex-wrap items-center gap-2"><select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }} className="h-9 border border-slate-200 bg-white px-2 text-sm"><option value="">All categories</option>{categoryChoices.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select><label className="inline-flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={unreadOnly} onChange={(event) => { setUnreadOnly(event.target.checked); setPage(1); }} />Unread only</label><button type="button" disabled={!countResource.data?.unread} onClick={() => void readAll()} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs font-semibold disabled:opacity-40"><CheckCheck className="h-4 w-4" />Mark all read</button></div></div>
        <RequestNotice loading={notificationsResource.loading} error={notificationsResource.error} />
        <div className="space-y-3">{notifications.map((item) => <article key={item.id} className={`border bg-white p-4 ${item.is_read ? "border-slate-200" : "border-emerald-200"}`}><div className="flex items-start gap-3"><Bell className={`mt-0.5 h-5 w-5 shrink-0 ${item.is_read ? "text-slate-400" : "text-emerald-700"}`} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-semibold text-slate-900">{item.title}</h3><p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{item.body}</p></div><span className="text-xs text-slate-400">{new Date(item.created_at).toLocaleString()}</span></div><p className="mt-2 text-xs capitalize text-slate-500">{item.category.replaceAll("_", " ")}{!item.is_read ? " · unread" : ""}</p><details className="mt-2"><summary className="cursor-pointer text-xs font-medium text-emerald-800">Details</summary><pre className="mt-2 overflow-auto bg-slate-50 p-2 text-xs text-slate-600">{JSON.stringify(item.data, null, 2)}</pre></details><div className="mt-3 flex gap-2">{!item.is_read && <button type="button" onClick={() => void readNotification(item)} className="inline-flex items-center gap-1 border border-emerald-200 px-2.5 py-1.5 text-xs font-semibold text-emerald-800"><Check className="h-3.5 w-3.5" />Mark read</button>}<button type="button" onClick={() => void deleteNotification(item)} className="inline-flex items-center gap-1 border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600"><Trash2 className="h-3.5 w-3.5" />Delete</button></div></div></div></article>)}</div>
        {!notificationsResource.loading && !notificationsResource.error && notifications.length === 0 && <div className="border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">No notifications match these filters.</div>}
        {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between"><button type="button" disabled={!pageData.previous || notificationsResource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">Page {page}</span><button type="button" disabled={!pageData.next || notificationsResource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Next</button></div>}
      </section>
      {preferencesResource.data ? <PreferencesForm initial={preferencesResource.data} /> : <RequestNotice loading={preferencesResource.loading} error={preferencesResource.error} />}
      <section className="space-y-4 border border-slate-200 bg-white p-5">
        <div><h2 className="inline-flex items-center gap-2 font-heading text-lg font-bold text-slate-900"><Smartphone className="h-5 w-5 text-emerald-700" />Registered devices</h2><p className="mt-1 text-sm text-slate-500">Push provider setup is optional and is not included in the backend.</p></div>
        <RequestNotice loading={devicesResource.loading} error={devicesResource.error} />
        <form onSubmit={registerDevice} className="grid gap-3 md:grid-cols-[1fr_150px_auto]">
          <label className="text-sm font-medium text-slate-700">Device token<input required minLength={8} maxLength={300} value={deviceToken} onChange={(event) => setDeviceToken(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
          <label className="text-sm font-medium text-slate-700">Platform<select value={devicePlatform} onChange={(event) => setDevicePlatform(event.target.value as Device["platform"])} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"><option value="web">Web</option><option value="android">Android</option><option value="ios">iOS</option></select></label>
          <button type="submit" disabled={deviceBusy} className="h-10 self-end bg-emerald-700 px-4 text-sm font-semibold text-white disabled:opacity-50">{deviceBusy ? "Saving..." : "Register"}</button>
        </form>
        <p className="text-xs text-amber-800">Registering an already-used token moves it to this account.</p>
        <ul className="divide-y divide-slate-100">{devices.map((device) => <li key={device.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div><p className="font-medium capitalize text-slate-800">{device.platform} device</p><p className="text-xs text-slate-500">Token ending in {device.token.slice(-8)} · registered {new Date(device.created_at).toLocaleDateString()}</p></div><button type="button" disabled={deviceBusy} onClick={() => void removeDevice(device)} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" />Unregister</button></li>)}</ul>
        {!devicesResource.loading && !devicesResource.error && devices.length === 0 && <p className="text-sm text-slate-500">No devices registered.</p>}
      </section>
    </div>
  );
}
