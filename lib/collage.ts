import sharp from 'sharp';
import { computeGrid } from './grid-layout';

const STAGE_BACKGROUND = '#100e12';
const FRAME_COLOR = '#fbf8f2';

export async function generateCollage(
  imageBuffers: Buffer[],
  tileSize = 300,
): Promise<Buffer> {
  const { cols, rows } = computeGrid(imageBuffers.length);
  const width = cols * tileSize;
  const height = rows * tileSize;

  const framePad = Math.round(tileSize * 0.07);
  const innerSize = tileSize - framePad * 2;

  const tiles = await Promise.all(
    imageBuffers.slice(0, cols * rows).map(async (buf, i) => {
      const photo = await sharp(buf)
        .resize(innerSize, innerSize, { fit: 'cover' })
        .png()
        .toBuffer();

      const framed = await sharp({
        create: {
          width: tileSize,
          height: tileSize,
          channels: 3,
          background: FRAME_COLOR,
        },
      })
        .composite([{ input: photo, left: framePad, top: framePad }])
        .png()
        .toBuffer();

      return {
        input: framed,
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
      background: STAGE_BACKGROUND,
    },
  })
    .composite(tiles)
    .jpeg({ quality: 85 })
    .toBuffer();
}
