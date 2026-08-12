import { describe, it, expect } from 'vitest';
import { computeGrid } from '../lib/grid-layout';

describe('computeGrid', () => {
  it('returns a 1x1 grid for a single photo', () => {
    expect(computeGrid(1)).toEqual({ cols: 1, rows: 1 });
  });

  it('returns a square-ish grid for a perfect square count', () => {
    expect(computeGrid(9)).toEqual({ cols: 3, rows: 3 });
  });

  it('rounds up rows when count is not a perfect square', () => {
    expect(computeGrid(10)).toEqual({ cols: 4, rows: 3 });
  });

  it('caps at 100 photos worth of grid (10x10) for counts above the cap', () => {
    expect(computeGrid(150)).toEqual({ cols: 10, rows: 10 });
  });

  it('returns a 0x0 grid for zero photos', () => {
    expect(computeGrid(0)).toEqual({ cols: 0, rows: 0 });
  });
});
