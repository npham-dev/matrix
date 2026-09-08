import type { Root, Parent, PhrasingContent, Text } from "mdast";
import type { Plugin } from "unified";
import { visit } from "unist-util-visit";

export const TAG_CLASS_NAME = "tag";

// Matches #tag, #tag-name, #tag_123, but ignores `# text` (headings)
const TAG_REGEX = /(?:^|\s)(#([a-zA-Z0-9_-]+))/g;

export const remarkTag: Plugin<[], Root> = () => {
  return (tree: Root) => {
    visit(tree, "text", (node: Text, index, parent) => {
      if (!parent || index === undefined) return;

      const text = node.value;
      const newChildren: PhrasingContent[] = [];
      let lastIndex = 0;
      let match: RegExpExecArray | null;

      TAG_REGEX.lastIndex = 0; // Reset stateful regex

      while ((match = TAG_REGEX.exec(text)) !== null) {
        const fullMatch = match[0]; // e.g., " #text" or "#text"
        const tagWithHash = match[1]; // e.g., "#text"

        // Calculate leading space offset
        const matchIndex = match.index + (fullMatch.length - tagWithHash.length);

        // Push text before the tag
        if (matchIndex > lastIndex) {
          newChildren.push({
            type: "text",
            value: text.slice(lastIndex, matchIndex),
          });
        }

        // Push formatted tag node
        newChildren.push({
          type: "span" as any,
          data: {
            hName: "span",
            hProperties: { className: TAG_CLASS_NAME },
          },
          children: [{ type: "text", value: tagWithHash }],
        } as any);

        lastIndex = match.index + fullMatch.length;
      }

      // If no tags were found, leave the node untouched
      if (newChildren.length === 0) return;

      // Push remaining trailing text
      if (lastIndex < text.length) {
        newChildren.push({
          type: "text",
          value: text.slice(lastIndex),
        });
      }

      // Replace original text node with updated child list
      (parent as Parent).children.splice(index, 1, ...newChildren);
    });
  };
};
