interface SectionTitleProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  light?: boolean;
}

export default function SectionTitle({
  eyebrow,
  title,
  description,
  align = "left",
  light = false,
}: SectionTitleProps) {
  const alignClasses = align === "center" ? "text-center items-center" : "text-left items-start";

  return (
    <div className={`flex flex-col ${alignClasses} gap-3`}>
      {eyebrow && (
        <span
          className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] ${
            light ? "text-brand-gold-light" : "text-brand-gold-dark"
          }`}
        >
          <span className="h-px w-6 bg-current" />
          {eyebrow}
        </span>
      )}
      <h2
        className={`font-display text-3xl sm:text-4xl font-bold text-balance ${
          light ? "text-white" : "text-ink"
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`max-w-xl text-base leading-relaxed ${
            light ? "text-white/75" : "text-body"
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
