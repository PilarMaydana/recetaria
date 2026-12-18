/** Ilustración generada de un plato, distinta para cada receta (sin fotos externas) */
const PALETAS = [
  ["#e2b33c", "#d64933", "#6a9a3a", "#f3efe0", "#9b6a3c"],
  ["#7aa33a", "#a7c957", "#f1e3b6", "#d64933", "#5b8c2a"],
  ["#f4d35e", "#e8a33d", "#fbe3a1", "#c98c2b", "#fff3c4"],
  ["#8c4a2f", "#c0622f", "#e07a3f", "#6d3b22", "#f2a65a"],
  ["#d9a45b", "#f6e7b4", "#b77b3a", "#6a9a3a", "#fbf1d0"],
  ["#6ba547", "#9bc96a", "#f3e7a2", "#4f8a35", "#c9e3a5"],
];

/** Genera, siempre igual para el mismo nombre, las "manchas" de comida del plato */
function generarManchas(nombre: string, cx: number, cy: number, R: number) {
  let s = 0;
  for (const ch of nombre) s = (s * 31 + ch.charCodeAt(0)) % 233280;
  const azar = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const colores = PALETAS[Math.floor(azar() * PALETAS.length)];
  return Array.from({ length: 22 }, (_, i) => {
    const a = azar() * 6.283, d = Math.sqrt(azar()) * (R - 22);
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.92, r = 5 + azar() * 11;
    return { x, y, rx: r, ry: r * (0.6 + azar() * 0.4), giro: (azar() * 180) | 0, color: colores[i % colores.length] };
  });
}

export function Plato({ nombre, grande = false }: { nombre: string; grande?: boolean }) {
  const cx = grande ? 300 : 170, cy = grande ? 90 : 88, R = grande ? 78 : 72;
  const manchas = generarManchas(nombre, cx, cy, R).map((m, i) => (
    <ellipse key={i} cx={m.x.toFixed(1)} cy={m.y.toFixed(1)} rx={m.rx.toFixed(1)} ry={m.ry.toFixed(1)}
      fill={m.color} transform={`rotate(${m.giro} ${m.x.toFixed(1)} ${m.y.toFixed(1)})`} />
  ));
  return (
    <svg viewBox={`0 0 ${grande ? 600 : 340} ${grande ? 180 : 176}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <ellipse cx={cx + 10} cy={cy + 12} rx={R + 20} ry={R + 12} fill="rgb(70 40 10/.25)" />
      <circle cx={cx} cy={cy} r={R + 16} fill="#fbf8f1" />
      <circle cx={cx} cy={cy} r={R + 16} fill="none" stroke="#e7e0d0" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={R} fill="#f1ebdd" />
      {manchas}
      <rect x={cx + R + 34} y={cy - 60} width={8} height={120} rx={4} fill="#c9a24a" />
      <rect x={cx + R + 48} y={cy - 60} width={8} height={120} rx={4} fill="#c9a24a" />
    </svg>
  );
}
