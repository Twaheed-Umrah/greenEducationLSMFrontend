"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BackendImage } from "@/components/BackendImage";
import { PublicContentPage } from "@/components/layout/PublicContentPage";
import { useApiResource } from "@/lib/useApiResource";

type FeaturedCourse = {
  id: number;
  slug: string;
  title: string;
  thumbnail: string | null;
  category: { name: string } | null;
};

const studentProjects = [
  { title: "Residential Floor Plan", category: "AutoCAD", summary: "Detailed 2D residential architectural layout with dimensions, layers, and annotations." },
  { title: "Living Room Interior", category: "SketchUp", summary: "Full 3D interior model featuring custom furniture, lighting, and material textures." },
  { title: "Exterior Visualization", category: "3D Rendering", summary: "Photorealistic daylight exterior render with landscaping and architectural shadows." },
  { title: "Product Photography", category: "Photography", summary: "Studio-lit commercial product composition with color grading and depth control." },
  { title: "AI Content Creation", category: "ChatGPT & AI", summary: "Automated design brief, concept workflow, and client presentation using AI tools." },
];

export default function ProjectsPage() {
  const { data } = useApiResource<FeaturedCourse[]>("/courses/collections/featured/?limit=5", false);
  const courses = data ?? [];

  return (
    <PublicContentPage
      eyebrow="Learner work"
      title="Student Projects"
      description="Explore practical, portfolio-ready projects built by Green Education learners across AutoCAD, SketchUp, 3D Rendering, Photography, and ChatGPT & AI."
    >
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {studentProjects.map((project, index) => {
          const course = courses[index];
          return (
            <div key={project.title} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <BackendImage src={course?.thumbnail ?? null} alt={project.title} className="h-44 w-full object-cover" />
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">{project.category}</p>
                <h2 className="mt-1 font-heading text-lg font-bold text-slate-900">{project.title}</h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{project.summary}</p>
                <Link
                  href={course ? `/courses/${course.slug}` : "/courses"}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Explore related course <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </PublicContentPage>
  );
}
