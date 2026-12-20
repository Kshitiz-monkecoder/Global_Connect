import { getIcon } from "@/lib/icons";
import type { SocialLinkSetting } from "@/lib/site-settings";

interface SocialLinksProps {
  links: SocialLinkSetting[];
  variant?: "light" | "dark";
  size?: number;
}

export default function SocialLinks({
  links,
  variant = "light",
  size = 15,
}: SocialLinksProps) {
  if (links.length === 0) return null;

  return (
    <div className="flex items-center gap-3">
      {links.map((social) => {
        const Icon = getIcon(social.icon);

        if (variant === "dark") {
          return (
            <a
              key={social.id}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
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
            target="_blank"
            rel="noopener noreferrer"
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
