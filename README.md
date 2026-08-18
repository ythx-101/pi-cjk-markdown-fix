# pi-cjk-markdown-fix

A display-only Pi extension for malformed CJK Markdown emphasis boundaries. 这是一个仅修正 Pi 显示效果的 CJK Markdown 扩展。

## Problem / 问题

Some renderers show raw emphasis markers when CJK sentence punctuation is placed inside the closing delimiter and CJK text follows immediately. 某些渲染器在强调标记内包含中文标点、且后面紧接 CJK 字符时，会泄露原始标记。

```markdown
**没有改动任何设置。**所有内容保持不变。
```

The extension normalizes the displayed Markdown to the equivalent of: 扩展会将显示用 Markdown 规范化为：

```markdown
**没有改动任何设置**。所有内容保持不变。
```

## Behavior and scope / 行为与范围

- Handles `**`, `__`, `*`, `_`, `***`, and `___`.
- Moves only `。！？；：，、…` plus supported full-width trailing closers when the delimiter is immediately followed by Han, Hiragana, Katakana, or Hangul text.
- Runs only on finalized, non-streaming assistant messages.
- Preserves fenced, inline, and indented code, escaped delimiters, line endings, unsupported punctuation, and unrelated unfinished Markdown.
- 仅处理已完成、非流式的助手消息；代码区域、转义标记、换行和范围外内容保持不变。

## Install / 安装

```bash
pi install git:github.com/ythx-101/pi-cjk-markdown-fix
```

Run `/reload` in an active Pi session, or restart Pi. 在已运行的 Pi 会话中执行 `/reload`，或重启 Pi。

### Upgrade from a manual copy / 从手动安装升级

Before installing the package, remove or move any existing manual copy of `~/.pi/agent/extensions/cjk-markdown-fix`. Loading both copies can register the transformer twice. 安装前请先移除或备份同名手动扩展，避免重复注册。

### Temporary or source-checkout load / 临时或源码加载

Try the Git package for one run without changing settings: 不修改设置，临时试用 Git 包：

```bash
pi -e git:github.com/ythx-101/pi-cjk-markdown-fix
```

From a local source checkout: 从本地源码目录加载：

```bash
npm install
pi -e ./index.ts
```

## Tests / 测试

Requires Node.js 22.19 or newer. 需要 Node.js 22.19 或更高版本。

```bash
npm install
npm test
```

The unit suite checks transformation boundaries and the render suite uses the locally installed Pi TUI development dependency. 单元测试覆盖转换边界，渲染测试使用本地安装的 Pi TUI 开发依赖。

## Compatibility and limitations / 兼容性与限制

The package declares Pi's coding-agent API as a peer dependency. Renderer regression tests are pinned to `@earendil-works/pi-tui` 0.84.2; other renderer versions are not claimed as verified. This is a targeted repair, not a general Markdown parser: ASCII punctuation, non-CJK followers, links, and arbitrary malformed Markdown are outside its repair scope. 包声明 Pi coding-agent API 为对等依赖；渲染回归测试固定为 Pi TUI 0.84.2。它不是通用 Markdown 解析器，ASCII 标点、非 CJK 后继字符、链接及任意错误 Markdown 不在修复范围内。

## Uninstall and rollback / 卸载与回滚

```bash
pi remove git:github.com/ythx-101/pi-cjk-markdown-fix
```

Then run `/reload` or restart Pi. To roll back to a previous manual copy, restore it only after removing the package, then reload. 随后执行 `/reload` 或重启；如需恢复旧手动版本，请先卸载包，再恢复备份并重新加载。

## Security / 安全

At runtime, the extension performs no file, network, subprocess, timer, or settings operations. It only returns normalized display Markdown and does not edit session data or model context. 扩展运行时不执行文件、网络、子进程、定时器或设置操作；它只返回规范化后的显示文本，不修改会话数据或模型上下文。

## License / 许可证

MIT
