import React from "react";
import katex from "katex";

export const KatexMath = ({
  latex,
  isBlock,
}: {
  latex: string;
  isBlock: boolean;
}) => {
  let html: string;
  try {
    html = katex.renderToString(latex, {
      displayMode: isBlock,
      throwOnError: true,
      trust: false,
      maxSize: 20,
    });
  } catch {
    return <span className="font-mono text-sm">{latex}</span>;
  }

  // Display equations can also occur inside a Markdown paragraph.
  return React.createElement("span", {
    className: isBlock ? "math-block" : "math-inline",
    dangerouslySetInnerHTML: { __html: html },
  });
};
