import Link from "next/link";
import { Globe, Mail } from "lucide-react";
import { Logo } from "@/components/Logo";

function SocialIcon({ label }: { label: string }) {
  return (
    <a
      href="#"
      aria-label={label}
      className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-slate-800 text-xs font-semibold text-slate-400 hover:border-emerald-500 hover:text-white"
    >
      {label.slice(0, 2)}
    </a>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-5 lg:px-8">
        <div className="lg:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">
            Green Education helps learners master in-demand skills with practical courses, expert instructors, and industry-ready projects.
          </p>
          <div className="mt-5 flex gap-3">
            {['Fb', 'Ig', 'Yt', 'In'].map((label) => (
              <SocialIcon key={label} label={label} />
            ))}
            <a href="#" aria-label="Website" className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-slate-800 text-slate-400 hover:border-emerald-500 hover:text-white"><Globe className="h-4 w-4" /></a>
            <a href="mailto:hello@greeneducation.com" aria-label="Email" className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-slate-800 text-slate-400 hover:border-emerald-500 hover:text-white"><Mail className="h-4 w-4" /></a>
          </div>
        </div>
        <div>
          <h4 className="font-heading text-sm font-semibold text-white">Quick Links</h4>
          <ul className="mt-4 space-y-2 text-sm">
            {[
              ["Home", "/"],
              ["Courses", "/courses"],
              ["Projects", "/projects"],
              ["About Us", "/about"],
              ["Contact", "/contact"],
            ].map(([label, href]) => (
              <li key={label}><Link href={href} className="hover:text-white">{label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-heading text-sm font-semibold text-white">Support</h4>
          <ul className="mt-4 space-y-2 text-sm">
            {[
              ["FAQs", "/faqs"],
              ["Terms & Conditions", "/terms-and-conditions"],
              ["Privacy Policy", "/privacy-policy"],
              ["Refund Policy", "/refund-policy"],
              ["Help Center", "/help-center"],
            ].map(([label, href]) => (
              <li key={label}><Link href={href} className="hover:text-white">{label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-heading text-sm font-semibold text-white">Stay Connected</h4>
          <p className="mt-4 text-sm text-slate-400">Get course updates, tips, and offers in your inbox.</p>
          <form className="mt-4 flex gap-2" action="#">
            <input type="email" placeholder="Enter your email" className="w-full rounded-none border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none" />
            <button type="submit" className="rounded-none bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700">→</button>
          </form>
        </div>
      </div>
      <div className="border-t border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Green Education. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <p>Better Skills. A Greener Future.</p>
            <Link href="/login/teacher" className="text-slate-500 hover:text-slate-300">Staff access</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
