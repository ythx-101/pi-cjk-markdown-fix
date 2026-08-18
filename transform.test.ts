import assert from "node:assert/strict";
import test from "node:test";

import {
  repairCjkEmphasisBoundaries,
  transformCjkMarkdown,
  type MarkdownTransformContextLike,
} from "./transform.ts";

const assistantContext: MarkdownTransformContextLike = {
  messageType: "assistant",
  isStreaming: false,
  availableWidth: 80,
};

const transform = (markdown: string): string =>
  transformCjkMarkdown(markdown, assistantContext);

test("repairs all supported emphasis delimiters", () => {
  assert.equal(transform("**粗体。**后文"), "**粗体**。后文");
  assert.equal(transform("__粗体！__后文"), "__粗体__！后文");
  assert.equal(transform("*斜体；*後文"), "*斜体*；後文");
  assert.equal(transform("_斜体：_かな"), "_斜体_：かな");
});

test("repairs combined three-character emphasis delimiters", () => {
  assert.equal(transform("***内容。***后文"), "***内容***。后文");
  assert.equal(transform("___内容。___后文"), "___内容___。后文");
});

test("moves every approved punctuation mark and trailing full-width closers", () => {
  const punctuation = ["。", "！", "？", "；", "：", "，", "、", "…"];
  for (const mark of punctuation) {
    assert.equal(transform(`**内容${mark}**后`), `**内容**${mark}后`);
  }

  const closers = ["”", "’", "」", "』", "】", "》", "〉", "）", "〕", "］"];
  for (const closer of closers) {
    assert.equal(
      transform(`**内容。${closer}**後`),
      `**内容**。${closer}後`,
    );
  }
  assert.equal(transform("**内容！？…”）**后"), "**内容**！？…”）后");
});

test("recognizes Han, Hiragana, Katakana, Hangul, and supplementary Han followers", () => {
  for (const follower of ["后", "あ", "ア", "한", "𠀀"]) {
    assert.equal(transform(`**内容。**${follower}`), `**内容**。${follower}`);
  }
});

test("handles multiple, adjacent, and nested emphasis", () => {
  assert.equal(
    transform("**甲。**乙 __丙！__丁 *戊？*己"),
    "**甲**。乙 __丙__！丁 *戊*？己",
  );
  assert.equal(
    transform("**外层 *内层。*后续**"),
    "**外层 *内层*。后续**",
  );
});

test("does not widen the punctuation or follower scope", () => {
  const unchanged = [
    "**内容.**后",
    "**内容。**latin",
    "**内容。** 后",
    "**内容」**后",
    "plain 中文。**后",
    "**已经规范**。后",
  ];
  for (const source of unchanged) assert.equal(transform(source), source);
});

test("preserves fenced, inline, and indented code byte-for-byte", () => {
  const source = [
    "outside **正文。**后",
    "```markdown",
    "**代码。**后",
    "```",
    "~~~",
    "__代码！__後",
    "~~~",
    "inline `**代码。**后` end",
    "    *缩进代码；*後",
    "\t_缩进代码：_かな",
  ].join("\n");
  const expected = source.replace("**正文。**后", "**正文**。后");
  assert.equal(transform(source), expected);
});

test("preserves unclosed fenced and inline code", () => {
  const unclosedFence = "before\n```md\n**代码。**后\n";
  const unclosedInline = "before `code **示例。**后\nand more __示例！__後";
  assert.equal(transform(unclosedFence), unclosedFence);
  assert.equal(transform(unclosedInline), unclosedInline);
});

test("honors odd and even backslash escaping", () => {
  assert.equal(transform("\\**内容。**后"), "\\**内容。**后");
  assert.equal(transform("\\\\**内容。**后"), "\\\\**内容**。后");
  assert.equal(transform("**内容。\\**后"), "**内容。\\**后");
  assert.equal(transform("**内容\\\\。**后"), "**内容\\\\**。后");
});

test("only transforms finalized assistant text", () => {
  const source = "**内容。**后";
  for (const context of [
    { ...assistantContext, messageType: "user" as const },
    { ...assistantContext, messageType: "assistant-thinking" as const },
    { ...assistantContext, isStreaming: true },
  ]) {
    assert.equal(transformCjkMarkdown(source, context), source);
  }
});

test("preserves matched repairs around unrelated unclosed delimiters", () => {
  assert.equal(
    transform("**内容。**后 *未闭合"),
    "**内容**。后 *未闭合",
  );
  assert.equal(
    transform("**甲。**乙 **未闭合"),
    "**甲**。乙 **未闭合",
  );
  assert.equal(
    transform("*未闭合 **甲。**乙"),
    "*未闭合 **甲**。乙",
  );
});

test("preserves crossing invalid delimiters", () => {
  const source = "**外层 *内层。**后续";
  assert.equal(transform(source), source);
});

test("preserves CRLF and unfinished emphasis", () => {
  const crlf = "**甲。**乙\r\n__丙！__丁\r\n";
  assert.equal(transform(crlf), "**甲**。乙\r\n__丙__！丁\r\n");

  for (const source of ["**未闭合。后", "_未闭合！後", "结尾 **"]) {
    assert.equal(transform(source), source);
  }
});

test("is deterministic, stateless, and idempotent", () => {
  const source = "**甲。**乙 and *丙！*丁";
  const once = repairCjkEmphasisBoundaries(source);
  assert.equal(repairCjkEmphasisBoundaries(source), once);
  assert.equal(repairCjkEmphasisBoundaries(once), once);
  assert.equal(transform(source), once);
});
