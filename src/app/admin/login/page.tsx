import type { Metadata } from "next";
import { LoginForm } from "./login-form";
import { LogoMark } from "@/components/logo";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden p-4">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="animate-drift absolute top-10 left-1/4 size-96 rounded-full bg-sand/70 blur-3xl" />
        <div className="animate-drift-slow absolute right-1/4 bottom-10 size-80 rounded-full bg-sage/30 blur-3xl" />
      </div>
      <div className="animate-fade-up relative w-full max-w-sm rounded-[32px] bg-white p-8 ring-1 ring-black/[0.04]">
        <LogoMark className="size-20" priority />
        <h1 className="mt-6 text-3xl tracking-[-0.03em]">
          Welcome back to <span className="font-serif italic">ivhu</span>
        </h1>
        <p className="mt-1 text-sm text-stone">Sign in to manage the store.</p>
        <LoginForm />
      </div>
    </main>
  );
}
