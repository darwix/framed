import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import { generateCollage } from '../lib/collage';

async function makeSolidJpeg(hex: string): Promise<Buffer> {
  return sharp({
    create: { width: 200, height: 200, channels: 3, background: hex },
  })
    .jpeg()
    .toBuffer();
}

describe('generateCollage', () => {
  it('composites images into a grid image sized to tileSize * grid dimensions', async () => {
    const images = await Promise.all([
      makeSolidJpeg('#ff0000'),
      makeSolidJpeg('#00ff00'),
      makeSolidJpeg('#0000ff'),
      makeSolidJpeg('#ffff00'),
    ]);
    const collage = await generateCollage(images, 100);
    const metadata = await sharp(collage).metadata();
    // 4 photos -> computeGrid(4) = {cols: 2, rows: 2} -> 200x200 at tileSize 100
    expect(metadata.width).toBe(200);
    expect(metadata.height).toBe(200);
    expect(metadata.format).toBe('jpeg');
  });

  it('produces a valid image for a single photo', async () => {
    const collage = await generateCollage(
      [await makeSolidJpeg('#123456')],
      100,
    );
    const metadata = await sharp(collage).metadata();
    expect(metadata.width).toBe(100);
    expect(metadata.height).toBe(100);
  });
});
