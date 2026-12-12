"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Images,
  LayoutTemplate,
  Mail,
  Menu,
  MessageSquareText,
  Newspaper,
  PanelsTopLeft,
  Quote,
  Users,
} from "lucide-react";

const screens = [
  { title: "Homepage banners", description: "Manage hero, strip, and sidebar promotions.", href: "/admin/cms/banners", icon: Images },
  { title: "Featured sections", description: "Curate homepage courses, collections, and categories.", href: "/admin/cms/featured-sections", icon: PanelsTopLeft },
  { title: "Testimonials", description: "Review and publish learner stories.", href: "/admin/cms/testimonials", icon: Quote },
  { title: "Partners", description: "Manage partner logos and links.", href: "/admin/cms/partners", icon: Users },
  { title: "Static pages", description: "Edit legal and informational pages with SEO metadata.", href: "/admin/cms/pages", icon: LayoutTemplate },
  { title: "FAQs", description: "Organize public questions and answers.", href: "/admin/cms/faqs", icon: MessageSquareText },
  { title: "Navigation menus", description: "Update header and footer links.", href: "/admin/cms/menus", icon: Menu },
  { title: "Contact inbox", description: "Search and triage contact submissions.", href: "/admin/cms/inbox", icon: Mail },
  { title: "Newsletter subscribers", description: "Review subscriber states and export confirmed addresses.", href: "/admin/cms/subscribers", icon: BookOpen },
  { title: "Blog", description: "Create and publish articles and categories.", href: "/admin/cms/blog", icon: Newspaper },
];

export default function CmsHomePage() {
  return (
    <div className="space-y-7">
      <header className="rounded-2xl bg-gradient-to-r from-emerald-800 to-emerald-700 px-6 py-7 text-white sm:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-100">Green Education · Admin</p>
        <h1 className="mt-2 font-heading text-3xl font-bold">Content studio</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-50">
          Manage each public-facing content feature in its own workspace. Changes use the existing CMS API and publish through the site content service.
        </p>
      </header>

      <section aria-label="CMS feature screens" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {screens.map(({ title, description, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group rounded-xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
          >
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
              <Icon className="h-5 w-5" />
            </span>
            <div className="mt-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-lg font-semibold text-slate-900">{title}</h2>
                <p className="mt-1 text-sm leading-5 text-slate-600">{description}</p>
              </div>
              <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-emerald-700 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </Link>
        ))}
      </section>
    </div>
  );
}
