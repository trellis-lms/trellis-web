import { getTranslations } from "next-intl/server";
import { LibraryItemDetail } from "@/features/learning/learner/library/LibraryItemDetail";
export async function generateMetadata() {
  const t = await getTranslations("learnerLibrary");
  return { title: t("title") };
}
export default async function Page({ params }: { params: Promise<{ itemId: string }> }) {
  const { itemId } = await params;
  return <LibraryItemDetail itemId={itemId} />;
}
