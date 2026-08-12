import sharp from 'sharp';
import { computeGrid } from './grid-layout';

const FRAME_COLOR = '#fbf8f2';
const CAPTION_COLOR = '#6b6455';
const FRAME_PAD = 28;
const CAPTION_HEIGHT = 70;

export async function generateCollage(
  imageBuffers: Buffer[],
  tileSize = 300,
): Promise<Buffer> {
  const { cols, rows } = computeGrid(imageBuffers.length);
  const gridWidth = cols * tileSize;
  const gridHeight = rows * tileSize;

  const tiles = await Promise.all(
    imageBuffers.slice(0, cols * rows).map(async (buf, i) => {
      const resized = await sharp(buf)
        .resize(tileSize, tileSize, { fit: 'cover' })
        .png()
        .toBuffer();
      return {
        input: resized,
        left: (i % cols) * tileSize,
        top: Math.floor(i / cols) * tileSize,
      };
    }),
  );

  const grid = await sharp({
    create: {
      width: gridWidth,
      height: gridHeight,
      channels: 3,
      background: FRAME_COLOR,
    },
  })
    .composite(tiles)
    .png()
    .toBuffer();

  const cardWidth = gridWidth + FRAME_PAD * 2;
  const cardHeight = gridHeight + FRAME_PAD * 2 + CAPTION_HEIGHT;

  const captionSvg = `
    <svg width="${cardWidth}" height="${CAPTION_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <text
        x="50%"
        y="50%"
        text-anchor="middle"
        dominant-baseline="middle"
        font-family="sans-serif"
        font-weight="700"
        font-size="20"
        letter-spacing="4"
        fill="${CAPTION_COLOR}"
      >THE ROOM, DEVELOPED</text>
    </svg>
  `;

  return sharp({
    create: {
      width: cardWidth,
      height: cardHeight,
      channels: 3,
      background: FRAME_COLOR,
    },
  })
    .composite([
      { input: grid, left: FRAME_PAD, top: FRAME_PAD },
      {
        input: Buffer.from(captionSvg),
        left: 0,
        top: gridHeight + FRAME_PAD,
      },
    ])
    .jpeg({ quality: 90 })
    .toBuffer();
}
