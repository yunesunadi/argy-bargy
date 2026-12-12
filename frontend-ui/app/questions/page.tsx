import type { Metadata } from "next";
import { QuestionListPage } from "@/components/questions/question-list-page";

export const metadata: Metadata = { title: "Questions" };

export default function Page({ searchParams }: PageProps<"/questions">) {
  return <QuestionListPage view="all" searchParams={searchParams} />;
}
