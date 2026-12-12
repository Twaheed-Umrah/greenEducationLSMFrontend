import { Plus, Search, FileQuestion, BarChart3, Edit } from "lucide-react";

const quizzes = [
  { title: "AutoCAD Basics Assessment", course: "AutoCAD Masterclass", questions: 20, attempts: 312, avg: "78%", status: "Active" },
  { title: "SketchUp Tools Quiz", course: "SketchUp for Interior Design", questions: 15, attempts: 198, avg: "74%", status: "Active" },
  { title: "Rendering Final Exam", course: "3D Rendering", questions: 40, attempts: 0, avg: "—", status: "Draft" },
];

export default function TeacherQuizzesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Quizzes & Question Bank</h1>
          <p className="mt-1 text-slate-600">Create quizzes, manage your question bank, and analyze results.</p>
        </div>
        <div className="flex gap-2">
          <button className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><FileQuestion className="h-4 w-4" /> Question Bank</button>
          <button className="inline-flex items-center gap-2 rounded-none bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"><Plus className="h-4 w-4" /> Create Quiz</button>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[{l:"Total Questions",v:"248"},{l:"Active Quizzes",v:"8"},{l:"Avg. Pass Rate",v:"76%"}].map(s=>(<div key={s.l} className="rounded-none border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">{s.l}</p><p className="mt-1 font-heading text-2xl font-bold text-slate-900">{s.v}</p></div>))}
      </div>
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 p-4"><h2 className="font-heading text-base font-semibold text-slate-900">Your Quizzes</h2><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input placeholder="Search..." className="h-9 rounded-none border border-slate-200 pl-9 pr-3 text-sm outline-none" /></div></div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Quiz</th><th className="px-5 py-3 font-medium">Course</th><th className="px-5 py-3 font-medium">Questions</th><th className="px-5 py-3 font-medium">Attempts</th><th className="px-5 py-3 font-medium">Avg. Score</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {quizzes.map((q) => (
                <tr key={q.title}><td className="px-5 py-4 font-medium text-slate-900">{q.title}</td><td className="px-5 py-4 text-slate-600">{q.course}</td><td className="px-5 py-4 text-slate-700">{q.questions}</td><td className="px-5 py-4 text-slate-700">{q.attempts}</td><td className="px-5 py-4 text-slate-700">{q.avg}</td><td className="px-5 py-4"><span className={`rounded-none px-2.5 py-1 text-xs font-semibold ${q.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{q.status}</span></td><td className="px-5 py-4"><div className="flex justify-end gap-1"><button className="rounded-none p-2 text-slate-500 hover:bg-slate-100"><Edit className="h-4 w-4" /></button><button className="rounded-none p-2 text-slate-500 hover:bg-slate-100"><BarChart3 className="h-4 w-4" /></button></div></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
