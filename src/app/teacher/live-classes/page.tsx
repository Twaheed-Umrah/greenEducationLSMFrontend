import { Plus, Video, Calendar, Clock3, Users } from "lucide-react";

const sessions = [
  { title: "AutoCAD – Live Practice Session", date: "28 Oct 2026", time: "10:00 AM - 11:30 AM", enrolled: 48, status: "Scheduled" },
  { title: "SketchUp Materials & Lighting Workshop", date: "30 Oct 2026", time: "02:00 PM - 03:15 PM", enrolled: 36, status: "Scheduled" },
  { title: "3D Rendering Q&A", date: "20 Oct 2026", time: "04:00 PM - 05:00 PM", enrolled: 52, status: "Completed" },
];

export default function TeacherLiveClassesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-heading text-2xl font-bold text-slate-900">Live Classes</h1><p className="mt-1 text-slate-600">Schedule sessions, manage attendance, and share recordings.</p></div>
        <button className="inline-flex items-center gap-2 rounded-none bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"><Plus className="h-4 w-4" /> Schedule Class</button>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {sessions.map(s=>(<div key={s.title} className="rounded-none border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><span className={`rounded-none px-2.5 py-1 text-xs font-semibold ${s.status==="Scheduled"?"bg-blue-50 text-blue-700":"bg-emerald-50 text-emerald-700"}`}>{s.status}</span><Video className="h-4 w-4 text-slate-400" /></div><h3 className="mt-3 font-heading text-base font-semibold text-slate-900">{s.title}</h3><div className="mt-3 space-y-1.5 text-sm text-slate-600"><p className="flex items-center gap-2"><Calendar className="h-4 w-4 text-blue-600" />{s.date}</p><p className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-blue-600" />{s.time}</p><p className="flex items-center gap-2"><Users className="h-4 w-4 text-blue-600" />{s.enrolled} students enrolled</p></div><div className="mt-5 flex gap-2"><button className="flex-1 rounded-none border border-slate-200 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Details</button>{s.status==="Scheduled" && <button className="flex-1 rounded-none bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700">Start / Edit</button>}</div></div>))}
      </div>
      <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6"><h2 className="font-heading text-lg font-bold text-slate-900">Attendance & Recordings</h2><p className="mt-2 text-sm text-slate-600">Attendance is tracked automatically for integrated sessions (Zoom/Meet/Jitsi). Upload or attach recordings to make them available to enrolled students.</p></section>
    </div>
  );
}
