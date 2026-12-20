import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import MarkdownContent from "../MarkdownContent";

describe("MarkdownContent", () => {
  it("renders markdown headings", () => {
    const html = renderToStaticMarkup(
      createElement(MarkdownContent, { content: "# About us\n\nHello **team**." })
    );
    expect(html).toContain("About us");
    expect(html).toContain("Hello");
  });

  it("renders script tags as text, never executable HTML", () => {
    const html = renderToStaticMarkup(
      createElement(MarkdownContent, {
        content: "Hello\n\n<script>alert('xss')</script>",
      })
    );
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});
