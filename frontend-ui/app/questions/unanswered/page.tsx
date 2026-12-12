import type { Metadata } from "next";
import { QuestionListPage } from "@/components/questions/question-list-page";

export const metadata: Metadata = { title: "Unanswered questions" };

export default function Page({
  searchParams,
}: PageProps<"/questions/unanswered">) {
  return <QuestionListPage view="unanswered" searchParams={searchParams} />;
}
