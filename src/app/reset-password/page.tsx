import type { Metadata } from "next";
import Link from "next/link";
import AuthLayout from "@/components/auth/AuthLayout";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password | MGR Global Connect",
  description: "Choose a new password for your MGR Global Connect account.",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <AuthLayout>
      <ResetPasswordForm />
      <p className="mt-6 text-center text-sm text-auth-muted">
        Back to{" "}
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
