import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";
import { PublicContentPage } from "@/components/layout/PublicContentPage";

export default function HelpCenterPage() {
  return (
    <PublicContentPage
      eyebrow="Support"
      title="Help Center"
      description="Find answers and contact the Green Education team for help with the site."
    >
      <div className="grid gap-5 md:grid-cols-2">
        <Link href="/faqs" className="group border border-slate-200 bg-white p-6 shadow-sm hover:border-emerald-300">
          <h2 className="font-heading text-lg font-semibold text-slate-900">Browse FAQs</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Find quick answers about courses, accounts, and support.</p>
          <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
            View FAQs <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </span>
        </Link>
        <div className="border border-slate-200 bg-white p-6 shadow-sm">
          <Mail className="h-6 w-6 text-emerald-700" />
          <h2 className="mt-4 font-heading text-lg font-semibold text-slate-900">Contact support</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Send our team a message with details about the page or course you need help with.</p>
          <Link href="/contact" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
            Contact support <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </PublicContentPage>
  );
}
