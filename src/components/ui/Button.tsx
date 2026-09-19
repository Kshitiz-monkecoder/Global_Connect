import Link from "next/link";
import { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "gold" | "dark" | "outline-light" | "outline-dark";
type Size = "sm" | "md" | "lg";
type Shape = "pill" | "rounded";

const variantClasses: Record<Variant, string> = {
  gold: "bg-brand-gold text-brand-dark hover:bg-brand-gold-dark",
  dark: "bg-brand-dark text-white hover:bg-brand-dark-2",
  "outline-light": "border border-white/70 text-white hover:bg-white/10",
  "outline-dark": "border border-brand-dark/30 text-brand-dark hover:bg-brand-dark/5",
};

const sizeClasses: Record<Size, string> = {
  sm: "px-4 py-2 text-sm",
  md: "px-6 py-3 text-sm",
  lg: "px-8 py-4 text-base",
};

const shapeClasses: Record<Shape, string> = {
  pill: "rounded-full",
  rounded: "rounded-xl",
};

interface BaseProps {
  variant?: Variant;
  size?: Size;
  shape?: Shape;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

interface ButtonAsLink extends BaseProps {
  href: string;
}

interface ButtonAsButton
  extends BaseProps,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> {
  href?: undefined;
}

type ButtonProps = ButtonAsLink | ButtonAsButton;

export default function Button(props: ButtonProps) {
  const {
    variant = "gold",
    size = "md",
    shape = "pill",
    icon,
    className = "",
    children,
  } = props;

  const classes = `inline-flex items-center justify-center whitespace-nowrap gap-2 ${shapeClasses[shape]} font-semibold tracking-wide transition-colors duration-200 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

  if ("href" in props && props.href) {
    return (
      <Link href={props.href} className={classes}>
        {children}
        {icon}
      </Link>
    );
  }

  const rest = props as ButtonAsButton;

  return (
    <button
      type={rest.type ?? "button"}
      disabled={rest.disabled}
      onClick={rest.onClick}
      className={classes}
    >
      {children}
      {icon}
    </button>
  );
}
