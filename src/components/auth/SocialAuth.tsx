import { getIcon } from "@/lib/icons";

const providers = [
  { id: "google", label: "Continue with Google", icon: "Google" },
  { id: "microsoft", label: "Continue with Microsoft", icon: "Microsoft" },
];

export default function SocialAuth() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-auth-line" />
        <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-auth-faint">
          Or continue with
        </span>
        <span className="h-px flex-1 bg-auth-line" />
      </div>

      <div className="flex flex-col gap-2.5">
        {providers.map((provider) => {
          const Icon = getIcon(provider.icon);
          return (
            <button
              key={provider.id}
              type="button"
              className="flex items-center justify-center gap-3 rounded-xl border border-auth-line bg-white px-4 py-2.5 text-sm font-medium text-auth-ink transition-colors hover:bg-auth-line/40"
            >
              <Icon size={18} />
              {provider.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
