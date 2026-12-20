import type { Metadata } from "next";
import Link from "next/link";
import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Log In | MGR Global Connect",
  description:
    "Log in to your MGR Global Connect account to manage bookings and your wishlist.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <AuthLayout>
      <LoginForm />
      <p className="mt-6 text-center text-sm text-auth-muted">
        Don&apos;t have an account?{" "}
        <Link
          href="/signup"
          className="font-semibold text-auth-forest hover:underline"
        >
          Sign Up
        </Link>
      </p>
    </AuthLayout>
  );
}
