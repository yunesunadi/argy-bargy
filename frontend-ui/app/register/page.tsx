import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";

export const metadata: Metadata = { title: "Register" };

export default function Page({ searchParams }: PageProps<"/register">) {
  return <AuthPage page="register" searchParams={searchParams} />;
}
