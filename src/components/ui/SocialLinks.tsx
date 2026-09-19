import { socialLinks } from "@/data/site";
import { getIcon } from "@/lib/icons";

interface SocialLinksProps {
  variant?: "light" | "dark";
  size?: number;
}

export default function SocialLinks({ variant = "light", size = 15 }: SocialLinksProps) {
  return (
    <div className="flex items-center gap-3">
      {socialLinks.map((social) => {
        const Icon = getIcon(social.icon);

        if (variant === "dark") {
          return (
            <a
              key={social.id}
              href={social.href}
              aria-label={social.id}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:border-brand-gold hover:text-brand-gold-light"
            >
              <Icon size={size} />
            </a>
          );
        }

        return (
          <a
            key={social.id}
            href={social.href}
            aria-label={social.id}
            style={{ borderColor: `${social.color}55`, color: social.color }}
            className="flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] bg-white transition-transform hover:-translate-y-0.5 hover:shadow-sm"
          >
            <Icon size={size} />
          </a>
        );
      })}
    </div>
  );
}
