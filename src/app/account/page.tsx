import type { Metadata } from "next";
import UserAvatar from "@/components/auth/UserAvatar";
import RoleBadge from "@/components/auth/RoleBadge";
import ProfileForm from "@/components/account/ProfileForm";
import PasswordForm from "@/components/account/PasswordForm";
import SignOutButton from "@/components/account/SignOutButton";
import { requireUser } from "@/lib/auth/guards";
import { getDisplayCurrency } from "@/lib/currency";

export const metadata: Metadata = {
  title: "Profile | MGR Global Connect",
  description: "Manage your MGR Global Connect profile and account security.",
};

export default async function AccountProfilePage() {
  const user = await requireUser();
  const currency = await getDisplayCurrency();
  const name = user.profile?.full_name ?? user.fullName ?? "Account";
  const email = user.email ?? user.profile?.email ?? "";
  const phone = user.profile?.phone ?? "";
  const preferredCurrency = user.profile?.preferred_currency ?? currency;

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <UserAvatar
          name={name}
          email={email}
          src={user.avatarUrl ?? user.profile?.avatar_url ?? null}
          size={64}
        />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
            Profile
          </h1>
          <p className="mt-1 truncate text-sm text-body">{email}</p>
          <span className="mt-2 inline-block">
            <RoleBadge role={user.role} />
          </span>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-display text-lg font-bold text-ink">
          Profile details
        </h2>
        <p className="mt-1 text-xs text-body">
          Update how we address you and your preferred currency.
        </p>
        <div className="mt-4">
          <ProfileForm
            email={email}
            initialName={name}
            initialPhone={phone}
            initialCurrency={preferredCurrency}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-display text-lg font-bold text-ink">
          Change password
        </h2>
        <p className="mt-1 text-xs text-body">
          You&apos;re already signed in, so just choose a new password.
        </p>
        <div className="mt-4">
          <PasswordForm />
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-display text-lg font-bold text-ink">Session</h2>
        <p className="mt-1 text-xs text-body">
          Sign out of this device only. Other devices stay signed in.
        </p>
        <div className="mt-4">
          <SignOutButton />
        </div>
      </section>
    </div>
  );
}
