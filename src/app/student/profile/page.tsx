"use client";

import { useRef, useState } from "react";
import { User, Mail, Phone, MapPin, Globe, Camera, Shield, Bell, Trash2 } from "lucide-react";
import { request, resolveMediaUrl } from "@/lib/api";
import { useAuth } from "@/lib/AuthProvider";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type ProfileData = {
  name: string;
  bio: string;
  country: string;
  state: string;
  language: string;
  timezone: string;
};

export default function ProfilePage() {
  const { data, loading, error, reload } = useApiResource<ProfileData>("/me/profile/");
  const { user, reloadUser } = useAuth();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [pwForm, setPwForm] = useState({ current_password: "", new_password: "" });
  const [pwBusy, setPwBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const avatarSrc = resolveMediaUrl(user?.avatar);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      await request<ProfileData>("/me/profile/", {
        method: "PATCH",
        body: {
          name: String(form.get("name") ?? ""),
          bio: String(form.get("bio") ?? ""),
          country: String(form.get("country") ?? ""),
          state: String(form.get("state") ?? ""),
          language: String(form.get("language") ?? ""),
          timezone: String(form.get("timezone") ?? ""),
        },
      });
      setNotice("Profile changes saved.");
      await Promise.all([reload(), reloadUser()]);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save profile changes.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadAvatar(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setNotice("");
    setAvatarBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      await request("/me/avatar/", { method: "POST", body: form });
      await reloadUser();
      setNotice("Profile photo updated.");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to upload avatar.");
    } finally {
      setAvatarBusy(false);
      event.target.value = "";
    }
  }

  async function removeAvatar() {
    setNotice("");
    setAvatarBusy(true);
    try {
      await request("/me/avatar/", { method: "DELETE" });
      await reloadUser();
      setNotice("Profile photo removed.");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to remove avatar.");
    } finally {
      setAvatarBusy(false);
    }
  }

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setPwBusy(true);
    try {
      await request("/auth/password/change/", {
        method: "POST",
        body: pwForm,
      });
      setPwForm({ current_password: "", new_password: "" });
      setNotice("Password updated.");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to change password.");
    } finally {
      setPwBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">My Profile & Settings</h1>
        <p className="mt-1 text-slate-600">Manage your personal information, avatar, preferences, and account security.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <div className="rounded-none border border-slate-200 bg-white p-6 text-center">
            <div className="relative mx-auto h-24 w-24">
              {avatarSrc ? (
                <img src={avatarSrc} alt={user?.name ?? "Avatar"} className="h-24 w-24 object-cover" />
              ) : (
                <span className="inline-flex h-24 w-24 items-center justify-center rounded-none bg-emerald-600 text-2xl font-bold text-white">
                  {user?.name.split(" ").map((part) => part[0]).slice(0, 2).join("") ?? "—"}
                </span>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={uploadAvatar}
              />
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => fileRef.current?.click()}
                title="Upload profile photo"
                className="absolute bottom-0 right-0 inline-flex h-8 w-8 items-center justify-center rounded-none border border-white bg-slate-900 text-white shadow hover:bg-emerald-700 disabled:opacity-50"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>
            <h2 className="mt-4 font-heading text-lg font-bold text-slate-900">{user?.name ?? "Your profile"}</h2>
            <p className="text-sm text-slate-500 capitalize">{user?.role ?? "Student"} account</p>
            {avatarSrc && (
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => void removeAvatar()}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:underline disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove photo
              </button>
            )}
          </div>
          <div className="rounded-none border border-slate-200 bg-white p-4 text-sm">
            <a href="#personal-info" className="flex w-full items-center gap-3 rounded-none px-3 py-2.5 text-left font-medium text-slate-700 hover:bg-slate-50"><User className="h-4 w-4 text-emerald-600" />Personal Information</a>
            <a href="#security" className="flex w-full items-center gap-3 rounded-none px-3 py-2.5 text-left font-medium text-slate-700 hover:bg-slate-50"><Shield className="h-4 w-4 text-emerald-600" />Security & Password</a>
            <a href="#personal-info" className="flex w-full items-center gap-3 rounded-none px-3 py-2.5 text-left font-medium text-slate-700 hover:bg-slate-50"><Bell className="h-4 w-4 text-emerald-600" />Language & Timezone</a>
          </div>
        </aside>
        <div className="space-y-6">
          <section id="personal-info" className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">Personal Information</h2>
            <div className="mt-3"><RequestNotice loading={loading} error={error} /></div>
            <form key={`${user?.email ?? "profile"}-${data?.name ?? ""}`} className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={saveProfile}>
              {[
                { label: "Full Name", icon: User, name: "name", value: data?.name ?? user?.name ?? "", type: "text", editable: true },
                { label: "Email Address", icon: Mail, name: "email", value: user?.email ?? "", type: "email", editable: false },
                { label: "Mobile Number", icon: Phone, name: "mobile", value: user?.mobile ?? "", type: "tel", editable: false },
                { label: "Country Code", icon: MapPin, name: "country", value: data?.country ?? "", type: "text", editable: true },
                { label: "State", icon: MapPin, name: "state", value: data?.state ?? "", type: "text", editable: true },
                { label: "Language", icon: Globe, name: "language", value: data?.language ?? "en", type: "text", editable: true },
                { label: "Timezone", icon: Globe, name: "timezone", value: data?.timezone ?? "", type: "text", editable: true },
              ].map((f) => { const Icon = f.icon; return (
                <div key={f.label}>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">{f.label}</label>
                  <div className="relative">
                    <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input name={f.name} type={f.type} defaultValue={f.value} readOnly={!f.editable} className="h-11 w-full rounded-none border border-slate-200 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 read-only:bg-slate-50" />
                  </div>
                </div>
              );})}
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Bio</label>
                <textarea name="bio" rows={4} defaultValue={data?.bio ?? ""} className="w-full rounded-none border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500" />
              </div>
              <div className="flex gap-3 sm:col-span-2">
                <button type="submit" disabled={busy || loading} className="rounded-none bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">{busy ? "Saving..." : "Save Changes"}</button>
                {notice && <p role="status" className="self-center text-sm text-slate-600">{notice}</p>}
              </div>
            </form>
          </section>

          <section id="security" className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">Change Password</h2>
            <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={changePassword}>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Current Password</label>
                <input
                  type="password"
                  required
                  value={pwForm.current_password}
                  onChange={(e) => setPwForm((prev) => ({ ...prev, current_password: e.target.value }))}
                  className="h-11 w-full rounded-none border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">New Password (min 10 chars)</label>
                <input
                  type="password"
                  required
                  minLength={10}
                  value={pwForm.new_password}
                  onChange={(e) => setPwForm((prev) => ({ ...prev, new_password: e.target.value }))}
                  className="h-11 w-full rounded-none border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>
              <div className="sm:col-span-2">
                <button type="submit" disabled={pwBusy} className="rounded-none bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
                  {pwBusy ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
