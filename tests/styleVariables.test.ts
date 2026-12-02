import { beforeAll, describe, expect, it } from 'vitest';

/* A rule that asks for a custom property nobody defined is dropped by the
 * browser without a word, and the element takes its parent's colour. Three
 * rules asked for `--fg` (the text colour is `--text`) until 2026-12-02:
 * the Surface wind card's "Observed" label was the line's grey where the
 * rule meant the text colour, and nothing failed. This reads the
 * stylesheet, which is the thing under test, and holds every name it uses
 * to one it defines. A property set from a component's `style` would be
 * defined there and not here; there is none today, and one that arrives
 * is named in SET_FROM_CODE with the file that sets it.
 *
 * Read from disk, as tests/sunArc.test.ts reads it: Vitest hands a
 * stylesheet imported with `?raw` back empty, and on an empty sheet the
 * first test below passes whatever the file says (found by breaking it). */
const SET_FROM_CODE: readonly string[] = [];

const usedIn = (text: string): string[] => [...new Set([...text.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]!))].sort();
const definedIn = (text: string): Set<string> => new Set([...text.matchAll(/(?:^|[;{\s])(--[\w-]+)\s*:/g)].map((m) => m[1]!));

describe('the stylesheet’s custom properties', () => {
  let css = '';
  beforeAll(async () => {
    const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as { readFileSync: (p: string, e: string) => string };
    css = fs.readFileSync(decodeURIComponent(new URL('../src/styles/app.css', import.meta.url).pathname), 'utf8');
  });

  it('uses none it does not define', () => {
    const defined = definedIn(css);
    // The sheet was read: it defines the text colour and uses it.
    expect(defined.has('--text')).toBe(true);
    expect(usedIn(css)).toContain('--text');
    expect(usedIn(css).filter((name) => !defined.has(name) && !SET_FROM_CODE.includes(name))).toEqual([]);
  });

  it('finds an undefined name when there is one', () => {
    // The check itself, on a sheet with the fault it is for.
    const faulty = ':root { --text: #fff; } .a { color: var(--fg); } .b { color: var( --text ); }';
    expect(usedIn(faulty).filter((name) => !definedIn(faulty).has(name))).toEqual(['--fg']);
  });
});
