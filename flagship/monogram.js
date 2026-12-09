// Trimy Tomees monogram: two overlapping didone T's, drawn as paths (no font needed).
// viewBox 0 0 400 300. Same geometry is used for the SVG logo and for the petal formation.
export function tPath(x0, y0, W, H, c, s){
  const d = c*0.95, f = 4, e = s*0.8, br = s*0.5, h = 3;
  const xr = x0 + (W+s)/2, xl = x0 + (W-s)/2, R = x0 + W, B = y0 + H;
  return [
    `M${x0} ${y0}`, `H${R}`, `V${y0+c+d}`, `L${R-h} ${y0+c+d}`,
    `Q${R-h} ${y0+c} ${R-h-br*1.2} ${y0+c}`,
    `L${xr+br} ${y0+c}`, `Q${xr} ${y0+c} ${xr} ${y0+c+br}`,
    `V${B-f-br}`, `Q${xr} ${B-f} ${xr+e} ${B-f}`, `V${B}`,
    `H${xl-e}`, `V${B-f}`, `Q${xl} ${B-f} ${xl} ${B-f-br}`,
    `V${y0+c+br}`, `Q${xl} ${y0+c} ${xl-br} ${y0+c}`,
    `L${x0+h+br*1.2} ${y0+c}`, `Q${x0+h} ${y0+c} ${x0+h} ${y0+c+d}`,
    `L${x0} ${y0+c+d}`, 'Z'
  ].join(' ');
}
export const T1 = tPath(30, 18, 232, 252, 19, 36);
export const T2 = tPath(150, 96, 196, 192, 15, 29);
