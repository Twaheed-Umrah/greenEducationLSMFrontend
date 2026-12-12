"use client";

import { useRef, useState } from "react";
import { User, Mail, Phone, Globe, Award, Camera, FileText, Upload, Trash2 } from "lucide-react";
import { request, resolveMediaUrl } from "@/lib/api";
import { useAuth } from "@/lib/AuthProvider";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type TeacherProfileData = {
  slug: string;
  headline: string;
  bio: string;
  expertise: string[];
  experience_years: number;
  website: string;
  approval_status: string;
  commission_percent: string | null;
  bank_account_name: string;
  bank_ifsc: string;
  upi_id: string;
  bank: { account_last4: string | null; ifsc_set: boolean; pan_set: boolean; gstin_set: boolean; upi_set: boolean };
};

type TeacherDoc = {
  id: number;
  kind: string;
  original_name: string;
  status: string;
  created_at: string;
  url: string;
};

export default function TeacherProfilePage() {
  const { user, reloadUser } = useAuth();
  const tpRes = useApiResource<TeacherProfileData>("/teacher/profile/");
  const docsRes = useApiResource<TeacherDoc[]>("/teacher/documents/");
  const tp = tpRes.data;
  const docs = docsRes.data ?? [];

  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const avatarRef = useRef<HTMLInputElement>(null);

  const avatarSrc = resolveMediaUrl(user?.avatar);

  async function savePublicProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice("");
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    const expertiseRaw = String(fd.get("expertise") ?? "");
    try {
      await request("/me/profile/", { method: "PATCH", body: { name: String(fd.get("name") ?? "") } });
      await request("/teacher/profile/", {
        method: "PATCH",
        body: {
          headline: String(fd.get("headline") ?? ""),
          bio: String(fd.get("bio") ?? ""),
          website: String(fd.get("website") ?? ""),
          experience_years: Number(fd.get("experience_years") ?? 0),
          expertise: expertiseRaw.split(",").map((s) => s.trim()).filter(Boolean),
        },
      });
      setNotice("Instructor profile saved.");
      await Promise.all([tpRes.reload(), reloadUser()]);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save profile.");
    } finally {
      setBusy(false);
    }
  }

  async function savePayoutDetails(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice("");
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    const payload: Record<string, string> = {};
    for (const k of ["bank_account_name", "bank_account_number", "bank_ifsc", "pan", "gstin", "upi_id"]) {
      const val = String(fd.get(k) ?? "").trim();
      if (val) payload[k] = val;
    }
    try {
      await request("/teacher/profile/", { method: "PATCH", body: payload });
      setNotice("Payout & tax details updated.");
      await tpRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to update payout details.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadAvatar(file?: File) {
    if (!file) return;
    setNotice("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      await request("/me/avatar/", { method: "POST", body: fd });
      await reloadUser();
      setNotice("Avatar updated.");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to upload avatar.");
    }
  }

  async function removeAvatar() {
    await request("/me/avatar/", { method: "DELETE" });
    await reloadUser();
  }

  async function uploadDoc(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (!fd.get("file")) return;
    setNotice("");
    setBusy(true);
    try {
      await request("/teacher/documents/", { method: "POST", body: fd });
      e.currentTarget.reset();
      setNotice("Verification document uploaded.");
      await docsRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to upload document.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">Instructor Profile</h1>
        <p className="mt-1 text-slate-600">Manage your public profile, verification documents, and payout details.</p>
      </div>

      {notice && <p role="status" className="border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-800">{notice}</p>}
      <RequestNotice loading={tpRes.loading} error={tpRes.error} />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <div className="rounded-none border border-slate-200 bg-white p-6 text-center">
            <div className="relative mx-auto h-24 w-24">
              {avatarSrc ? (
                <img src={avatarSrc} alt={user?.name ?? "Instructor"} className="h-24 w-24 rounded-none object-cover" />
              ) : (
                <span className="inline-flex h-24 w-24 items-center justify-center bg-blue-600 text-2xl font-bold text-white">
                  {user?.name?.slice(0, 2).toUpperCase() ?? "IN"}
                </span>
              )}
              <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={(e) => void uploadAvatar(e.target.files?.[0])} />
              <button type="button" onClick={() => avatarRef.current?.click()} className="absolute bottom-0 right-0 inline-flex h-8 w-8 items-center justify-center rounded-none border border-white bg-slate-900 text-white">
                <Camera className="h-4 w-4" />
              </button>
            </div>
            <h2 className="mt-4 font-heading text-lg font-bold text-slate-900">{user?.name ?? "Instructor"}</h2>
            <p className="text-sm text-blue-700">{tp?.headline || "Instructor"}</p>
            <div className="mt-3 inline-flex rounded-none bg-emerald-50 px-3 py-1 text-xs font-semibold capitalize text-emerald-700">
              {tp?.approval_status ?? user?.teacher_status ?? "Pending"}
            </div>
            {avatarSrc && (
              <button type="button" onClick={() => void removeAvatar()} className="mt-3 block w-full text-xs text-rose-600 hover:underline">
                <Trash2 className="mr-1 inline h-3 w-3" /> Remove avatar
              </button>
            )}
          </div>
        </aside>

        <div className="space-y-6">
          <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">Public Profile</h2>
            <form key={tp?.slug ?? "tp"} onSubmit={savePublicProfile} className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Full Name</label>
                <div className="relative"><User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input name="name" defaultValue={user?.name ?? ""} className="h-11 w-full border border-slate-200 pl-10 pr-4 text-sm" /></div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
                <div className="relative"><Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input readOnly defaultValue={user?.email ?? ""} className="h-11 w-full border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm" /></div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Phone</label>
                <div className="relative"><Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input readOnly defaultValue={user?.mobile ?? ""} className="h-11 w-full border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm" /></div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Website</label>
                <div className="relative"><Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input name="website" defaultValue={tp?.website ?? ""} placeholder="https://..." className="h-11 w-full border border-slate-200 pl-10 pr-4 text-sm" /></div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Headline</label>
                <input name="headline" defaultValue={tp?.headline ?? ""} className="h-11 w-full border border-slate-200 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Experience (years)</label>
                <input name="experience_years" type="number" min="0" defaultValue={tp?.experience_years ?? 0} className="h-11 w-full border border-slate-200 px-3 text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Expertise (comma separated)</label>
                <div className="relative"><Award className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input name="expertise" defaultValue={(tp?.expertise ?? []).join(", ")} className="h-11 w-full border border-slate-200 pl-10 pr-4 text-sm" /></div>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Bio</label>
                <textarea name="bio" rows={4} defaultValue={tp?.bio ?? ""} className="w-full border border-slate-200 p-3 text-sm" />
              </div>
              <div className="sm:col-span-2">
                <button type="submit" disabled={busy} className="bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">Save Profile</button>
              </div>
            </form>
          </section>

          <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">Payout & Tax Details</h2>
            <p className="mt-1 text-sm text-slate-600">
              Bank details are encrypted at rest. Current: {tp?.bank?.account_last4 ? `•••• ${tp.bank.account_last4}` : "Not set"} · Platform fee: {tp?.commission_percent ?? "Default"}%
            </p>
            <form onSubmit={savePayoutDetails} className="mt-4 grid gap-4 sm:grid-cols-2">
              <input name="bank_account_name" defaultValue={tp?.bank_account_name ?? ""} placeholder="Account Holder Name" className="h-10 border border-slate-200 px-3 text-sm" />
              <input name="bank_account_number" placeholder="Bank Account Number (9-18 digits)" className="h-10 border border-slate-200 px-3 text-sm" />
              <input name="bank_ifsc" defaultValue={tp?.bank_ifsc ?? ""} placeholder="IFSC Code" className="h-10 border border-slate-200 px-3 text-sm" />
              <input name="upi_id" defaultValue={tp?.upi_id ?? ""} placeholder="UPI ID (optional)" className="h-10 border border-slate-200 px-3 text-sm" />
              <input name="pan" placeholder="PAN" className="h-10 border border-slate-200 px-3 text-sm" />
              <input name="gstin" placeholder="GSTIN (optional)" className="h-10 border border-slate-200 px-3 text-sm" />
              <div className="sm:col-span-2">
                <button type="submit" disabled={busy} className="bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50">Update Payout Info</button>
              </div>
            </form>
          </section>

          <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">Verification Documents</h2>
            <form onSubmit={uploadDoc} className="mt-4 flex flex-wrap gap-2">
              <select name="kind" className="h-10 border border-slate-200 px-3 text-sm">
                <option value="id_proof">ID Proof</option>
                <option value="qualification">Qualification / Certificate</option>
                <option value="pan">PAN Card</option>
                <option value="other">Other</option>
              </select>
              <input name="file" type="file" required accept=".pdf,.jpg,.jpeg,.png,.webp" className="h-10 flex-1 border border-slate-200 px-3 py-1.5 text-sm" />
              <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700">
                <Upload className="h-4 w-4" /> Upload
              </button>
            </form>
            <ul className="mt-4 divide-y divide-slate-100">
              {docs.map((d) => (
                <li key={d.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="flex items-center gap-2 text-slate-700">
                    <FileText className="h-4 w-4 text-blue-600" />
                    {d.original_name} <span className="text-xs uppercase text-slate-400">({d.kind} · {d.status})</span>
                  </span>
                  <a href={d.url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-700 hover:underline">View</a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
