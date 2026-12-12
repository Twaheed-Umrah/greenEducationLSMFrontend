import { NewsletterTokenAction } from "@/components/layout/NewsletterTokenAction";

export default async function NewsletterConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = Array.isArray(params.token) ? params.token[0] ?? "" : params.token ?? "";
  return <NewsletterTokenAction token={token} action="confirm" />;
}
