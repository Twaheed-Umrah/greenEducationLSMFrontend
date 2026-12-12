import { PublicContentPage } from "@/components/layout/PublicContentPage";

const sections = [
  {
    title: "Before you purchase",
    text: "Review the course description, price, currency, and access conditions before paying. Contact us if you need clarification before purchase.",
  },
  {
    title: "Requesting a refund",
    text: "To request a refund, email hello@greeneducation.com with your account email, course name, purchase date, and reason for the request.",
  },
  {
    title: "Eligibility and timing",
    text: "Set the eligibility criteria, request window, exclusions, and processing time here to match your actual payment provider and business policy. Do not accept payments until these terms are finalized.",
  },
];

export default function RefundPolicyPage() {
  return (
    <PublicContentPage
      eyebrow="Legal"
      title="Refund Policy"
      description="Information about requesting a refund for a course purchase."
    >
      <div className="mb-6 border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
        This page needs your actual refund window and eligibility rules. Add those details before enabling course payments.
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
