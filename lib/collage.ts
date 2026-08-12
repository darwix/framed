import sharp from 'sharp';
import { computeGrid } from './grid-layout';

export async function generateCollage(
  imageBuffers: Buffer[],
  tileSize = 300,
): Promise<Buffer> {
  const { cols, rows } = computeGrid(imageBuffers.length);
  const width = cols * tileSize;
  const height = rows * tileSize;

  const tiles = await Promise.all(
    imageBuffers.slice(0, cols * rows).map(async (buf, i) => {
      const resized = await sharp(buf)
        .resize(tileSize, tileSize, { fit: 'cover' })
        .toBuffer();
      return {
        input: resized,
        left: (i % cols) * tileSize,
        top: Math.floor(i / cols) * tileSize,
      };
    }),
  );

  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: '#000000',
    },
  })
    .composite(tiles)
    .jpeg({ quality: 85 })
    .toBuffer();
}
