export interface MatchRange {
  start: number;
  end: number;
}

export interface MatchResult {
  matches: boolean;
  ranges: MatchRange[];
}

export function substringMatch(label: string, query: string): MatchResult {
  if (!query) return { matches: true, ranges: [] };
  const lowerLabel = label.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const idx = lowerLabel.indexOf(lowerQuery);
  if (idx === -1) return { matches: false, ranges: [] };
  return { matches: true, ranges: [{ start: idx, end: idx + lowerQuery.length }] };
}
