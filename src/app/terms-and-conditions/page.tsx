import { PublicContentPage } from "@/components/layout/PublicContentPage";

const sections = [
  {
    title: "Using the platform",
    text: "Use Green Education lawfully and provide accurate information when creating an account. Keep your sign-in details secure and tell us if you believe your account has been used without permission.",
  },
  {
    title: "Course materials",
    text: "Course materials are provided for learning. Do not copy, redistribute, resell, or publicly publish materials unless you have permission from the rights holder.",
  },
  {
    title: "Payments and refunds",
    text: "Review the price, currency, access conditions, and refund terms presented at the point of purchase before completing a transaction. The published refund policy applies to eligible purchases.",
  },
  {
    title: "Changes and availability",
    text: "Course content and platform features may change over time. We may update these terms when the service or applicable requirements change.",
  },
];

export default function TermsPage() {
  return (
    <PublicContentPage
      eyebrow="Legal"
      title="Terms & Conditions"
      description="These terms describe the basic rules for using Green Education."
    >
      <div className="mb-6 border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
        This is starter website content. Have it reviewed and update it to match your actual business, services, and applicable law before launch.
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
