"use client";

import Link from "next/link";
import { useState } from "react";
import { Mail } from "lucide-react";
import { PublicContentPage } from "@/components/layout/PublicContentPage";
import { request } from "@/lib/api";

export default function ContactPage() {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setBusy(true);
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      const result = await request<{ detail: string }>("/cms/contact/", {
        method: "POST",
        authenticated: false,
        body: {
          name: String(values.get("name") ?? ""),
          email: String(values.get("email") ?? ""),
          subject: String(values.get("subject") ?? ""),
          message: String(values.get("message") ?? ""),
          website: String(values.get("website") ?? ""),
        },
      });
      setNotice(result.detail);
      form.reset();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to send your message.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PublicContentPage
      eyebrow="Get in touch"
      title="Contact Green Education"
      description="Have a question about courses or need help finding the right information? Send our team an email."
    >
      <div className="mx-auto max-w-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-flex h-12 w-12 items-center justify-center bg-emerald-50 text-emerald-700">
          <Mail className="h-5 w-5" />
        </span>
        <h2 className="mt-4 font-heading text-xl font-semibold text-slate-900">Email support</h2>
        <p className="mt-2 leading-7 text-slate-600">
          Include the course name and a short description of your question so we can direct it to the right team.
        </p>
        <a href="mailto:hello@greeneducation.com" className="mt-5 inline-flex font-semibold text-emerald-700 hover:text-emerald-800">
          hello@greeneducation.com
        </a>
        <form className="mt-8 space-y-4 border-t border-slate-100 pt-6" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">Your name
              <input name="name" required maxLength={100} className="mt-1.5 h-10 w-full border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" />
            </label>
            <label className="text-sm font-medium text-slate-700">Email
              <input name="email" type="email" required maxLength={254} className="mt-1.5 h-10 w-full border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" />
            </label>
          </div>
          <label className="block text-sm font-medium text-slate-700">Subject
            <input name="subject" maxLength={200} className="mt-1.5 h-10 w-full border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Message
            <textarea name="message" required minLength={10} maxLength={3000} rows={5} className="mt-1.5 w-full border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500" />
          </label>
          <div className="absolute -left-[10000px]" aria-hidden="true">
            <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
          </div>
          <button type="submit" disabled={busy} className="bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
            {busy ? "Sending..." : "Send message"}
          </button>
          {notice && <p role="status" className="text-sm text-slate-700">{notice}</p>}
        </form>
        <p className="mt-6 border-t border-slate-100 pt-5 text-sm text-slate-500">
          Looking for quick answers? Visit the <Link href="/faqs" className="font-medium text-emerald-700 hover:text-emerald-800">FAQs</Link> or the <Link href="/help-center" className="font-medium text-emerald-700 hover:text-emerald-800">Help Center</Link>.
        </p>
      </div>
    </PublicContentPage>
  );
}
