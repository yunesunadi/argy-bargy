import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";

export const metadata: Metadata = { title: "Log in" };

export default function Page({ searchParams }: PageProps<"/login">) {
  return <AuthPage page="login" searchParams={searchParams} />;
}
