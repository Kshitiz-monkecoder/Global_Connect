import Image from "next/image";
import { getInitials } from "@/lib/auth/format";

interface UserAvatarProps {
  name?: string | null;
  email?: string | null;
  src?: string | null;
  size?: number;
}

/** Circular avatar: the provider photo when available, else initials. */
export default function UserAvatar({
  name,
  email,
  src,
  size = 36,
}: UserAvatarProps) {
  if (src) {
    return (
      <Image
        src={src}
        alt={name ?? "Profile"}
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-brand-gold font-sans font-bold text-brand-dark"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {getInitials(name, email)}
    </span>
  );
}
