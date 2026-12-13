"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { request } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type MenuItem = { label: string; url: string; children?: MenuItem[] };
type Menus = {
  footer?: {
    items: MenuItem[];
    footer_text: string;
    social_links: Record<string, string>;
  };
};

function FooterLink({ item }: { item: MenuItem }) {
  if (!item.url) return <span className="text-sm text-slate-600">{item.label}</span>;
  if (/^https:\/\//i.test(item.url)) {
    return <a href={item.url} className="text-sm text-slate-600 hover:text-emerald-700">{item.label}</a>;
  }
  return <Link href={item.url || "/"} className="text-sm text-slate-600 hover:text-emerald-700">{item.label}</Link>;
}

export function Footer() {
  const { data: menus, loading, error } = useApiResource<Menus>("/cms/menus/", false);
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const footer = menus?.footer;
  const fallbackQuickLinks: MenuItem[] = [
    { label: "Home", url: "/" },
    { label: "Courses", url: "/courses" },
    { label: "Projects", url: "/projects" },
    { label: "About Us", url: "/about" },
    { label: "Contact", url: "/contact" },
  ];
  const fallbackGroups: MenuItem[] = [
    {
      label: "Support",
      url: "",
      children: [
        { label: "FAQs", url: "/faqs" },
        { label: "Help Center", url: "/help-center" },
        { label: "Terms & Conditions", url: "/terms-and-conditions" },
        { label: "Privacy Policy", url: "/privacy-policy" },
        { label: "Refund Policy", url: "/refund-policy" },
      ],
    },
  ];
  const quickLinks = (footer?.items?.length ? footer.items.filter((item) => !item.children?.length) : fallbackQuickLinks);
  const linkGroups = (footer?.items?.length ? footer.items.filter((item) => item.children?.length) : fallbackGroups);
  const footerText = footer?.footer_text || "Learn • Create • Grow — Practical, project-based courses for students and creators.";

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setSubmitting(true);
    try {
      const response = await request<{ detail: string }>("/cms/newsletter/subscribe/", {
        method: "POST",
        authenticated: false,
        body: { email },
      });
      setEmail("");
      setNotice(response.detail);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to submit your subscription.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="border-t border-slate-200 bg-white text-slate-700">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-600">{footerText}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {Object.entries(footer?.social_links ?? {}).map(([label, url]) => (
              <a key={label} href={url} aria-label={label} className="inline-flex h-9 min-w-9 items-center justify-center rounded-full border border-slate-200 px-2 text-xs font-semibold text-slate-600 hover:border-emerald-500 hover:text-emerald-700">
                {label.slice(0, 2)}
              </a>
            ))}
          </div>
        </div>
        <div>
          <h2 className="font-heading text-sm font-semibold text-slate-900">Quick Links</h2>
          <ul className="mt-4 space-y-2">
            {quickLinks.map((item) => (
              <li key={`${item.label}-${item.url}`}><FooterLink item={item} /></li>
            ))}
          </ul>
          {error && <div className="mt-2"><RequestNotice loading={false} error={error} /></div>}
          {loading && <span className="sr-only">Refreshing menu...</span>}
        </div>
        {linkGroups.map((group) => (
          <div key={`${group.label}-${group.url}`}>
            <h2 className="font-heading text-sm font-semibold text-slate-900">{group.label}</h2>
            <ul className="mt-4 space-y-2">
              {group.children?.map((item) => (
                <li key={`${item.label}-${item.url}`}><FooterLink item={item} /></li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <h2 className="font-heading text-sm font-semibold text-slate-900">Stay Connected</h2>
          <p className="mt-3 text-sm text-slate-600">Subscribe for platform updates.</p>
          <form className="mt-4 flex gap-2" onSubmit={(event) => void subscribe(event)}>
            <label htmlFor="newsletter-email" className="sr-only">Email address</label>
            <input
              id="newsletter-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Your email address"
              className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
            <button type="submit" disabled={submitting} aria-label="Subscribe" className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
              {submitting ? "..." : "→"}
            </button>
          </form>
          {notice && <p role="status" className="mt-2 text-xs text-slate-600">{notice}</p>}
        </div>
      </div>
      <div className="border-t border-slate-100">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Green Education.</p>
          <Link href="/login/teacher" className="text-slate-500 hover:text-emerald-700">Staff access</Link>
        </div>
      </div>
    </footer>
  );
}
