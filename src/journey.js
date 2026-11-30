// The journey core parses requirement docs, builds the term graph and its Mermaid text, and fetches docs.
// It touches no DOM, so the page and the tests share it unchanged.

export const ORG = 'may-journal';
export const API = 'https://api.github.com';

const HEADING = /^#\s+(\d{4})\s+(.+?)\s*$/;
const SECTION = /^##\s+(.+?)\s*$/;
const ITEM = /^(\s*)(\d+)\.\s+(.+?)\s*$/;
const STEP = /^(GIVEN|WHEN|THEN)\s+(.+)$/;
const REMOVED = /^Removed in (\d{4}\.\d{2}\.\d{2}\.\d{4}): (.+)$/;
const PATH_ID = /(?:^|\/)(\d{4})-[^/]*$/;

export const KINDS = ['given', 'when', 'then'];
const [GIVEN, WHEN, THEN] = KINDS;

// Kinds of FetchError: a rejected token, a used-up rate limit, any other answer.
export const ERROR = { HTTP: 'http', RATE: 'rate', TOKEN: 'token' };

/**
 * Parses one requirement doc into its ID, name, acceptances and removed items.
 * An acceptance is a top-level numbered item under "## Requirements", and the
 * doc number plus its item number make its ID.
 */
export function parseDoc(markdown, path = '') {
  const doc = { acceptances: [], id: path.match(PATH_ID)?.[1] ?? null, name: null, removed: [] };
  let current = null;
  let inRequirements = false;
  markdown.split(/\r?\n/).forEach((line, index) => {
    const heading = !doc.name && line.match(HEADING);
    if (heading) {
      doc.id = heading[1];
      doc.name = heading[2];
      return;
    }
    const section = line.match(SECTION);
    if (section) {
      inRequirements = section[1] === 'Requirements';
      current = null;
      return;
    }
    const item = inRequirements && doc.id && line.match(ITEM);
    if (!item) return;
    const [, indent, number, text] = item;
    if (!indent) {
      const id = `${doc.id}.${number}`;
      const removed = text.match(REMOVED);
      current = null;
      if (removed) {
        doc.removed.push({ id, line: index + 1, reason: removed[2], since: removed[1] });
        return;
      }
      current = { givens: [], id, line: index + 1, name: text, thens: [], whens: [] };
      doc.acceptances.push(current);
      return;
    }
    const step = current && text.match(STEP);
    if (step) current[`${step[1].toLowerCase()}s`].push(step[2]);
  });
  return doc;
}

/**
 * Drops code spans and extra spaces from one step.
 */
export function plain(text) {
  return text
    .replace(/`[^`]*`/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const DETERMINERS = new Set(
  'a an the this that these those each every any all some no my our your his her its their another other'.split(' ')
);
const FILLER = new Set([
  ...DETERMINERS,
  ...'i me we us you he him she it they them there here'.split(' '),
  ...'is are was were be been being am do does did has have had can could will would should may might must'.split(' '),
  ...'also still just only then now not already again'.split(' '),
  ...'or nor but yet either neither both while whether'.split(' '),
  ...'one two three four five six seven eight nine ten first second third last next'.split(' '),
  ...'many much more most few fewer less least several such same own none'.split(' '),
  ...'of to in on at for with from by into onto as if so'.split(' '),
]);

/**
 * Lowercases a clause part into plain words, without possessives or numbers.
 */
export function words(part) {
  return part
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\b(?:won|can)'t\b/g, (word) => `${word[0] === 'w' ? 'will' : 'can'} not`)
    .replace(/n't\b/g, ' not')
    .replace(/'\w+\b/g, '')
    .replace(/[^a-z0-9-]+/g, ' ')
    .split(' ')
    .map((word) => word.replace(/^-+|-+$/g, ''))
    .filter((word) => word && !/^\d+$/.test(word));
}

/**
 * Reduces one clause part to its key term. Given and Then keep the first word
 * left after filler and pronouns; When skips a leading "the noun" to its verb.
 * A "not" before the term keeps the meaning, as not-<term>.
 */
export function keyTerm(part, kind) {
  const all = words(part);
  const kept = all.filter((word) => !FILLER.has(word));
  const term = kind === WHEN && DETERMINERS.has(all[0]) && kept.length > 1 ? kept[1] : kept[0];
  if (!term) return null;
  return all.slice(0, all.indexOf(term)).includes('not') ? `not-${term}` : term;
}

/**
 * Key terms of every step of one kind, without repeats.
 */
export function termsOf(steps, kind) {
  const terms = new Set();
  for (const step of steps) {
    const term = keyTerm(plain(step), kind);
    if (term) terms.add(term);
  }
  return [...terms];
}

/**
 * Maps each plural term to its singular when both are among `terms`: the
 * singular plus s or es, or its y swapped for ies. A chain folds to its root. A plural seen alone has no
 * entry, so no word list is needed and lone words such as "passes" stay.
 */
export function foldPlurals(terms) {
  const seen = new Set(terms);
  const folds = new Map();
  for (const term of seen) {
    for (const plural of [`${term}s`, `${term}es`, term.replace(/y$/, 'ies')]) {
      if (plural !== term && seen.has(plural)) folds.set(plural, term);
    }
  }
  // A singular is shorter than its plural, so following a chain to its root always ends.
  for (const [plural, term] of folds) {
    let root = term;
    while (folds.has(root)) root = folds.get(root);
    folds.set(plural, root);
  }
  return folds;
}

/**
 * Builds the term graph. A node is a kind and term with the acceptances
 * behind it; edges run Given to When to Then, weighted by acceptance count.
 * A plural term joins its singular of the same kind, counted once.
 */
export function buildGraph(acceptances) {
  const nodes = new Map();
  const edges = new Map();
  const node = (kind, term, index) => {
    const key = `${kind[0]}_${term.replace(/-/g, '_')}`;
    const entry = nodes.get(key) ?? { acceptances: [], count: 0, key, kind, term };
    nodes.set(key, entry);
    entry.count += 1;
    entry.acceptances.push(index);
    return key;
  };
  const link = (from, to, index) => {
    const key = `${from}>${to}`;
    const edge = edges.get(key) ?? { acceptances: [], from, to, weight: 0 };
    edges.set(key, edge);
    edge.weight += 1;
    edge.acceptances.push(index);
  };
  const termed = acceptances.map((acceptance) => KINDS.map((kind) => termsOf(acceptance[`${kind}s`], kind)));
  const folds = KINDS.map((_, k) => foldPlurals(termed.flatMap((terms) => terms[k])));
  termed.forEach((kinds, index) => {
    const [given, when, then] = kinds.map((terms, k) =>
      [...new Set(terms.map((term) => folds[k].get(term) ?? term))].map((term) => node(KINDS[k], term, index))
    );
    for (const g of given) for (const w of when) link(g, w, index);
    for (const w of when) for (const t of then) link(w, t, index);
  });
  return { edges, nodes };
}

// Mermaid shapes by kind: Given rounded, When hexagon, Then box. A Map, since
// an object with a `then` key would read as a promise.
const SHAPES = new Map([
  [GIVEN, (label) => `("${label}")`],
  [WHEN, (label) => `{{"${label}"}}`],
  [THEN, (label) => `["${label}"]`],
]);
const byKind = (a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind);
const byCount = (a, b) => b.count - a.count || byKind(a, b) || a.term.localeCompare(b.term);

/**
 * Picks what to draw: nodes with at least `min` acceptances, the `cap`
 * largest of them, and the edges between them carrying at least `min`.
 */
export function selectGraph(graph, { cap, min }) {
  const nodes = [...graph.nodes.values()]
    .filter((n) => n.count >= min)
    .sort(byCount)
    .slice(0, cap);
  const kept = new Set(nodes.map((n) => n.key));
  const edges = [...graph.edges.values()]
    .filter((e) => e.weight >= min && kept.has(e.from) && kept.has(e.to))
    .sort((a, b) => b.weight - a.weight || a.from.localeCompare(b.from) || a.to.localeCompare(b.to));
  return { edges, nodes };
}

/**
 * Writes deterministic Mermaid flowchart text, left to right, with edge
 * widths scaled to their weight. An edge `marked` picks strokes in `color`.
 */
export function toMermaid({ edges, nodes }, { color = '', marked = () => false } = {}) {
  const lines = ['flowchart LR'];
  for (const n of [...nodes].sort((a, b) => byKind(a, b) || byCount(a, b))) {
    lines.push(`  ${n.key}${SHAPES.get(n.kind)?.(`${n.term} · ${n.count}`)}:::${n.kind}`);
  }
  const top = Math.max(1, ...edges.map((e) => e.weight));
  edges.forEach((e, i) => {
    lines.push(`  ${e.from} -->|${e.weight}| ${e.to}`);
    const stroke = marked(e) ? `,stroke:${color}` : '';
    lines.push(`  linkStyle ${i} stroke-width:${(1 + (4 * e.weight) / top).toFixed(1)}px${stroke}`);
  });
  return `${lines.join('\n')}\n`;
}

/** An error from GitHub, with its kind and, for a rate limit, its reset. */
export class FetchError extends Error {
  constructor(kind, message, reset) {
    super(message);
    this.kind = kind;
    this.reset = reset;
  }
}

/**
 * Turns a failed response into a bad-token, rate-limit or plain error. A
 * secondary limit sends Retry-After instead of a used-up remaining count.
 */
export function responseError(status, headers) {
  if (status === 401) return new FetchError(ERROR.TOKEN, 'GitHub rejected the token. It may be wrong or expired.');
  const retry = Number(headers.get('retry-after'));
  if (headers.get('x-ratelimit-remaining') !== '0' && !(retry > 0)) {
    return new FetchError(ERROR.HTTP, `GitHub answered ${status}.`);
  }
  const reset = retry > 0 ? Math.ceil(Date.now() / 1000) + retry : Number(headers.get('x-ratelimit-reset'));
  const when = new Date(reset * 1000).toLocaleTimeString();
  return new FetchError(ERROR.RATE, `GitHub's rate limit is used up. It resets at ${when}.`, reset);
}

/**
 * Decodes the contents API's base64 into UTF-8 text.
 */
export function decodeBase64(content) {
  const bytes = Uint8Array.from(atob(content.replace(/\s/g, '')), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/**
 * A gate that lets at most `limit` calls run at once, however they nest.
 * After `halt(error)`, waiting calls reject with that error and never run.
 */
export function gate(limit) {
  let running = 0;
  const waiting = [];
  let halted = null;
  /**
   * Runs `fn` once a slot is free.
   */
  const run = async (fn) => {
    if (running >= limit) await new Promise((resolve) => waiting.push(() => resolve(undefined)));
    if (halted) throw halted;
    running += 1;
    try {
      return await fn();
    } finally {
      running -= 1;
      waiting.shift()?.();
    }
  };
  const halt = (error) => {
    halted = error;
  };
  return { halt, run };
}

/**
 * A GitHub REST reader for one token. Each answer reports its rate headers.
 */
export function makeClient({ fetchImpl, onRate, token }) {
  return async (url, allow404 = false) => {
    const response = await fetchImpl(url, {
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` },
    });
    const header = (name) => Number(response.headers.get(`x-ratelimit-${name}`));
    onRate({ limit: header('limit'), remaining: header('remaining'), reset: header('reset') });
    if (allow404 && response.status === 404) return null;
    if (!response.ok) throw responseError(response.status, response.headers);
    return response.json();
  };
}

/**
 * Fetches every unarchived org repo's docs/requirements/*.md. A bad token or
 * a rate limit stops the run; any other failure stays with its repo.
 */
export async function fetchJourney({ get, limit }) {
  const repos = [];
  for (let page = 1; ; page++) {
    const batch = await get(`${API}/orgs/${ORG}/repos?type=all&per_page=100&page=${page}`);
    repos.push(...batch.filter((r) => !r.archived));
    if (batch.length < 100) break;
  }
  repos.sort((a, b) => a.name.localeCompare(b.name));
  const { halt, run } = gate(limit);
  const limited = (url, allow404 = false) => run(() => get(url, allow404));
  const load = async (repo) => {
    try {
      const listing = await limited(`${API}/repos/${ORG}/${repo.name}/contents/docs/requirements`, true);
      if (!listing) return { docs: [], repo: repo.name };
      const files = listing.filter((f) => f.type === 'file' && f.name.endsWith('.md'));
      const docs = await Promise.all(
        files.map(async (file) => {
          const body = await limited(file.url);
          return { path: file.path, url: file.html_url, ...parseDoc(decodeBase64(body.content), file.path) };
        })
      );
      return { docs, repo: repo.name };
    } catch (error) {
      const failure = error;
      if (failure.kind === ERROR.TOKEN || failure.kind === ERROR.RATE) {
        halt(failure);
        throw failure;
      }
      return { docs: [], error: failure.message, repo: repo.name };
    }
  };
  return Promise.all(repos.map(load));
}

/**
 * Builds a GitHub code search for an acceptance ID outside the requirement docs.
 * It finds the one test named for the ID without spending the viewer's API budget.
 */
export function testSearch(repo, id) {
  const query = `repo:${ORG}/${repo} "${id}" -path:docs/requirements`;
  return `https://github.com/search?type=code&q=${encodeURIComponent(query)}`;
}

/**
 * Flattens fetched docs into acceptances that carry their repo and links.
 */
export function flatten(results) {
  const out = [];
  for (const result of results) {
    for (const doc of result.docs) {
      for (const acceptance of doc.acceptances) {
        out.push({
          ...acceptance,
          doc: doc.id && doc.name ? `${doc.id} ${doc.name}` : doc.path,
          repo: result.repo,
          test: testSearch(result.repo, acceptance.id),
          url: `${doc.url}?plain=1#L${acceptance.line}`,
        });
      }
    }
  }
  return out;
}

// An acceptance belongs to an actor group when one of its Given key terms is in that group's list.
// For app users, a Given spoken as "I", "you" or "we" also counts, as requirement docs write that way.
export const GROUP = { both: 'both', developers: 'developers', users: 'users' };
export const GROUP_TERMS = {
  [GROUP.developers]: new Set('agent app contributor designer developer maintainer owner plugin'.split(' ')),
  [GROUP.users]: new Set('friend guest host member participant reader user viewer visitor writer'.split(' ')),
};
const SPEAKER = /^(i|you|we)\b/i;

/**
 * The actor groups an acceptance belongs to, from its Given clauses.
 */
export function groupsOf({ givens }) {
  const groups = new Set();
  const terms = termsOf(givens, GIVEN);
  for (const [group, list] of Object.entries(GROUP_TERMS)) {
    if (terms.some((term) => list.has(term))) groups.add(group);
  }
  if (givens.some((given) => SPEAKER.test(given))) groups.add(GROUP.users);
  return groups;
}
