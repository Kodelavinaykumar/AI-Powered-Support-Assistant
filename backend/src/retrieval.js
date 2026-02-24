import natural from "natural";

const STOPWORDS = new Set([
  "how",
  "what",
  "when",
  "where",
  "which",
  "can",
  "could",
  "should",
  "is",
  "are",
  "the",
  "a",
  "an",
  "and",
  "or",
  "to",
  "for",
  "of",
  "on",
  "in",
  "my",
  "your",
  "our",
  "user",
  "users",
  "do",
  "i"
]);

function normalize(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ");
}

function tokenize(text) {
  return normalize(text)
    .split(" ")
    .map((t) => t.trim())
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

export function findRelevantDocs(
  docs,
  query,
  { maxDocs = 3, minScore = 0.1, minOverlap = 1 } = {}
) {
  const tfidf = new natural.TfIdf();
  for (const d of docs) tfidf.addDocument(`${d.title}\n${d.content}`);

  const terms = tokenize(query);
  if (!terms.length) return [];

  const scored = docs.map((doc, idx) => {
    let score = 0;
    for (const term of terms) score += tfidf.tfidf(term, idx);
    const hay = normalize(`${doc.title} ${doc.content}`);
    const overlap = terms.filter((t) => hay.includes(t)).length;
    return { doc, score, overlap };
  });

  scored.sort((a, b) => (b.score - a.score) || (b.overlap - a.overlap));

  const picked = scored
    .filter((x) => x.score >= minScore && x.overlap >= minOverlap)
    .slice(0, maxDocs)
    .map((x) => x.doc);

  return picked;
}

