import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";

const components: Components = {
  h1: ({ children }) => (
    <h2 className="mt-8 font-display text-2xl font-bold text-ink first:mt-0">
      {children}
    </h2>
  ),
  h2: ({ children }) => (
    <h3 className="mt-7 font-display text-xl font-bold text-ink">
      {children}
    </h3>
  ),
  h3: ({ children }) => (
    <h4 className="mt-6 font-display text-lg font-semibold text-ink">
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="mt-4 text-sm leading-relaxed text-body sm:text-base">
      {children}
    </p>
  ),
  ul: ({ children }) => (
    <ul className="mt-4 list-disc space-y-2 pl-6 text-sm leading-relaxed text-body sm:text-base">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mt-4 list-decimal space-y-2 pl-6 text-sm leading-relaxed text-body sm:text-base">
      {children}
    </ol>
  ),
  li: ({ children }) => <li>{children}</li>,
  a: ({ href, children }) => (
    <a
      href={href}
      className="font-medium text-brand-gold-dark underline underline-offset-2"
      rel="noopener noreferrer"
      target={href?.startsWith("http") ? "_blank" : undefined}
    >
      {children}
    </a>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-ink">{children}</strong>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mt-4 border-l-4 border-brand-gold/50 pl-4 italic text-body">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="rounded bg-cream px-1.5 py-0.5 text-[0.85em] text-ink">
      {children}
    </code>
  ),
  hr: () => <hr className="my-8 border-line" />,
};

export default function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="max-w-none">
      <ReactMarkdown components={components}>{content}</ReactMarkdown>
    </div>
  );
}
