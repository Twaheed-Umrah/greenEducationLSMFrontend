import { User, Mail, Phone, Globe, Award, Building, Camera } from "lucide-react";

export default function TeacherProfilePage() {
  return (
    <div className="space-y-6">
      <div><h1 className="font-heading text-2xl font-bold text-slate-900">Instructor Profile</h1><p className="mt-1 text-slate-600">Manage your public profile, expertise, and payout details.</p></div>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <div className="rounded-none border border-slate-200 bg-white p-6 text-center">
            <div className="relative mx-auto h-24 w-24"><img src="https://images.pexels.com/photos/7752811/pexels-photo-7752811.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940" alt="Instructor" className="h-24 w-24 rounded-none object-cover" /><button className="absolute bottom-0 right-0 inline-flex h-8 w-8 items-center justify-center rounded-none border border-white bg-slate-900 text-white"><Camera className="h-4 w-4" /></button></div>
            <h2 className="mt-4 font-heading text-lg font-bold text-slate-900">Saad Shamzz</h2>
            <p className="text-sm text-blue-700">AutoCAD & SketchUp Expert</p>
            <div className="mt-3 inline-flex rounded-none bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Verified Instructor</div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs"><div className="rounded-none bg-slate-50 p-2"><p className="font-heading text-base font-bold text-slate-900">6</p><p className="text-slate-500">Courses</p></div><div className="rounded-none bg-slate-50 p-2"><p className="font-heading text-base font-bold text-slate-900">1.3k</p><p className="text-slate-500">Students</p></div><div className="rounded-none bg-slate-50 p-2"><p className="font-heading text-base font-bold text-slate-900">4.8</p><p className="text-slate-500">Rating</p></div></div>
          </div>
        </aside>
        <div className="space-y-6">
          <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">Public Profile</h2>
            <form className="mt-4 grid gap-4 sm:grid-cols-2">
              {[{l:"Full Name",v:"Saad Shamzz",i:User},{l:"Email",v:"saad@greeneducation.com",i:Mail},{l:"Phone",v:"+971 55 987 6543",i:Phone},{l:"Website",v:"https://saad.design",i:Globe},{l:"Expertise",v:"AutoCAD, SketchUp, 3D Visualization",i:Award},{l:"Organization",v:"Green Education",i:Building}].map(f=>{const I=f.i;return(<div key={f.l}><label className="mb-1.5 block text-sm font-medium text-slate-700">{f.l}</label><div className="relative"><I className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input defaultValue={f.v} className="h-11 w-full rounded-none border border-slate-200 pl-10 pr-4 text-sm outline-none focus:border-blue-500" /></div></div>);})}
              <div className="sm:col-span-2"><label className="mb-1.5 block text-sm font-medium text-slate-700">Bio</label><textarea rows={4} defaultValue="Industry professional with 8+ years of experience in architectural drafting and 3D visualization. Passionate about teaching practical, project-based skills." className="w-full rounded-none border border-slate-200 p-3 text-sm outline-none focus:border-blue-500" /></div>
            </form>
          </section>
          <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6"><h2 className="font-heading text-lg font-bold text-slate-900">Payout & Tax Details</h2><p className="mt-2 text-sm text-slate-600">Bank account and tax information are securely stored and used for instructor payouts. (Managed in secure settings.)</p><div className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><div className="rounded-none bg-slate-50 p-4"><p className="text-slate-500">Payout Method</p><p className="font-medium text-slate-900">Bank Transfer •••• 4821</p></div><div className="rounded-none bg-slate-50 p-4"><p className="text-slate-500">Commission Rate</p><p className="font-medium text-slate-900">20% platform fee</p></div></div><button className="mt-5 rounded-none bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Save Changes</button></section>
        </div>
      </div>
    </div>
  );
}
