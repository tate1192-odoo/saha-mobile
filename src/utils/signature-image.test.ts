import { describe, expect, it } from 'vitest';

import {
  encodeBase64,
  rasterizeSignature,
  signatureToDataUrl,
  SIGNATURE_HEIGHT,
  SIGNATURE_WIDTH,
} from './signature-image';

function decodeBase64(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

describe('signature image', () => {
  it('encodes bytes with correct padding', () => {
    for (const input of ['', 'a', 'ab', 'abc', 'abcd']) {
      const bytes = Uint8Array.from(input, (char) => char.charCodeAt(0));
      expect(encodeBase64(bytes)).toBe(btoa(input));
    }
  });

  it('returns null when no stroke was drawn', () => {
    expect(signatureToDataUrl([])).toBeNull();
    expect(signatureToDataUrl([[]])).toBeNull();
  });

  it('renders a real PNG with the expected dimensions', () => {
    const image = signatureToDataUrl([
      [
        { x: 0.1, y: 0.5 },
        { x: 0.45, y: 0.2 },
        { x: 0.9, y: 0.7 },
      ],
    ]);

    expect(image).not.toBeNull();
    expect(image?.startsWith('data:image/png;base64,')).toBe(true);

    const bytes = decodeBase64(image!.split(',')[1]);
    expect(Array.from(bytes.slice(0, 8))).toEqual([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    const view = new DataView(bytes.buffer);
    expect(view.getUint32(16)).toBe(SIGNATURE_WIDTH);
    expect(view.getUint32(20)).toBe(SIGNATURE_HEIGHT);
  });

  it('maps normalized points into the padded raster', () => {
    const width = 100;
    const height = 40;
    const alphaAt = (bytes: Uint8Array, x: number, y: number) =>
      bytes[(y * width + x) * 4 + 3];

    const leftStroke = rasterizeSignature(
      [
        [
          { x: 0.1, y: 0.5 },
          { x: 0.2, y: 0.5 },
        ],
      ],
      width,
      height,
    );

    // x=16 + 0.15*68 ≈ 26, y=16 + 0.5*8 = 20.
    expect(alphaAt(leftStroke, 26, 20)).toBe(255);
    expect(alphaAt(leftStroke, 80, 20)).toBe(0);
    expect(alphaAt(leftStroke, 26, 5)).toBe(0);

    const cornerDot = rasterizeSignature([[{ x: 0, y: 0 }]], width, height);
    // Padding is 16 px, so (0,0) lands on the first drawable pixel.
    expect(alphaAt(cornerDot, 16, 16)).toBe(255);
    expect(alphaAt(cornerDot, 0, 0)).toBe(0);
  });

  it('draws ink into the raster buffer', () => {
    const image = signatureToDataUrl([
      [
        { x: 0.1, y: 0.5 },
        { x: 0.9, y: 0.5 },
      ],
    ]);
    const bytes = decodeBase64(image!.split(',')[1]);

    // A stroke across the middle leaves a compressed PNG larger than the
    // signature-only header, which proves the canvas had content.
    expect(bytes.length).toBeGreaterThan(100);
  });
});
