/** Data-agnostic smart search: each app registers documents from its own records. */

export interface SearchDoc {
  id: string;
  kind: string;
  title: string;
  subtitle?: string;
  /** Extra text matched but not shown. */
  keywords?: string;
  href: string;
  context?: string;
}

export interface SearchHit extends SearchDoc {
  score: number;
}

function norm(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
}

export function search(docs: SearchDoc[], query: string, limit = 8): SearchHit[] {
  const q = norm(query).trim();
  if (!q) return [];
  const terms = q.split(/\s+/);
  const hits: SearchHit[] = [];
  for (const d of docs) {
    const title = norm(d.title);
    const hay = `${title} ${norm(d.subtitle ?? '')} ${norm(d.keywords ?? '')} ${norm(d.kind)}`;
    if (!terms.every((t) => hay.includes(t))) continue;
    let score = 0;
    if (title === q) score += 100;
    if (title.startsWith(q)) score += 50;
    for (const t of terms) {
      if (title.split(/\s+/).some((w) => w.startsWith(t))) score += 10;
      else if (title.includes(t)) score += 5;
      else score += 1;
    }
    hits.push({ ...d, score });
  }
  return hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit);
}
