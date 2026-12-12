"use client";

import { useState } from "react";
import { User, Mail, Phone, MapPin, Globe, Camera, Shield, Bell } from "lucide-react";
import { request } from "@/lib/api";
import { useAuth } from "@/lib/AuthProvider";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type ProfileData = {
  name: string;
  bio: string;
  country: string;
  state: string;
  timezone: string;
};

export default function ProfilePage() {
  const { data, loading, error, reload } = useApiResource<ProfileData>("/me/profile/");
  const { user } = useAuth();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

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
          timezone: String(form.get("timezone") ?? ""),
        },
      });
      setNotice("Profile changes saved.");
      await reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save profile changes.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">My Profile & Settings</h1>
        <p className="mt-1 text-slate-600">Manage your personal information, preferences, and account security.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <div className="rounded-none border border-slate-200 bg-white p-6 text-center">
            <div className="relative mx-auto h-24 w-24">
              {user?.avatar ? <img src={user.avatar} alt={user.name} className="h-24 w-24 object-cover" /> : <span className="inline-flex h-24 w-24 items-center justify-center rounded-none bg-emerald-600 text-2xl font-bold text-white">{user?.name.split(" ").map((part) => part[0]).slice(0, 2).join("") ?? "—"}</span>}
              <button className="absolute bottom-0 right-0 inline-flex h-8 w-8 items-center justify-center rounded-none border border-white bg-slate-900 text-white shadow"><Camera className="h-4 w-4" /></button>
            </div>
            <h2 className="mt-4 font-heading text-lg font-bold text-slate-900">{user?.name ?? "Your profile"}</h2>
            <p className="text-sm text-slate-500">Student account</p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-none bg-slate-50 p-2"><p className="font-heading text-base font-bold text-slate-900">—</p><p className="text-slate-500">Courses</p></div>
              <div className="rounded-none bg-slate-50 p-2"><p className="font-heading text-base font-bold text-slate-900">—</p><p className="text-slate-500">Certs</p></div>
              <div className="rounded-none bg-slate-50 p-2"><p className="font-heading text-base font-bold text-slate-900">—</p><p className="text-slate-500">Learned</p></div>
            </div>
          </div>
          <div className="rounded-none border border-slate-200 bg-white p-4 text-sm">
            {[
              { icon: Shield, label: "Security & Password" },
              { icon: Bell, label: "Notification Preferences" },
              { icon: Globe, label: "Language & Timezone" },
            ].map((i) => { const Icon = i.icon; return (
              <button key={i.label} className="flex w-full items-center gap-3 rounded-none px-3 py-2.5 text-left font-medium text-slate-700 hover:bg-slate-50"><Icon className="h-4 w-4 text-emerald-600" />{i.label}</button>
            );})}
          </div>
        </aside>
        <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-heading text-lg font-bold text-slate-900">Personal Information</h2>
          <div className="mt-3"><RequestNotice loading={loading} error={error} /></div>
          <form key={user?.email ?? "profile"} className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={saveProfile}>
            {[
              { label: "Full Name", icon: User, name: "name", value: data?.name ?? "", type: "text", editable: true },
              { label: "Email Address", icon: Mail, name: "email", value: user?.email ?? "", type: "email", editable: false },
              { label: "Mobile Number", icon: Phone, name: "mobile", value: user?.mobile ?? "", type: "tel", editable: false },
              { label: "Country Code", icon: MapPin, name: "country", value: data?.country ?? "", type: "text", editable: true },
              { label: "State", icon: MapPin, name: "state", value: data?.state ?? "", type: "text", editable: true },
              { label: "Timezone", icon: Globe, name: "timezone", value: data?.timezone ?? "", type: "text", editable: true },
            ].map((f) => { const Icon = f.icon; return (
              <div key={f.label} className={f.label === "Full Name" || f.label === "Email Address" ? "sm:col-span-1" : ""}>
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
      </div>
    </div>
  );
}
