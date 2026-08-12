const PHOTO_CAP = 100;

export function computeGrid(photoCount: number): {
  cols: number;
  rows: number;
} {
  if (photoCount <= 0) return { cols: 0, rows: 0 };
  const capped = Math.min(photoCount, PHOTO_CAP);
  const cols = Math.ceil(Math.sqrt(capped));
  const rows = Math.ceil(capped / cols);
  return { cols, rows };
}
