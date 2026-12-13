import { describe, expect, test } from 'vitest';
import { buildGraph, flatten, foldPlurals, KINDS, keyTerm, parseDoc, plain, termsOf } from '../src/journey.js';
import { EDIT, NESTED, NO_NETWORK, SYNC } from './page.js';

const [GIVEN, WHEN, THEN] = KINDS;
const SECOND = '0001.2';

describe('0002 Key Terms', () => {
  test('0002.1 each acceptance keeps its ID, name and steps, and a Removed item is no acceptance', () => {
    const doc = parseDoc(
      `${SYNC}3. Removed in 2026.11.26.0400: moved to another doc\n4. Third\n# 0009 Second heading\n`
    );
    expect(doc.id).toBe('0001');
    expect(doc.name).toBe('Sync');
    expect(doc.acceptances.map((a) => a.id)).toEqual(['0001.1', SECOND, '0001.4']);
    expect(doc.removed).toEqual([{ id: '0001.3', line: 14, reason: 'moved to another doc', since: '2026.11.26.0400' }]);
    expect(doc.acceptances[1]).toEqual({
      givens: [NO_NETWORK, 'a full disk'],
      id: SECOND,
      line: 9,
      name: 'Warns on a full disk',
      thens: ['the app warns'],
      whens: [EDIT],
    });
  });

  test('0002.5 front matter adds no acceptance and a doc with no heading is named by its path', () => {
    const nested = parseDoc(NESTED);
    expect(nested.acceptances.map((a) => [a.id, a.line])).toEqual([
      ['0001.1', 19],
      [SECOND, 23],
    ]);
    expect(parseDoc('## Requirements\n1. Before any heading\n')).toEqual({
      acceptances: [],
      id: null,
      name: null,
      removed: [],
    });
    const path = 'docs/requirements/0004-bare.md';
    const bare = { ...parseDoc('## Requirements\n1. Bare\n', path), path, url: 'u' };
    expect(bare.acceptances.map((a) => a.id)).toEqual(['0004.1']);
    expect(flatten([{ docs: [bare], repo: 'x' }])[0].doc).toBe(bare.path);
  });

  test('0002.2 a step drops its code spans and extra spaces', () => {
    expect(plain('Writer has `a, b`   and a disk')).toBe('Writer has and a disk');
    expect(plain('`only code`')).toBe('');
  });

  test('0002.3 Given and Then keep the first word left after filler words and pronouns', () => {
    expect(keyTerm("The owner's 3 repos", GIVEN)).toBe('owner');
    expect(keyTerm('I have two --dry-run flags', GIVEN)).toBe('dry-run');
    expect(keyTerm('it is saved locally', THEN)).toBe('saved');
    expect(keyTerm('it is the one', THEN)).toBeNull();
    expect(keyTerm("it doesn't crash", THEN)).toBe('not-crash');
    expect(keyTerm('it is not saved', THEN)).toBe('not-saved');
    expect(keyTerm('it won’t sync', THEN)).toBe('not-sync');
    expect(keyTerm("they can't sign in", THEN)).toBe('not-sign');
    expect(keyTerm("you're signed in", GIVEN)).toBe('signed');
    expect(termsOf([NO_NETWORK, 'a writer', 'it'], GIVEN)).toEqual(['writer']);
  });

  test('0002.4 When keeps its action verb past a leading "the noun"', () => {
    expect(keyTerm('the page reads it', WHEN)).toBe('reads');
    expect(keyTerm(EDIT, WHEN)).toBe('edit');
    expect(keyTerm('the build', WHEN)).toBe('build');
  });

  test('0002.6 a plural term joins its singular when both are seen, and stays as written alone', () => {
    const one = (givens, then) => ({ givens, thens: [then], whens: [EDIT] });
    const graph = buildGraph([
      one(['Writer', 'a box'], 'it syncs'),
      one(['Writers', 'boxes', 'a writer'], 'it is saved'),
      one(['Entries', 'guests'], 'it is not saved'),
      one(['Entry'], 'it syncs'),
    ]);
    const counts = Object.fromEntries([...graph.nodes.values()].map((n) => [n.key, n.acceptances]));
    expect(counts).toEqual({
      g_box: [0, 1],
      g_entry: [2, 3],
      g_guests: [2],
      g_writer: [0, 1],
      t_not_saved: [2],
      t_saved: [1],
      t_syncs: [0, 3],
      w_edit: [0, 1, 2, 3],
    });
    expect(graph.edges.get('g_writer>w_edit').weight).toBe(2);
    const root = 'prince';
    const chain = [...foldPlurals([root, 'princes', 'princess']).values()];
    expect(chain).toEqual([root, root]);
  });
});
