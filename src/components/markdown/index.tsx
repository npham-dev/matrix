import { View, Icon, Separator } from "@koide-labs/ui";
import MarkdownRoot from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "../../lib/cn";
import { remarkCloze, SPOILER_CLASS_NAME } from "./remark-close";
import { remarkTag, TAG_CLASS_NAME } from "./remark-tag";

export function Markdown(props: { content: string }) {
  return (
    <MarkdownRoot
      remarkPlugins={[remarkCloze, remarkTag, remarkGfm]}
      components={{
        span: ({ node, className, children, ...props }) => {
          switch (className) {
            case SPOILER_CLASS_NAME:
              return (
                <span
                  className={cn(className, "bg-surface-interactive-background-active")}
                  {...props}
                >
                  {children}
                </span>
              );
            case TAG_CLASS_NAME:
              return null;
          }

          return (
            <span className={className} {...props}>
              {children}
            </span>
          );
        },
        img: ({ src, alt }) => {
          return (
            <View
              interactive="fill"
              className="flex-row items-center gap-2 px-2 select-none"
              data-disabled
            >
              <Icon name="image-line" />
              {alt || src}
            </View>
          );
        },
        code: ({ node, className, ...props }) => (
          <code {...props} className={cn("text-green-stronger")} />
        ),
        ol: ({ children }) => <ol className="my-1 list-decimal pl-6">{children}</ol>,
        ul: ({ children }) => <ul className="my-1 list-disc pl-6">{children}</ul>,
        hr: () => <Separator className="my-2" />,
      }}
    >
      {props.content.replace(/([^\n])\n---(?=\s*(\n|$))/g, "$1\n\n---")}
    </MarkdownRoot>
  );
}
