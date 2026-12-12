import { Plus, Search, CheckCircle2, Clock3, FileText } from "lucide-react";

const submissions = [
  { student: "Aman Khan", assignment: "Floor Plan Draft", course: "AutoCAD", submitted: "26 Oct 2026", status: "Needs Grading" },
  { student: "Sara Malik", assignment: "Living Room 3D Layout", course: "SketchUp", submitted: "27 Oct 2026", status: "Needs Grading" },
  { student: "Omar Hassan", assignment: "AI Prompt Portfolio", course: "ChatGPT & AI", submitted: "25 Oct 2026", status: "Graded", grade: "92/100" },
  { student: "Fatima Noor", assignment: "Floor Plan Draft", course: "AutoCAD", submitted: "24 Oct 2026", status: "Needs Grading" },
];

export default function TeacherAssignmentsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Assignments & Grading</h1>
          <p className="mt-1 text-slate-600">Create assignments, review submissions, and provide feedback.</p>
        </div>
        <button className="inline-flex items-center gap-2 rounded-none bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"><Plus className="h-4 w-4" /> Create Assignment</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[{l:"Pending Grading",v:"5",i:Clock3},{l:"Graded This Week",v:"18",i:CheckCircle2},{l:"Active Assignments",v:"7",i:FileText}].map(s=>{const I=s.i;return(<div key={s.l} className="rounded-none border border-slate-200 bg-white p-5"><div className="flex items-center gap-3"><span className="inline-flex h-10 w-10 items-center justify-center rounded-none bg-blue-50 text-blue-700"><I className="h-5 w-5"/></span><div><p className="text-xs text-slate-500">{s.l}</p><p className="font-heading text-xl font-bold text-slate-900">{s.v}</p></div></div></div>);})}
      </div>
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 p-4"><h2 className="font-heading text-base font-semibold text-slate-900">Recent Submissions</h2><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input placeholder="Search..." className="h-9 rounded-none border border-slate-200 pl-9 pr-3 text-sm outline-none" /></div></div>
        <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Student</th><th className="px-5 py-3 font-medium">Assignment</th><th className="px-5 py-3 font-medium">Course</th><th className="px-5 py-3 font-medium">Submitted</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium text-right">Action</th></tr></thead>
        <tbody className="divide-y divide-slate-100">{submissions.map((s,i)=>(<tr key={i}><td className="px-5 py-4 font-medium text-slate-900">{s.student}</td><td className="px-5 py-4 text-slate-700">{s.assignment}</td><td className="px-5 py-4 text-slate-600">{s.course}</td><td className="px-5 py-4 text-slate-500">{s.submitted}</td><td className="px-5 py-4"><span className={`rounded-none px-2.5 py-1 text-xs font-semibold ${s.status==="Graded"?"bg-emerald-50 text-emerald-700":"bg-amber-50 text-amber-700"}`}>{s.status === "Graded" ? `Graded · ${s.grade}` : s.status}</span></td><td className="px-5 py-4 text-right"><button className={`rounded-none px-3 py-1.5 text-xs font-semibold ${s.status==="Graded"?"border border-slate-200 text-slate-700":"bg-blue-600 text-white hover:bg-blue-700"}`}>{s.status==="Graded"?"View":"Grade Now"}</button></td></tr>))}</tbody></table></div>
      </div>
    </div>
  );
}
