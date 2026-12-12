import { Save, Eye, Upload, Plus, GripVertical, Video, FileText } from "lucide-react";

export default function CreateCoursePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Create / Edit Course</h1>
          <p className="mt-1 text-slate-600">Build your course curriculum, upload content, and publish when ready.</p>
        </div>
        <div className="flex gap-2">
          <button className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Eye className="h-4 w-4" /> Preview</button>
          <button className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Save className="h-4 w-4" /> Save Draft</button>
          <button className="inline-flex items-center gap-2 rounded-none bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Submit for Review</button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">Course Information</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><label className="mb-1.5 block text-sm font-medium text-slate-700">Course Title</label><input placeholder="e.g. AutoCAD Masterclass" className="h-11 w-full rounded-none border border-slate-200 px-4 text-sm outline-none focus:border-blue-500" /></div>
              <div className="sm:col-span-2"><label className="mb-1.5 block text-sm font-medium text-slate-700">Subtitle</label><input placeholder="Short compelling description" className="h-11 w-full rounded-none border border-slate-200 px-4 text-sm outline-none focus:border-blue-500" /></div>
              <div><label className="mb-1.5 block text-sm font-medium text-slate-700">Category</label><select className="h-11 w-full rounded-none border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"><option>AutoCAD</option><option>SketchUp</option><option>3D Rendering</option><option>AI & Tech</option></select></div>
              <div><label className="mb-1.5 block text-sm font-medium text-slate-700">Level</label><select className="h-11 w-full rounded-none border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></div>
              <div><label className="mb-1.5 block text-sm font-medium text-slate-700">Language</label><select className="h-11 w-full rounded-none border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"><option>English</option><option>Arabic</option><option>French</option></select></div>
              <div><label className="mb-1.5 block text-sm font-medium text-slate-700">Price (INR ₹)</label><input type="number" placeholder="49" className="h-11 w-full rounded-none border border-slate-200 px-4 text-sm outline-none focus:border-blue-500" /></div>
              <div className="sm:col-span-2"><label className="mb-1.5 block text-sm font-medium text-slate-700">Description</label><textarea rows={4} placeholder="Describe what students will learn..." className="w-full rounded-none border border-slate-200 p-3 text-sm outline-none focus:border-blue-500" /></div>
            </div>
          </section>

          <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between"><h2 className="font-heading text-lg font-bold text-slate-900">Curriculum Builder</h2><button className="inline-flex items-center gap-1.5 rounded-none border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"><Plus className="h-4 w-4" /> Add Section</button></div>
            <div className="mt-4 space-y-3">
              {[
                { title: "Section 1: Introduction", lessons: ["Welcome & Overview", "Course Resources", "Workspace Setup"] },
                { title: "Section 2: Core Tools", lessons: ["Interface Tour", "Essential Commands"] },
              ].map((sec) => (
                <div key={sec.title} className="rounded-none border border-slate-200">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3"><div className="flex items-center gap-2 font-medium text-slate-800"><GripVertical className="h-4 w-4 text-slate-400" />{sec.title}</div><button className="text-sm font-medium text-blue-700 hover:underline">+ Add Lesson</button></div>
                  <ul className="divide-y divide-slate-100">
                    {sec.lessons.map((l, i) => (
                      <li key={l} className="flex items-center justify-between px-4 py-3 text-sm"><span className="flex items-center gap-2 text-slate-700">{i === 0 ? <Video className="h-4 w-4 text-blue-600" /> : <FileText className="h-4 w-4 text-slate-400" />}{l}</span><span className="text-xs text-slate-400">Drag to reorder</span></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="rounded-none border border-slate-200 bg-white p-5">
            <h3 className="font-heading text-sm font-semibold text-slate-900">Course Thumbnail</h3>
            <div className="mt-3 flex h-40 flex-col items-center justify-center rounded-none border-2 border-dashed border-slate-300 bg-slate-50 text-center text-sm text-slate-500">
              <Upload className="mb-2 h-5 w-5" />
              <p>Upload thumbnail</p><p className="text-xs">1280×720 recommended</p>
            </div>
          </div>
          <div className="rounded-none border border-slate-200 bg-white p-5">
            <h3 className="font-heading text-sm font-semibold text-slate-900">Promo Video</h3>
            <div className="mt-3 flex h-32 flex-col items-center justify-center rounded-none border-2 border-dashed border-slate-300 bg-slate-50 text-center text-sm text-slate-500"><Video className="mb-2 h-5 w-5" /><p>Upload promo video</p></div>
          </div>
          <div className="rounded-none border border-slate-200 bg-white p-5 text-sm">
            <h3 className="font-heading text-sm font-semibold text-slate-900">Publishing Checklist</h3>
            <ul className="mt-3 space-y-2 text-slate-600">
              {["Course title & description", "At least 1 section & lesson", "Thumbnail & promo video", "Pricing configured"].map((t, i) => (<li key={t} className="flex items-center gap-2"><span className={`h-4 w-4 rounded-none ${i < 2 ? "bg-blue-600" : "bg-slate-200"}`} />{t}</li>))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
