import assert from "node:assert/strict";
import test from "node:test";

import { Markdown } from "@earendil-works/pi-tui";

import { repairCjkEmphasisBoundaries } from "./transform.ts";

interface ThemeCalls {
  bold: number;
  italic: number;
  code: number;
  codeBlock: number;
}

function render(markdown: string): { output: string; calls: ThemeCalls } {
  const calls: ThemeCalls = { bold: 0, italic: 0, code: 0, codeBlock: 0 };
  const identity = (text: string): string => text;
  const theme = {
    heading: identity,
    link: identity,
    linkUrl: identity,
    code: (text: string): string => {
      calls.code++;
      return `<code>${text}</code>`;
    },
    codeBlock: (text: string): string => {
      calls.codeBlock++;
      return text;
    },
    codeBlockBorder: identity,
    quote: identity,
    quoteBorder: identity,
    hr: identity,
    listBullet: identity,
    bold: (text: string): string => {
      calls.bold++;
      return `<bold>${text}</bold>`;
    },
    italic: (text: string): string => {
      calls.italic++;
      return `<italic>${text}</italic>`;
    },
    strikethrough: identity,
    underline: identity,
  };
  const lines = new Markdown(markdown, 0, 0, theme).render(100);
  return { output: lines.join("\n").trimEnd(), calls };
}

test("current renderer leaks malformed markers before transformation", () => {
  const rendered = render("**中文。**后文");
  assert.match(rendered.output, /\*\*中文。\*\*后文/);
  assert.equal(rendered.calls.bold, 0);
});

test("transformed bold and italic boundaries invoke renderer theme callbacks", () => {
  for (const [source, marker, tag, callback] of [
    ["**中文。**后文", "*", "bold", "bold"],
    ["__中文。__后文", "_", "bold", "bold"],
    ["*中文！*後文", "*", "italic", "italic"],
    ["_中文！_後文", "_", "italic", "italic"],
  ] as const) {
    const rendered = render(repairCjkEmphasisBoundaries(source));
    assert.doesNotMatch(rendered.output, new RegExp(`\\${marker}`));
    assert.match(rendered.output, new RegExp(`<${tag}>中文</${tag}>[。！][后後]文`));
    assert.ok(rendered.calls[callback] > 0);
  }
});

test("combined emphasis boundaries render as both bold and italic", () => {
  for (const [source, marker] of [
    ["***中文。***后文", "*"],
    ["___中文。___后文", "_"],
  ] as const) {
    const rendered = render(repairCjkEmphasisBoundaries(source));
    assert.doesNotMatch(rendered.output, new RegExp(`\\${marker}`));
    assert.match(rendered.output, /中文/);
    assert.match(rendered.output, /。后文/);
    assert.ok(rendered.calls.bold > 0);
    assert.ok(rendered.calls.italic > 0);
  }
});

test("code content remains literal through transformation and rendering", () => {
  const source = "`**行内。**后`\n\n```md\n*围栏！*後\n```";
  const transformed = repairCjkEmphasisBoundaries(source);
  assert.equal(transformed, source);

  const rendered = render(transformed);
  assert.match(rendered.output, /<code>\*\*行内。\*\*后<\/code>/);
  assert.match(rendered.output, /\*围栏！\*後/);
  assert.ok(rendered.calls.code > 0);
  assert.ok(rendered.calls.codeBlock > 0);
  assert.equal(rendered.calls.bold, 0);
  assert.equal(rendered.calls.italic, 0);
});
