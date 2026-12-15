import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import "katex/dist/katex.min.css";
import { mathDelimiters } from "./mathDelimiters";

/** Shows the AI's Markdown and formulas. react-markdown never renders raw HTML, so the text cannot inject any. */
export function Answer({ text }: { text: string }) {
  return (
    <div className="space-y-2.5 [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_code]:rounded [&_code]:bg-bg2 [&_code]:px-1 [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-bg2 [&_pre]:p-3 [&_pre]:text-sm [&_ul]:list-disc [&_ul]:pl-5">
      <Markdown
        // a lone $ stays a dollar sign
        remarkPlugins={[[remarkMath, { singleDollarTextMath: false }]]}
        rehypePlugins={[rehypeKatex]}
        components={{
          // pictures from a model would be loaded from unknown sites
          img: () => null,
          a: ({ children, href }) => (
            <a href={href} target="_blank" rel="noreferrer noopener" className="text-pri underline">
              {children}
            </a>
          ),
        }}
      >
        {mathDelimiters(text)}
      </Markdown>
    </div>
  );
}
