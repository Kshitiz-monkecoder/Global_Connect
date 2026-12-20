import type { Metadata } from "next";
import Link from "next/link";
import AuthLayout from "@/components/auth/AuthLayout";
import SignupForm from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "Sign Up | MGR Global Connect",
  description:
    "Create your MGR Global Connect account to start booking handpicked India and Japan journeys.",
  robots: { index: false, follow: false },
};

export default function SignupPage() {
  return (
    <AuthLayout>
      <SignupForm />
      <p className="mt-6 text-center text-sm text-auth-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-auth-forest hover:underline"
        >
          Log In
        </Link>
      </p>
    </AuthLayout>
  );
}
