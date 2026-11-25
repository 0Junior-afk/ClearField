import React from "react";

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function MarkdownView({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listType: "ul" | "ol" | null = null;

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0 || !listType) return;
    if (listType === "ul") {
      elements.push(
        <ul key={`${keyPrefix}-ul`} className="space-y-1.5 pl-5 list-disc text-slate-700 text-sm leading-relaxed">
          {listItems.map((item, i) => (
            <li key={i}>{renderInlineBold(item)}</li>
          ))}
        </ul>
      );
    } else {
      elements.push(
        <ol key={`${keyPrefix}-ol`} className="space-y-1.5 pl-5 list-decimal text-slate-700 text-sm leading-relaxed">
          {listItems.map((item, i) => (
            <li key={i}>{renderInlineBold(item)}</li>
          ))}
        </ol>
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`empty-${index}`);
      return;
    }

    if (line.startsWith("### ") || line.startsWith("## ") || line.startsWith("# ")) {
      flushList(`h-${index}`);
      const clean = line.replace(/^#{1,3}\s+/, "");
      elements.push(
        <h4
          key={`h-${index}`}
          className="font-display text-sm font-semibold text-slate-900 pt-2 first:pt-0"
        >
          {clean}
        </h4>
      );
      return;
    }

    if (/^[-*•]\s+/.test(line)) {
      if (listType !== "ul") flushList(`switch-ul-${index}`);
      listType = "ul";
      listItems.push(line.replace(/^[-*•]\s+/, ""));
      return;
    }

    if (/^\d+\.\s+/.test(line)) {
      if (listType !== "ol") flushList(`switch-ol-${index}`);
      listType = "ol";
      listItems.push(line.replace(/^\d+\.\s+/, ""));
      return;
    }

    flushList(`p-${index}`);
    elements.push(
      <p key={`p-${index}`} className="text-sm text-slate-700 leading-relaxed">
        {renderInlineBold(line)}
      </p>
    );
  });

  flushList("end");

  return <div className="space-y-2.5">{elements}</div>;
}
