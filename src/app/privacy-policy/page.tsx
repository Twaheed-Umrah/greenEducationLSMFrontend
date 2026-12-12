import { PublicContentPage } from "@/components/layout/PublicContentPage";

const sections = [
  {
    title: "Information you provide",
    text: "A learning platform may process information such as account details, profile information, course activity, and messages you send for support. Document the exact fields collected by your DRF backend here.",
  },
  {
    title: "How information is used",
    text: "Explain how account and learning information is used to provide courses, manage accounts, respond to support requests, and meet legal obligations.",
  },
  {
    title: "Sharing and retention",
    text: "List the service providers and other parties that receive personal information, the purpose of sharing, and how long information is retained.",
  },
  {
    title: "Your choices and contact",
    text: "Describe how users can access, correct, or request deletion of their information, and provide the contact details for privacy requests.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <PublicContentPage
      eyebrow="Legal"
      title="Privacy Policy"
      description="Learn how information is handled when people use Green Education."
    >
      <div className="mb-6 border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
        Draft template: complete this page using the actual data collected, stored, and shared by your DRF backend before publishing it.
      </div>
      <div className="space-y-6">
        {sections.map(({ title, text }) => (
          <section key={title}>
            <h2 className="font-heading text-lg font-semibold text-slate-900">{title}</h2>
            <p className="mt-2 leading-7 text-slate-600">{text}</p>
          </section>
        ))}
      </div>
    </PublicContentPage>
  );
}
