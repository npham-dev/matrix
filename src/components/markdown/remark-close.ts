import type { Root, Parent, PhrasingContent } from "mdast";
import type { Plugin } from "unified";
import { visit } from "unist-util-visit";

export const SPOILER_CLASS_NAME = "spoiler";

// Matches {{ or {{1:: or {{c1::
const CLOZE_START_REGEX = /\{\{(?:(?:c?\d+)::)?/;
const CLOZE_END = "}}";

export const remarkCloze: Plugin<[], Root> = () => {
  return (tree: Root) => {
    visit(tree, (node) => {
      if (!("children" in node) || !Array.isArray(node.children)) return;

      const parent = node as Parent;
      const children = parent.children as PhrasingContent[];
      const newChildren: PhrasingContent[] = [];

      let inCloze = false;
      let clozeBuffer: PhrasingContent[] = [];

      for (let i = 0; i < children.length; i++) {
        const child = children[i];

        if (child.type !== "text") {
          if (inCloze) {
            clozeBuffer.push(child);
          } else {
            newChildren.push(child);
          }
          continue;
        }

        let text = child.value;

        while (text.length > 0) {
          if (!inCloze) {
            const match = CLOZE_START_REGEX.exec(text);
            if (match) {
              const prefix = text.slice(0, match.index);
              if (prefix) newChildren.push({ type: "text", value: prefix });

              inCloze = true;
              // Slices past the entire match (e.g., {{, {{1::, or {{c1::)
              text = text.slice(match.index + match[0].length);
            } else {
              newChildren.push({ type: "text", value: text });
              text = "";
            }
          } else {
            const endIdx = text.indexOf(CLOZE_END);
            if (endIdx !== -1) {
              const insideText = text.slice(0, endIdx);
              if (insideText) clozeBuffer.push({ type: "text", value: insideText });

              // Wrap accumulated buffer into a span
              newChildren.push({
                type: "span" as any,
                data: {
                  hName: "span",
                  hProperties: { className: SPOILER_CLASS_NAME },
                },
                children: clozeBuffer,
              } as any);

              clozeBuffer = [];
              inCloze = false;
              text = text.slice(endIdx + CLOZE_END.length);
            } else {
              clozeBuffer.push({ type: "text", value: text });
              text = "";
            }
          }
        }
      }

      // Flush unclosed cloze syntax gracefully
      if (clozeBuffer.length > 0) {
        newChildren.push(...clozeBuffer);
      }

      parent.children = newChildren;
    });
  };
};
