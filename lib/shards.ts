export type Point = [number, number];
export type Shard = { at: Point; outline: Point[] };

const COLS = 4;
const nudge = (i: number, j: number, k: number) => {
  const n = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
  return (n - Math.floor(n) - 0.5) * 0.62;
};

export function cut(count: number): Shard[] {
  const rows = Math.max(1, Math.round(count / COLS));
  const widths = Array.from({ length: rows }, (_, r) => (r < rows - 1 ? COLS : count - COLS * (rows - 1)));
  return widths.flatMap((cols, r) =>
    Array.from({ length: cols }, (_, c) => {
      const corner = (i: number, j: number): Point => {
        const straight = j === rows - 1 && widths[rows - 1] !== COLS;
        const x = (i + (i % cols && !straight ? nudge(i, j, 1) : 0)) / cols - 0.5;
        const y = 0.5 - (j + (j % rows && !straight ? nudge(i, j, 2) : 0)) / rows;
        return [x, y];
      };
      const crack = (i: number, j: number, down: boolean): Point[] => {
        if (down ? i % cols === 0 : j % rows === 0 || (j === rows - 1 && widths[rows - 1] !== COLS)) return [];
        const [a, b] = [corner(i, j), down ? corner(i, j + 1) : corner(i + 1, j)];
        const [along, out] = [0.5 + nudge(i, j, down ? 3 : 4) * 0.5, nudge(i, j, down ? 5 : 6) * 0.45];
        return [[a[0] + (b[0] - a[0]) * along - (b[1] - a[1]) * out, a[1] + (b[1] - a[1]) * along + (b[0] - a[0]) * out]];
      };
      const corners = [corner(c, r), corner(c, r + 1), corner(c + 1, r + 1), corner(c + 1, r)];
      const points = [corners[0], ...crack(c, r, true), corners[1], ...crack(c, r + 1, false), corners[2], ...crack(c + 1, r, true), corners[3], ...crack(c, r, false)];
      const at: Point = [corners.reduce((s, p) => s + p[0], 0) / 4, corners.reduce((s, p) => s + p[1], 0) / 4];
      return { at, outline: points.map(([x, y]) => [x - at[0], y - at[1]]) };
    }),
  );
}
