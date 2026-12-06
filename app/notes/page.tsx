import Collection from "@/components/portal/Collection";
export default async function Page({
  searchParams
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  return <Collection kind="notes" params={await searchParams} />;
}
