import type { Item } from "./tipos";

export const UNIDADES = ["u", "g", "kg", "ml", "L", "paq.", "lata", "atado", "cabeza", "frasco"];
export const MAX_SECCIONES = 5;

/** Normaliza texto para comparar: minúsculas y sin tildes */
export const normalizar = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

export const capitalizar = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export const plural = (n: number, uno: string, varios: string) => (n === 1 ? uno : varios);

/** "a, b y c" */
export const enumerar = (a: string[]) =>
  a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " y " + a[a.length - 1];

const coma = (n: number) => String(+n.toFixed(2)).replace(".", ",");

/** Formatea una cantidad: 1500 g → "1,5 kg" */
export function formatearCantidad(c: number, u: string) {
  if (u === "g" && c >= 1000) return `${coma(c / 1000)} kg`;
  if (u === "ml" && c >= 1000) return `${coma(c / 1000)} L`;
  return `${coma(c)} ${u}`;
}

/** Convierte entre unidades compatibles (g/kg, ml/L). Si no son compatibles devuelve null. */
export function convertir(c: number, de: string, a: string): number | null {
  if (de === a) return c;
  if (de === "kg" && a === "g") return c * 1000;
  if (de === "g" && a === "kg") return c / 1000;
  if (de === "L" && a === "ml") return c * 1000;
  if (de === "ml" && a === "L") return c / 1000;
  return null;
}

/** Cuánto suma o resta cada toque de +/- */
export const pasoDe = (it: Item) =>
  ["g", "ml"].includes(it.unidad) ? (it.cantidad_max >= 500 ? 100 : it.cantidad_max >= 100 ? 25 : 5) : 1;

// ---------- Fechas ----------
export function hoy() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
export const aISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Días que faltan hasta una fecha "AAAA-MM-DD" (negativo si ya pasó) */
export function diasHasta(fecha: string | null) {
  if (!fecha) return null;
  const [y, m, d] = fecha.split("-").map(Number);
  return Math.round((new Date(y, m - 1, d).getTime() - hoy().getTime()) / 864e5);
}

export function textoVencimiento(it: Item): { texto: string; urgente: boolean } {
  const d = diasHasta(it.vence);
  if (d == null) return { texto: "Sin vencimiento", urgente: false };
  if (d < 0) return { texto: `Venció hace ${-d} ${plural(-d, "día", "días")}`, urgente: true };
  if (d === 0) return { texto: "Vence hoy", urgente: true };
  if (d === 1) return { texto: "Vence mañana", urgente: true };
  return { texto: `Vence en ${d} días`, urgente: d <= 3 };
}

export function hace(fechaISO: string) {
  const m = Math.round((Date.now() - new Date(fechaISO).getTime()) / 6e4);
  if (m < 1) return "recién";
  if (m < 60) return `hace ${m} min`;
  if (m < 1440) return `hace ${Math.round(m / 60)} h`;
  return `hace ${Math.round(m / 1440)} d`;
}

// ---------- Estado del stock ----------
export type EstadoStock = { texto: string; clase: string; color: string; ratio: number };

export function estadoStock(it: Item): EstadoStock {
  const r = it.cantidad_max ? it.cantidad / it.cantidad_max : 0;
  if (it.cantidad <= 0) return { texto: "Agotado", clase: "b-out", color: "transparent", ratio: 0 };
  if (r < 0.3) return { texto: "Bajo", clase: "b-low", color: "var(--warn)", ratio: r };
  if (r < 0.8) return { texto: "Suficiente", clase: "", color: "var(--ok)", ratio: r };
  return { texto: "Lleno", clase: "b-full", color: "var(--g)", ratio: r };
}

export const stockBajo = (items: Item[]) =>
  items.filter((i) => i.cantidad_max > 0 && i.cantidad / i.cantidad_max < 0.3);

export const porVencer = (items: Item[]) =>
  items
    .filter((i) => i.cantidad > 0 && i.vence && (diasHasta(i.vence) ?? 99) <= 3)
    .sort((a, b) => (diasHasta(a.vence) ?? 0) - (diasHasta(b.vence) ?? 0));

/** Ícono sugerido para una sección según su nombre */
export function iconoSeccion(nombre: string) {
  const n = normalizar(nombre);
  if (/helad|freez|frio/.test(n)) return "frio";
  if (/especi|condim/.test(n)) return "frasco";
  if (/verdu|frut/.test(n)) return "hoja";
  if (/limp|bano/.test(n)) return "gota";
  return "alacena";
}
