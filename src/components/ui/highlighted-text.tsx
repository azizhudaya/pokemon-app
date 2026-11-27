import type { MatchRange } from "@/lib/search/substring-match";

interface Props {
  text: string;
  ranges: MatchRange[];
}

export function HighlightedText({ text, ranges }: Props) {
  if (ranges.length === 0) return <>{text}</>;

  const { start, end } = ranges[0];
  return (
    <>
      {text.slice(0, start)}
      <mark className="bg-accent/20 text-accent font-bold not-italic">
        {text.slice(start, end)}
      </mark>
      {text.slice(end)}
    </>
  );
}
