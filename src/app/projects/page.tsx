import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicContentPage } from "@/components/layout/PublicContentPage";
import { featuredProjects } from "@/lib/data";

export default function ProjectsPage() {
  return (
    <PublicContentPage
      eyebrow="Learner work"
      title="Featured Projects"
      description="Explore examples of the practical work learners can create while building new skills."
    >
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {featuredProjects.map((project) => (
          <article key={project.title} className="overflow-hidden border border-slate-200 bg-white shadow-sm">
            <img src={project.image} alt={project.title} className="h-52 w-full object-cover" />
            <div className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">{project.category}</p>
              <h2 className="mt-2 font-heading text-lg font-semibold text-slate-900">{project.title}</h2>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link href="/courses" className="inline-flex items-center gap-2 bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700">
          Explore courses <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </PublicContentPage>
  );
}
