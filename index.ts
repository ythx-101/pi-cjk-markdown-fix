import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

import { transformCjkMarkdown } from "./transform.ts";

export default function cjkMarkdownFix(pi: ExtensionAPI): void {
  pi.registerMarkdownTransformer(transformCjkMarkdown);
}
