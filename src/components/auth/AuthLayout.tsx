import Image from "next/image";
import Logo from "@/components/ui/Logo";
import { authFeatures } from "@/data/site";
import { getIcon } from "@/lib/icons";

/**
 * Full-bleed photo shell shared by /login and /signup: brand story on the
 * left, a floating white card holding the form on the right.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const year = new Date().getFullYear();

  return (
    <main className="auth-rhythm relative flex min-h-screen flex-col lg:flex-row">
      <div className="absolute inset-0 -z-10">
        <Image
          src="/images/Login&Signup.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#020b16]/95 via-[#051a2c]/82 to-[#0a2740]/55" />
      </div>

      <section className="flex flex-col justify-center gap-7 px-6 py-8 sm:px-10 lg:w-[38%] lg:px-12 lg:py-8 xl:px-16">
        <Logo accent="var(--color-auth-lime)" />

        <div>
          <h1 className="max-w-lg font-sans text-3xl font-bold leading-[1.15] text-white sm:text-4xl">
            Manage <span className="text-auth-lime">Journeys.</span> Create{" "}
            <span className="text-auth-lime">Experiences.</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70">
            Welcome to your travel management hub. Manage bookings, packages,
            users, flights, hotels and much more &ndash; all from one place.
          </p>
        </div>

        <ul className="hidden flex-col gap-5 lg:flex">
          {authFeatures.map((feature) => {
            const Icon = getIcon(feature.icon);
            return (
              <li key={feature.id} className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/10">
                  <Icon size={20} className={feature.color} />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    {feature.title}
                  </h2>
                  <p className="mt-1 max-w-sm text-xs leading-relaxed text-white/60">
                    {feature.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>

        <p className="hidden text-xs text-white/45 lg:block">
          &copy; {year} Global Connect. All rights reserved.
        </p>
      </section>

      <section className="flex flex-1 items-center justify-center px-4 py-[var(--auth-shell-pad)] sm:px-8 lg:px-10">
        <div className="w-full max-w-[480px] rounded-3xl bg-white p-[var(--auth-card-pad)] shadow-2xl shadow-black/30">
          {children}
        </div>
      </section>
    </main>
  );
}
