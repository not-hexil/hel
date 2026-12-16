type Stored = { scale: number; data: string };
export type Weights = {
  classes: string[];
  accuracy: number;
  raccoonRecall: number;
  falseRaccoon: number;
  tested: number;
  params: number;
  layers: Record<string, Stored>;
};

function unpack({ scale, data }: Stored) {
  const bytes = Int8Array.from(atob(data), (c) => c.charCodeAt(0));
  return Float32Array.from(bytes, (b) => b * scale);
}

type Volume = { data: Float32Array; channels: number; size: number };

function conv(input: Volume, weight: Float32Array, bias: Float32Array): Volume {
  const channels = bias.length;
  const kernel = Math.sqrt(weight.length / channels / input.channels);
  const pad = kernel >> 1;
  const size = Math.ceil(input.size / 2);
  const data = new Float32Array(channels * size * size);
  for (let c = 0; c < channels; c++)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        let sum = bias[c];
        for (let i = 0; i < input.channels; i++)
          for (let ky = 0; ky < kernel; ky++) {
            const sy = y * 2 + ky - pad;
            if (sy < 0 || sy >= input.size) continue;
            for (let kx = 0; kx < kernel; kx++) {
              const sx = x * 2 + kx - pad;
              if (sx < 0 || sx >= input.size) continue;
              sum += input.data[(i * input.size + sy) * input.size + sx] * weight[((c * input.channels + i) * kernel + ky) * kernel + kx];
            }
          }
        data[(c * size + y) * size + x] = Math.max(0, sum);
      }
  return { data, channels, size };
}

export function createNet({ layers, classes }: Weights) {
  const [a, aBias, b, bBias, c, cBias, d, dBias] = ["a", "b", "c", "d"].flatMap((n) => [unpack(layers[`${n}.weight`]), unpack(layers[`${n}.bias`])]);
  return (pixels: Float32Array) => {
    const first = conv({ data: pixels, channels: 1, size: 28 }, a, aBias);
    const second = conv(first, b, bBias);
    const third = conv(second, c, cBias);
    const logits = classes.map((_, k) => third.data.reduce((sum, v, i) => sum + v * d[k * third.data.length + i], dBias[k]));
    const top = Math.max(...logits);
    const exps = logits.map((l) => Math.exp(l - top));
    const total = exps.reduce((s, v) => s + v, 0);
    return { logits, odds: exps.map((v) => v / total) };
  };
}

export type Stroke = { x: number; y: number }[];
export function rasterise(strokes: Stroke[], context: CanvasRenderingContext2D): Float32Array {
  const SIZE = 280;
  const points = strokes.flat();
  const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const scale = (SIZE * 256) / 288 / Math.max(w, h, 1);
  context.fillStyle = "black";
  context.fillRect(0, 0, SIZE, SIZE);
  context.strokeStyle = "white";
  context.lineWidth = (SIZE * 16) / 288;
  context.lineCap = context.lineJoin = "round";
  for (const stroke of strokes) {
    context.beginPath();
    stroke.forEach((p, i) => {
      const x = (p.x - left - w / 2) * scale + SIZE / 2;
      const y = (p.y - top - h / 2) * scale + SIZE / 2;
      if (i) context.lineTo(x, y);
      else context.moveTo(x, y);
    });
    context.stroke();
  }
  const { data } = context.getImageData(0, 0, SIZE, SIZE);
  const out = new Float32Array(784);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) out[((y / 10) | 0) * 28 + ((x / 10) | 0)] += data[(y * SIZE + x) * 4] / 25500;
  return out;
}
