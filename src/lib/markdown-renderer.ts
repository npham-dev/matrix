import type { ASTNode } from "./markdown-parser";

// TODO: translate code into monospace characters
// https://github.com/nickustinov/even-g2-notes/blob/main/docs/display.md

// flashcard text renderer
// here we generate each side of the card and load it into an array
//
// TODO: a better way would probably be a progress index (less memory used)
export class MarkdownRenderer {
  public renderAll(nodes: ASTNode[]): string[] {
    const results: string[] = [];

    let sides = 0;
    this.traverse(nodes, (node) => {
      if (node.type === "separator" || node.type === "cloze") {
        sides += 1;
      }
    });

    // TODO: we could do this all in one pass
    // currently it's ass for performance
    for (let i = 0; i <= sides; i++) {
      results.push(this.render(nodes, i));
    }

    return results;
  }

  public render(nodes: ASTNode[], side: number = Infinity) {
    if (nodes.length === 0) {
      return "";
    }

    let currentSide = 0;

    const result: string[] = [];
    nodeRenderer: for (const node of nodes) {
      switch (node.type) {
        case "text":
          result.push(node.value);
          break;

        case "code_inline":
          result.push(`[${node.value}]`);
          break;

        case "code_block":
          const lastIdx = result.length - 1;
          if (lastIdx >= 0) {
            result[lastIdx] = result[lastIdx].trimEnd();
          }
          result.push("\n" + this.indent(node.value));
          break;

        // TODO render images and latex at some point
        // https://hub.evenrealities.com/docs/build/display
        case "link":
        case "image":
        case "latex_inline":
        case "latex_block":
          result.push(node.raw);
          break;

        case "separator":
          if (currentSide < side) {
            result.push(node.raw);
            currentSide += 1;
          } else {
            break nodeRenderer;
          }
          break;

        case "cloze":
          const clozeChildren = this.render(node.children);
          if (currentSide < side) {
            result.push(clozeChildren);
            currentSide += 1;
          } else {
            const previewLength = Math.max(Math.floor(clozeChildren.length / 2), 2);
            result.push(this.repeatChars("█", previewLength));
          }
          break;
      }
    }

    return result.join(" ");
  }

  private indent(text: string) {
    return text
      .split("\n")
      .map((line) => `[ ${line}`)
      .join("\n");
  }

  private repeatChars(char: string, length: number) {
    return new Array(length).fill(char).join("");
  }

  /**
   * Walks the AST and triggers a callback on every node
   */
  private traverse(nodes: ASTNode[], callback: (node: ASTNode) => void) {
    for (const node of nodes) {
      callback(node);
      if ("children" in node) {
        this.traverse(node.children, callback);
      }
    }
  }
}
