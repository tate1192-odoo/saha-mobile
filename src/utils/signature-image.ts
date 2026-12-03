import UPNG from 'upng-js';

/** Points are normalized to the drawing area, 0..1 on both axes. */
export interface SignaturePoint {
  x: number;
  y: number;
}

export type SignatureStroke = SignaturePoint[];

export const SIGNATURE_WIDTH = 640;
export const SIGNATURE_HEIGHT = 256;

const PADDING = 16;
const INK = { r: 15, g: 23, b: 42 };

const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function encodeBase64(bytes: Uint8Array): string {
  let output = '';

  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index];
    const second = index + 1 < bytes.length ? bytes[index + 1] : 0;
    const third = index + 2 < bytes.length ? bytes[index + 2] : 0;

    output += BASE64_ALPHABET[first >> 2];
    output += BASE64_ALPHABET[((first & 3) << 4) | (second >> 4)];
    output +=
      index + 1 < bytes.length
        ? BASE64_ALPHABET[((second & 15) << 2) | (third >> 6)]
        : '=';
    output += index + 2 < bytes.length ? BASE64_ALPHABET[third & 63] : '=';
  }

  return output;
}

function stamp(
  rgba: Uint8Array,
  width: number,
  height: number,
  centerX: number,
  centerY: number,
  radius: number,
): void {
  const minX = Math.max(0, Math.floor(centerX - radius));
  const maxX = Math.min(width - 1, Math.ceil(centerX + radius));
  const minY = Math.max(0, Math.floor(centerY - radius));
  const maxY = Math.min(height - 1, Math.ceil(centerY + radius));
  const radiusSquared = radius * radius;

  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const dx = x + 0.5 - centerX;
      const dy = y + 0.5 - centerY;
      if (dx * dx + dy * dy > radiusSquared) continue;

      const offset = (y * width + x) * 4;
      rgba[offset] = INK.r;
      rgba[offset + 1] = INK.g;
      rgba[offset + 2] = INK.b;
      rgba[offset + 3] = 255;
    }
  }
}

/**
 * Paints normalized strokes into a transparent RGBA buffer. Stamping circles
 * along each segment keeps the output independent of the drawing view's size
 * and works the same on native and web.
 */
export function rasterizeSignature(
  strokes: SignatureStroke[],
  width = SIGNATURE_WIDTH,
  height = SIGNATURE_HEIGHT,
): Uint8Array {
  const rgba = new Uint8Array(width * height * 4);
  const innerWidth = width - PADDING * 2;
  const innerHeight = height - PADDING * 2;
  const radius = Math.max(2.5, Math.min(width, height) / 80);
  const step = Math.max(0.8, radius * 0.6);

  const toPixel = (point: SignaturePoint) => ({
    x: PADDING + point.x * innerWidth,
    y: PADDING + point.y * innerHeight,
  });

  for (const stroke of strokes) {
    if (stroke.length === 0) continue;

    if (stroke.length === 1) {
      const point = toPixel(stroke[0]);
      stamp(rgba, width, height, point.x, point.y, radius);
      continue;
    }

    for (let index = 1; index < stroke.length; index += 1) {
      const from = toPixel(stroke[index - 1]);
      const to = toPixel(stroke[index]);
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      const steps = Math.max(1, Math.ceil(distance / step));

      for (let sample = 0; sample <= steps; sample += 1) {
        const ratio = sample / steps;
        stamp(
          rgba,
          width,
          height,
          from.x + (to.x - from.x) * ratio,
          from.y + (to.y - from.y) * ratio,
          radius,
        );
      }
    }
  }

  return rgba;
}

/** Returns a PNG data URL, or null when there is nothing to draw. */
export function signatureToDataUrl(
  strokes: SignatureStroke[],
  width = SIGNATURE_WIDTH,
  height = SIGNATURE_HEIGHT,
): string | null {
  const drawable = strokes.filter((stroke) => stroke.length > 0);
  if (drawable.length === 0) return null;

  const rgba = rasterizeSignature(drawable, width, height);
  const png = UPNG.encode(
    [rgba.buffer as ArrayBuffer],
    width,
    height,
    0,
  );

  return `data:image/png;base64,${encodeBase64(new Uint8Array(png))}`;
}
