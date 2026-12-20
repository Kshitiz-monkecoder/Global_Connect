import type { Metadata } from "next";
import Link from "next/link";
import AuthLayout from "@/components/auth/AuthLayout";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot Password | MGR Global Connect",
  description:
    "Request a password reset link for your MGR Global Connect account.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthLayout>
      <ForgotPasswordForm />
      <p className="mt-6 text-center text-sm text-auth-muted">
        Remember your password?{" "}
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
