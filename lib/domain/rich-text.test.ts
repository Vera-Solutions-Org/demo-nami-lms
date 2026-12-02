import { describe, expect, it } from "vitest";
import { isBlankRichText, sanitizeRichText } from "./rich-text";

describe("sanitizeRichText", () => {
  it("keeps the formatting the editor produces", () => {
    const html = "<h2>Title</h2><p><strong>Bold</strong> and <em>italic</em> and <u>underlined</u></p><ul><li>One</li></ul><blockquote><p>Quote</p></blockquote>";
    expect(sanitizeRichText(html)).toBe(html);
  });

  it("removes scripts and inline event handlers", () => {
    expect(sanitizeRichText('<p>Hi</p><script>alert(1)</script>')).toBe("<p>Hi</p>");
    expect(sanitizeRichText('<p onclick="steal()">Hi</p><img src="x" onerror="alert(1)">')).toBe("<p>Hi</p>");
  });

  it("drops javascript: links but keeps safe ones, opening them in a new tab", () => {
    expect(sanitizeRichText('<a href="javascript:alert(1)">x</a>')).not.toContain("javascript");
    expect(sanitizeRichText('<a href="https://example.org">x</a>')).toBe(
      '<a href="https://example.org" target="_blank" rel="noopener noreferrer">x</a>',
    );
  });

  it("strips styles and classes", () => {
    expect(sanitizeRichText('<p style="color:red" class="x">Hi</p>')).toBe("<p>Hi</p>");
  });
});

describe("isBlankRichText", () => {
  it("treats empty editor output as blank", () => {
    expect(isBlankRichText("")).toBe(true);
    expect(isBlankRichText("<p></p>")).toBe(true);
    expect(isBlankRichText("<p> &nbsp; </p>")).toBe(true);
    expect(isBlankRichText("<p>Hello</p>")).toBe(false);
  });
});
