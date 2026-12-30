/** The decisions a page implements, shown under the page title. */
export function decisions(ids: string[]) {
  return <span className="font-mono text-micro">Decisions: {ids.join(' · ')}</span>;
}
