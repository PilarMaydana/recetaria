import { seccionSugerida } from "@/lib/catalogo";
import type { Item, Receta, Seccion } from "@/lib/tipos";
import { hayStock, normalizar } from "@/lib/utilidades";

// Ingredientes que se asume que hay en cualquier casa
const BASICOS = ["agua", "sal", "pimienta", "aceite"];

/** Compara una receta con la alacena: qué hay, qué falta y % de coincidencia */
export function evaluarReceta(r: Receta, items: Item[]) {
  const ingredientes = r.ingredientes.map((ing) => {
    const it = items.find((i) => normalizar(i.nombre) === normalizar(ing.nombre) && hayStock(i));
    const basico = BASICOS.includes(normalizar(ing.nombre));
    return { ...ing, item: it, tengo: !!it || basico };
  });
  const tengo = ingredientes.filter((i) => i.tengo).length;
  return {
    ingredientes,
    faltan: ingredientes.filter((i) => !i.tengo),
    porcentaje: Math.round((tengo / Math.max(ingredientes.length, 1)) * 100),
  };
}

export const destinoPara = (nombre: string, secciones: Seccion[]) => seccionSugerida(nombre, secciones);
