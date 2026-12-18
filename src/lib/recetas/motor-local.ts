import type { Item, Preferencias, Receta } from "../tipos";
import { ANIMALES, CARNES, CON_GLUTEN, LACTEOS } from "../catalogo";
import { diasHasta, enumerar, hayStock, normalizar } from "../utilidades";
import { RECETAS_LOCALES } from "./catalogo-local";

/**
 * Motor de sugerencias sin IA: puntúa las recetas del catálogo local según
 * lo que hay en la alacena, lo que vence pronto y las preferencias.
 * Se usa como respaldo cuando no hay ANTHROPIC_API_KEY.
 */

const enAlacena = (items: Item[], nombre: string) =>
  items.find((i) => normalizar(i.nombre) === normalizar(nombre) && hayStock(i));

export function esApta(ingredientes: string[], p: Preferencias) {
  const ns = ingredientes.map(normalizar);
  if (p.dietas.includes("Vegetariana") && ns.some((n) => CARNES.includes(n))) return false;
  if (p.dietas.includes("Vegana") && ns.some((n) => ANIMALES.includes(n))) return false;
  if (p.dietas.includes("Sin TACC") && ns.some((n) => CON_GLUTEN.includes(n))) return false;
  if (p.dietas.includes("Sin lactosa") && ns.some((n) => LACTEOS.includes(n))) return false;
  const prohibidos = [...p.alergias, ...p.evitar].map(normalizar);
  return !prohibidos.some((a) => ns.some((n) => n.includes(a)));
}

export function sugerirLocal(items: Item[], prefs: Preferencias[], pedido: string): Receta[] {
  const q = normalizar(pedido || "");
  const objetivos = prefs.flatMap((p) => p.objetivos);

  let candidatas = RECETAS_LOCALES.filter((r) =>
    prefs.every((p) => esApta(r.ingredientes.map((x) => x.nombre), p)),
  );

  // Interpretar el pedido con reglas simples
  if (/rapid|ya mismo|poco tiempo|apurad/.test(q)) candidatas = candidatas.filter((r) => r.minutos <= 20);
  if (/livian|light|pocas cal|liger/.test(q)) candidatas = candidatas.filter((r) => r.kcal < 450);
  if (/prote/.test(q)) candidatas = candidatas.filter((r) => r.etiquetas.includes("proteína"));
  if (/sin horno/.test(q)) candidatas = candidatas.filter((r) => !r.etiquetas.includes("horno"));
  if (/desayun|merienda/.test(q)) candidatas = candidatas.filter((r) => r.etiquetas.includes("desayuno"));
  if (/veget|sin carne/.test(q))
    candidatas = candidatas.filter((r) => !r.ingredientes.some((x) => CARNES.includes(normalizar(x.nombre))));
  const nombrados = candidatas
    .flatMap((r) => r.ingredientes.map((x) => x.nombre))
    .filter((n, idx, a) => a.indexOf(n) === idx && q.includes(normalizar(n)));
  if (nombrados.length)
    candidatas = candidatas.filter((r) =>
      nombrados.every((n) => r.ingredientes.some((x) => normalizar(x.nombre) === normalizar(n))),
    );

  const puntuadas = candidatas.map((r) => {
    const tengo = r.ingredientes.filter((x) => enAlacena(items, x.nombre));
    const vence = tengo
      .filter((x) => (diasHasta(enAlacena(items, x.nombre)!.vence) ?? 99) <= 3)
      .map((x) => x.nombre.toLowerCase());
    const falta = r.ingredientes.filter((x) => !enAlacena(items, x.nombre)).map((x) => x.nombre.toLowerCase());
    let puntaje = (tengo.length / r.ingredientes.length) * 100 + vence.length * 12;
    if (/vence|aprovech/.test(q)) puntaje += vence.length * 30;
    if (objetivos.includes("Más proteína") && r.etiquetas.includes("proteína")) puntaje += 6;
    if (objetivos.includes("Más fibra") && r.etiquetas.includes("fibra")) puntaje += 6;
    if (objetivos.includes("Bajar calorías") && r.kcal < 450) puntaje += 6;
    let motivo = vence.length
      ? `Usa lo que vence pronto: ${enumerar(vence)}.`
      : falta.length ? `Te falta: ${enumerar(falta)}.` : "Tenés todo lo necesario.";
    if (vence.length && falta.length) motivo += ` Te falta: ${enumerar(falta)}.`;
    const { etiquetas: _e, ...resto } = r;
    void _e;
    return { receta: { ...resto, motivo } as Receta, puntaje };
  });

  return puntuadas.sort((a, b) => b.puntaje - a.puntaje).slice(0, 6).map((x) => x.receta);
}
