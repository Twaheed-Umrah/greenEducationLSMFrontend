import Link from "next/link";
import {
  ArrowRight,
  PlayCircle,
  MonitorSmartphone,
  Infinity as InfinityIcon,
  BadgeCheck,
  Laptop,
  FolderKanban,
  Users,
  Headphones,
  Star,
  Quote,
} from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { instructorImages, courseImages, featuredProjects } from "@/lib/data";
import { FeaturedCourses } from "@/components/FeaturedCourses";

const features = [
  { icon: Laptop, title: "Learn at Your Own Pace", desc: "Access recorded lessons anytime, anywhere." },
  { icon: FolderKanban, title: "Practical Projects", desc: "Work on real-world assignments and build your portfolio." },
  { icon: Users, title: "Beginner Friendly", desc: "Step-by-step guidance from experts, even if you're starting from zero." },
  { icon: Headphones, title: "Lifetime Access", desc: "Revisit your courses whenever you need." },
];

export default function HomePage() {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50/70 via-white to-white">
        <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-emerald-200/30 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-10 h-72 w-72 rounded-full bg-teal-200/30 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-none border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-700 shadow-sm">
              <span className="h-2 w-2 rounded-none bg-emerald-500" /> Skills for a brighter tomorrow
            </span>
            <h1 className="mt-5 font-heading text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Learn In-Demand Skills
              <span className="block text-emerald-700">Build Real Projects.</span>
              <span className="block">Grow Your Future.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
              At Green Education, we help you master industry-relevant software, creative tools, and AI skills through practical, project-based courses. Learn at your own pace and turn your skills into real opportunities.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/courses" className="inline-flex items-center gap-2 rounded-none bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700">
                Explore Courses <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#about" className="inline-flex items-center gap-2 rounded-none border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:border-slate-400 hover:bg-slate-50">
                <PlayCircle className="h-4 w-4 text-emerald-600" /> Watch Video
              </a>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-3 text-sm text-slate-600 sm:grid-cols-3">
              <div className="flex items-center gap-2"><MonitorSmartphone className="h-4 w-4 text-emerald-600" /> 100% Online Learning</div>
              <div className="flex items-center gap-2"><InfinityIcon className="h-4 w-4 text-emerald-600" /> Lifetime Access</div>
              <div className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-emerald-600" /> Certificate of Completion</div>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            <div className="relative rounded-none border border-slate-200 bg-white p-3 shadow-xl shadow-slate-200/60">
              <img src={courseImages.classroom} alt="Students learning online" className="h-72 w-full rounded-none object-cover sm:h-96" />
              <div className="absolute -left-4 top-8 hidden rotate-[-4deg] rounded-none border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-md sm:block">
                <span className="text-emerald-600">Design</span> · Create · Innovate
              </div>
              <div className="absolute -right-3 -top-3 grid grid-cols-2 gap-2 rounded-none border border-slate-200 bg-white p-2 shadow-lg">
                {[courseImages.autocad, courseImages.sketchup, courseImages.rendering, courseImages.ai].map((src, i) => (
                  <img key={i} src={src} alt="Course" className="h-14 w-20 rounded-none object-cover" />
                ))}
              </div>
              <div className="absolute -bottom-4 left-6 rounded-none border border-slate-200 bg-white px-4 py-3 shadow-lg">
                <p className="text-xs text-slate-500">Trusted by learners worldwide</p>
                <p className="font-heading text-lg font-bold text-slate-900">25k+ Students</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Courses */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Our Courses</p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-slate-900 sm:text-4xl">Explore Our Courses</h2>
            <p className="mt-2 max-w-2xl text-slate-600">From design to AI, we offer practical courses to help you build real-world skills.</p>
          </div>
          <Link href="/courses" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800">View All Courses <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <FeaturedCourses />
      </section>

      {/* Why Learn With Us */}
      <section id="about" className="bg-emerald-950 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-emerald-300">Why Green Education</p>
            <h2 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">Why Learn With Us?</h2>
            <p className="mt-3 text-emerald-100/80">We make learning simple, flexible, and practical so you can build skills that actually matter.</p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-none border border-white/10 bg-white/5 p-6 backdrop-blur">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-none bg-emerald-500/20 text-emerald-300"><Icon className="h-5 w-5" /></span>
                  <h3 className="mt-4 font-heading text-lg font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-emerald-100/80">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Projects */}
      <section id="projects" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Student Projects</p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-slate-900 sm:text-4xl">Featured Student Projects</h2>
            <p className="mt-2 max-w-2xl text-slate-600">See what our learners have created. Get inspired and build your own portfolio.</p>
          </div>
          <Link href="/projects" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">View All Projects →</Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {featuredProjects.map((p) => (
            <div key={p.title} className="group overflow-hidden rounded-none border border-slate-200 bg-white shadow-sm">
              <img src={p.image} alt={p.title} className="h-40 w-full object-cover transition duration-300 group-hover:scale-105" />
              <div className="p-4">
                <p className="text-xs font-semibold text-emerald-700">{p.category}</p>
                <h3 className="mt-1 font-heading text-sm font-semibold text-slate-900">{p.title}</h3>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Instructors + Testimonial */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Meet Your Instructors</p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-slate-900">Learn from Industry Professionals</h2>
            <p className="mt-3 text-slate-600">Our instructors bring real-world experience and a passion for teaching so you gain skills that actually matter.</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                { name: "Saad Shamzz", role: "AutoCAD & SketchUp", img: instructorImages[0] },
                { name: "Ayesha Khan", role: "Interior Design", img: instructorImages[1] },
                { name: "Daniel Brooks", role: "3D Visualization", img: instructorImages[2] },
              ].map((ins) => (
                <div key={ins.name} className="rounded-none border border-slate-200 bg-white p-4 text-center shadow-sm">
                  <img src={ins.img} alt={ins.name} className="mx-auto h-20 w-20 rounded-none object-cover" />
                  <h3 className="mt-3 font-heading text-sm font-semibold text-slate-900">{ins.name}</h3>
                  <p className="text-xs text-slate-500">{ins.role}</p>
                </div>
              ))}
            </div>
            <Link href="/courses" className="mt-6 inline-flex items-center gap-2 rounded-none border border-emerald-200 bg-emerald-50 px-5 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100">
              Meet Our Instructors <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">What Our Students Say</p>
            <div className="relative mt-4 rounded-none border border-slate-200 bg-white p-8 shadow-sm">
              <Quote className="absolute right-6 top-6 h-8 w-8 text-emerald-100" />
              <div className="flex gap-1 text-amber-400">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}</div>
              <p className="mt-4 text-lg leading-8 text-slate-700">
                “The course helped me understand 3D modeling and complete my first interior project. The practical approach and clear guidance made all the difference.”
              </p>
              <div className="mt-6 flex items-center gap-3">
                <img src={instructorImages[1]} alt="Student" className="h-11 w-11 rounded-none object-cover" />
                <div>
                  <p className="font-heading text-sm font-semibold text-slate-900">Ayesha Khan</p>
                  <p className="text-xs text-slate-500">Interior Design Student, UAE</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-none bg-gradient-to-r from-emerald-700 to-teal-600 px-6 py-12 text-center text-white sm:px-12">
          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -left-10 bottom-0 h-48 w-48 rounded-full bg-emerald-900/20 blur-2xl" />
          <h2 className="font-heading text-3xl font-bold sm:text-4xl">Explore Our Courses and Start Building Your Future</h2>
          <p className="mx-auto mt-3 max-w-2xl text-emerald-50/90">Join thousands of learners and gain in-demand skills for a better tomorrow.</p>
          <Link href="/courses" className="mt-6 inline-flex items-center gap-2 rounded-none bg-white px-6 py-3 text-sm font-semibold text-emerald-700 shadow hover:bg-emerald-50">
            Explore All Courses <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}

