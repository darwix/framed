import { describe, it, expect } from 'vitest';
import { generateSlug } from '../lib/slug';

describe('generateSlug', () => {
  it('lowercases, hyphenates, and appends a short random suffix', () => {
    const slug = generateSlug('Amir & Dea Wedding!');
    expect(slug).toMatch(/^amir-dea-wedding-[a-z0-9]{6}$/);
  });

  it('collapses repeated non-alphanumeric characters', () => {
    const slug = generateSlug('  Hello   World  ');
    expect(slug).toMatch(/^hello-world-[a-z0-9]{6}$/);
  });
});
