import Link from "next/link";
import { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant =
  | "gold"
  | "dark"
  | "outline-light"
  | "outline-dark"
  | "danger"
  | "auth"
  | "auth-outline"
  | "social"
  | "menu"
  | "admin-menu"
  | "menu-dark";

export type ButtonSize =
  | "sm"
  | "md"
  | "lg"
  | "form"
  | "social"
  | "menu";

export type ButtonShape = "pill" | "rounded";

type IconPosition = "left" | "right";

const baseClasses =
  "inline-flex items-center whitespace-nowrap transition-colors duration-200";

const variantClasses: Record<ButtonVariant, string> = {
  gold: "justify-center gap-2 bg-brand-gold font-semibold tracking-wide text-brand-dark hover:bg-brand-gold-dark",
  dark: "justify-center gap-2 bg-brand-dark font-semibold tracking-wide text-white hover:bg-brand-dark-2",
  "outline-light":
    "justify-center gap-2 border border-white/70 font-semibold tracking-wide text-white hover:bg-white/10",
  "outline-dark":
    "justify-center gap-2 border border-brand-dark/30 font-semibold tracking-wide text-brand-dark hover:bg-brand-dark/5",
  danger:
    "justify-center gap-2 bg-red-600 font-semibold tracking-wide text-white hover:bg-red-700",
  auth: "justify-center gap-2 bg-auth-forest font-semibold tracking-wide text-white hover:bg-auth-forest-dark disabled:cursor-not-allowed disabled:opacity-70",
  "auth-outline":
    "justify-center gap-2 border-[1.5px] border-auth-forest bg-white font-semibold tracking-wide text-auth-forest hover:bg-auth-lime-soft disabled:cursor-not-allowed disabled:opacity-60",
  social:
    "justify-center gap-3 border border-auth-line bg-white font-medium text-auth-ink hover:bg-auth-line/40 disabled:cursor-not-allowed disabled:opacity-60",
  menu: "w-full justify-start gap-2.5 text-left font-medium text-ink hover:bg-cream disabled:cursor-not-allowed disabled:opacity-60",
  "admin-menu":
    "w-full justify-start gap-2.5 text-left font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60",
  "menu-dark":
    "w-full justify-start gap-2.5 text-left font-medium text-white/80 hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-60",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-sm",
  md: "px-6 py-3 text-sm",
  lg: "px-8 py-4 text-base",
  form: "px-6 py-3.5 text-sm",
  social: "px-4 py-2.5 text-sm",
  menu: "px-3 py-2.5 text-sm",
};

const shapeClasses: Record<ButtonShape, string> = {
  pill: "rounded-full",
  rounded: "rounded-xl",
};

export interface ButtonBaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  icon?: ReactNode;
  iconPosition?: IconPosition;
  className?: string;
  children: ReactNode;
}

export interface ButtonAsLink extends ButtonBaseProps {
  href: string;
}

export interface ButtonAsButton
  extends ButtonBaseProps,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> {}

export type ButtonProps = ButtonAsLink | ButtonAsButton;

function getButtonClasses({
  variant = "gold",
  size = "md",
  shape = "pill",
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  className?: string;
}) {
  return `${baseClasses} ${shapeClasses[shape]} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`.trim();
}

export default function Button(props: ButtonProps) {
  const classes = getButtonClasses(props);

  if ("href" in props) {
    const { href, icon, iconPosition = "right", children } = props;
    return (
      <Link href={href} className={classes}>
        {iconPosition === "left" ? (
          <>
            {icon}
            {children}
          </>
        ) : (
          <>
            {children}
            {icon}
          </>
        )}
      </Link>
    );
  }

  const {
    variant: _variant,
    size: _size,
    shape: _shape,
    icon,
    iconPosition = "right",
    className: _className,
    children,
    ...buttonProps
  } = props;
  void [_variant, _size, _shape, _className];

  return (
    <button {...buttonProps} type={buttonProps.type ?? "button"} className={classes}>
      {iconPosition === "left" ? (
        <>
          {icon}
          {children}
        </>
      ) : (
        <>
          {children}
          {icon}
        </>
      )}
    </button>
  );
}
