// Application policy is intentionally separate from the OKF parsing rules.
export const DEMO_NOW = '2026-11-30T12:00:00Z';
const synonyms = {
  headphone: 'headphones',
  opened: 'open',
  opening: 'open',
  box: 'open',
  return: 'returns',
  returned: 'returns',
  refund: 'refunds',
  refunded: 'refunds',
  cancel: 'cancellation',
  cancelling: 'cancellation',
  cancelled: 'cancellation',
  shipping: 'delivery',
  ship: 'delivery',
  arrive: 'delivery',
  arrives: 'delivery',
  broken: 'faulty',
  damaged: 'faulty',
  defective: 'faulty',
  cost: 'charge',
  costs: 'charge',
  charges: 'charge',
  wrapping: 'gift',
  wrapped: 'gift',
};
const stop = new Set(
  'a an the is are can i my me to of for in on it and how what when do does will be after within have has with much long take get about you order policy days item offer'.split(
    ' ',
  ),
);
export function tokens(text) {
  return [
    ...new Set(
      (text.toLowerCase().match(/[a-z0-9]+/g) || []).filter((t) => !stop.has(t)).map((t) => synonyms[t] || t),
    ),
  ];
}
export function signals(doc, now = DEMO_NOW) {
  const generated = doc.generated?.at;
  const events = Array.isArray(doc.verified) ? doc.verified : doc.verified ? [doc.verified] : [];
  const current = events.filter(
    (e) =>
      e.by &&
      Number.isFinite(Date.parse(e.at)) &&
      (!generated || (Number.isFinite(Date.parse(generated)) && Date.parse(e.at) >= Date.parse(generated))),
  );
  const trust = current.some((e) => e.by.startsWith('human:'))
    ? 'human-reviewed'
    : current.length
      ? 'machine-confirmed'
      : 'unverified';
  const expiry = doc.stale_after;
  const freshness =
    expiry == null || expiry === ''
      ? 'unknown'
      : !Number.isFinite(Date.parse(expiry))
        ? 'malformed'
        : Date.parse(now) >= Date.parse(expiry)
          ? 'stale'
          : 'fresh';
  const status = doc.status ?? 'stable';
  const reasons = [];
  if (status !== 'stable')
    reasons.push(
      status === 'deprecated'
        ? 'Replaced by a newer policy'
        : status === 'draft'
          ? 'Draft: not an active policy'
          : 'Unknown lifecycle status',
    );
  if (freshness === 'stale') reasons.push('Review date has passed');
  if (freshness === 'malformed') reasons.push('Review date is malformed');
  // A deliberate local answering rule, not an OKF validity requirement.
  if (trust === 'unverified') reasons.push('No review of the current content');
  return { trust, freshness, status, eligible: reasons.length === 0, reasons };
}
export function retrieve(query, docs) {
  const q = tokens(query);
  if (!q.length) return [];
  return docs
    .map((doc) => {
      const words = tokens(doc.title + ' ' + doc.body);
      const matches = q.filter((t) => words.includes(t));
      return { doc, score: matches.length / q.length, matched: matches };
    })
    .filter((r) => r.score >= 0.6)
    .sort((a, b) => b.score - a.score || a.doc.id.localeCompare(b.doc.id))
    .slice(0, 5);
}
export function assess(candidates, docs, mode, now = DEMO_NOW) {
  const basic = mode === 'basic';
  const rows = candidates.map((candidate) =>
    checkCandidate(
      candidate,
      now,
      basic
        ? 'Text match; metadata ignored in this baseline'
        : 'Stable policy; current review; no overdue freshness date',
      basic,
    ),
  );
  if (basic) return rows;
  // Follow OKF superseded_by once. Relative paths are resolved within the bundle.
  for (const row of [...rows]) {
    if (row.doc.status !== 'deprecated' || !row.doc.superseded_by) continue;
    const path = row.doc.superseded_by.startsWith('/')
      ? row.doc.superseded_by.slice(1)
      : row.doc.path.slice(0, row.doc.path.lastIndexOf('/') + 1) + row.doc.superseded_by;
    const replacement = docs.find((d) => d.path === path);
    if (replacement && !rows.some((r) => r.doc.id === replacement.id)) {
      rows.push(
        checkCandidate(
          { doc: replacement, score: row.score, matched: [] },
          now,
          'Followed superseded_by to its current replacement',
        ),
      );
    }
  }
  return rows;
}
function checkCandidate(candidate, now, acceptedReason, ignoreMetadata = false) {
  const metadata = signals(candidate.doc, now);
  const accepted = ignoreMetadata || metadata.eligible;
  return {
    ...candidate,
    ...metadata,
    accepted,
    reason: accepted ? acceptedReason : metadata.reasons.join(' · '),
  };
}
export function selectEvidence(rows) {
  return rows.filter((row) => row.accepted).slice(0, 2);
}
export function compose(rows) {
  const selected = selectEvidence(rows);
  if (!selected.length)
    return {
      answer:
        'I don’t have enough current, reviewed evidence to answer this question. Please check with support.',
      citations: [],
      abstained: true,
    };
  return {
    answer: selected.map((r) => r.doc.body.split('\n\n')[0]).join('\n\n'),
    citations: selected.map((r) => r.doc.id),
    abstained: false,
  };
}
export function runDeterministic(query, docs, mode = 'okf', now = DEMO_NOW) {
  if (!['basic', 'okf'].includes(mode)) throw new Error('Unknown mode');
  if (typeof query !== 'string' || !query.trim() || query.length > 1000)
    throw new Error('Enter a question between 1 and 1,000 characters');
  const start = performance.now();
  const candidates = retrieve(query, docs);
  const evidence = assess(candidates, docs, mode, now);
  const result = compose(evidence);
  return {
    ...result,
    query,
    mode,
    evidence,
    elapsedMs: Math.round(performance.now() - start),
    steps: [
      { name: 'Retrieve', detail: `${candidates.length} text matches` },
      {
        name: 'Check sources',
        detail:
          mode === 'basic'
            ? 'Metadata checks disabled'
            : `${evidence.filter((r) => r.accepted).length} sources meet answering rules`,
      },
      {
        name: result.abstained ? 'Decline' : 'Compose',
        detail: result.abstained ? 'Insufficient eligible evidence' : 'Extract supporting passages',
      },
    ],
    engine: 'deterministic-extractive',
    now,
  };
}
