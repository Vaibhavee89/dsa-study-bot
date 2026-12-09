"use client";

import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

/**
 * Markdown styled with the design system. `onPrimary` adjusts colours for
 * text rendered on the primary-container user bubble.
 */
function buildComponents(onPrimary: boolean): Components {
  const linkClass = onPrimary
    ? "underline underline-offset-2"
    : "text-primary underline underline-offset-2 hover:opacity-80";
  const codeBg = onPrimary ? "bg-white/15" : "bg-surface-container";

  return {
    p: ({ children }) => (
      <p className="mb-4 text-[16px] leading-[26px] text-pretty last:mb-0">
        {children}
      </p>
    ),
    h1: ({ children }) => (
      <h2 className="mb-3 mt-6 text-headline font-semibold first:mt-0">
        {children}
      </h2>
    ),
    h2: ({ children }) => (
      <h3 className="mb-2 mt-6 text-title font-semibold first:mt-0">
        {children}
      </h3>
    ),
    h3: ({ children }) => (
      <h4 className="mb-2 mt-4 text-title font-semibold first:mt-0">
        {children}
      </h4>
    ),
    ol: ({ children }) => (
      <ol className="mb-4 list-decimal space-y-1 pl-6 last:mb-0">{children}</ol>
    ),
    ul: ({ children }) => (
      <ul className="mb-4 list-disc space-y-1 pl-6 last:mb-0">{children}</ul>
    ),
    li: ({ children }) => <li className="pl-1 leading-[26px]">{children}</li>,
    a: ({ children, href }) => (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        {children}
      </a>
    ),
    blockquote: ({ children }) => (
      <blockquote className="mb-4 border-l-2 border-outline-variant pl-4 text-on-surface-variant">
        {children}
      </blockquote>
    ),
    hr: () => <hr className="my-6 border-outline-variant" />,
    strong: ({ children }) => (
      <strong className="font-semibold">{children}</strong>
    ),
    code: ({ className, children }) => {
      const match = /language-(\w+)/.exec(className || "");
      return match ? (
        <pre
          className={cn(
            "mb-4 overflow-x-auto rounded-md border border-outline-variant p-4 last:mb-0",
            "bg-surface-container-low",
          )}
        >
          <code className="font-mono text-mono-sm">
            {String(children).replace(/\n$/, "")}
          </code>
        </pre>
      ) : (
        <code
          className={cn(
            "rounded-sm px-1.5 py-0.5 font-mono text-mono-sm",
            codeBg,
          )}
        >
          {children}
        </code>
      );
    },
    table: ({ children }) => (
      <div className="mb-4 w-full overflow-x-auto rounded-sm border border-outline-variant bg-surface-container-lowest last:mb-0 dark:bg-surface-container-low">
        <table className="w-full border-collapse text-left">{children}</table>
      </div>
    ),
    thead: ({ children }) => (
      <thead className="border-b border-outline-variant bg-surface-container-low dark:bg-surface-container">
        {children}
      </thead>
    ),
    th: ({ children }) => (
      <th className="px-4 py-2 text-label-sm font-medium text-on-surface-variant">
        {children}
      </th>
    ),
    tr: ({ children }) => (
      <tr className="border-b border-outline-variant last:border-b-0">
        {children}
      </tr>
    ),
    td: ({ children }) => (
      <td className="px-4 py-2 align-top text-[14px] leading-[22px]">
        {children}
      </td>
    ),
  };
}

const assistantComponents = buildComponents(false);
const userComponents = buildComponents(true);

export function Markdown({
  children,
  onPrimary = false,
}: {
  children: string;
  onPrimary?: boolean;
}) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={onPrimary ? userComponents : assistantComponents}
    >
      {children}
    </ReactMarkdown>
  );
}
