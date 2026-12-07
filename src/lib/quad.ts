/** 把一个 w×h 的盒子贴到任意四边形上，返回可直接写进 CSS 的 matrix3d。
 *  用于把真实书名文字贴到书封照片的透视框里。quad 顺序：左上、右上、右下、左下。 */
export type Quad = [number, number][];

export function quadMatrix3d(quad: Quad, w: number, h: number): string {
  const src: Quad = [[0, 0], [w, 0], [w, h], [0, h]];
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [X, Y] = quad[i];
    A.push([x, y, 1, 0, 0, 0, -X * x, -X * y]);
    b.push(X);
    A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y]);
    b.push(Y);
  }
  const s = solve(A, b);
  const [a, bb, c, d, e, f, g, hh] = s;
  // CSS matrix3d 按列主序书写
  const n = (v: number) => v.toFixed(6);
  return `matrix3d(${n(a)},${n(d)},0,${n(g)},${n(bb)},${n(e)},0,${n(hh)},0,0,1,0,${n(c)},${n(f)},0,1)`;
}

/** 高斯消元（列主元），解 8×8 线性方程组 */
function solve(A: number[][], b: number[]): number[] {
  const n = A.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const p = M[col][col];
    if (Math.abs(p) < 1e-12) throw new Error('quadMatrix3d: 奇异矩阵');
    for (let c = col; c <= n; c++) M[col][c] /= p;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (!factor) continue;
      for (let c = col; c <= n; c++) M[r][c] -= factor * M[col][c];
    }
  }
  return M.map((row) => row[n]);
}
