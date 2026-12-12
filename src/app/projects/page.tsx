import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicContentPage } from "@/components/layout/PublicContentPage";

export default function ProjectsPage() {
  return (
    <PublicContentPage
      eyebrow="Learner work"
      title="Student Projects"
      description="Explore practical work created by learners as the project gallery is populated."
    >
      <div className="border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="text-sm text-slate-600">There are no published projects to display.</p>
        <Link href="/courses" className="mt-5 inline-flex items-center gap-2 rounded-md bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800">
          Explore courses <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </PublicContentPage>
  );
}
