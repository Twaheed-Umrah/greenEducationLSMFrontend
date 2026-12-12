import { BookOpenCheck, Lightbulb, Users } from "lucide-react";
import { PublicContentPage } from "@/components/layout/PublicContentPage";

const principles = [
  {
    icon: BookOpenCheck,
    title: "Practical learning",
    description: "Build useful skills through guided lessons and hands-on projects.",
  },
  {
    icon: Users,
    title: "Supportive teaching",
    description: "Learn with clear instruction and support throughout your learning journey.",
  },
  {
    icon: Lightbulb,
    title: "Skills for the future",
    description: "Explore creative, technical, and digital skills that can open new opportunities.",
  },
];

export default function AboutPage() {
  return (
    <PublicContentPage
      eyebrow="About Green Education"
      title="Learn Today, Build Tomorrow"
      description="We help learners develop practical skills with accessible courses, guided projects, and a focus on steady growth."
    >
      <div className="grid gap-5 md:grid-cols-3">
        {principles.map(({ icon: Icon, title, description }) => (
          <article key={title} className="border border-slate-200 bg-white p-6 shadow-sm">
            <span className="inline-flex h-11 w-11 items-center justify-center bg-emerald-50 text-emerald-700">
              <Icon className="h-5 w-5" />
            </span>
            <h2 className="mt-4 font-heading text-lg font-semibold text-slate-900">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
          </article>
        ))}
      </div>
      <div className="mt-8 border border-emerald-100 bg-emerald-50 p-6 sm:p-8">
        <h2 className="font-heading text-xl font-bold text-slate-900">Our approach</h2>
        <p className="mt-3 leading-7 text-slate-700">
          Learning should connect ideas with real practice. Green Education brings courses, projects, and learner support together so students can explore a subject, apply what they learn, and continue building confidence.
        </p>
      </div>
    </PublicContentPage>
  );
}
