import { z } from "zod";
import type { Item, Preferencias, Seccion } from "../tipos";
import { formatearCantidad, hayStock, textoVencimiento } from "../utilidades";

/** Lo que se le pide a cualquier IA (Gemini o Claude): mismas reglas para las dos */

export const ESQUEMA_RECETAS = z.object({
  recetas: z.array(
    z.object({
      nombre: z.string(),
      descripcion: z.string(),
      motivo: z.string(),
      minutos: z.number(),
      dificultad: z.enum(["Fácil", "Media", "Difícil"]),
      kcal: z.number(),
      ingredientes: z.array(z.object({ nombre: z.string(), cantidad: z.number(), unidad: z.string() })),
      pasos: z.array(z.string()),
    }),
  ),
});

export const INSTRUCCIONES = `Sos el Chef IA de RecetarIA, una app argentina para administrar la alacena de un hogar.
Sugerí recetas caseras y realistas usando sobre todo lo que hay en la alacena, priorizando lo que vence pronto.
Reglas:
- Escribí todo en español rioplatense (voseo: "cortá", "hervé").
- Respetá SIEMPRE las dietas, alergias y cosas que no le gustan a cada comensal. Nunca incluyas un alérgeno.
- Podés suponer que hay agua, sal, pimienta y aceite aunque no figuren.
- Usá para los ingredientes los mismos nombres que en la alacena cuando sea el mismo producto, así la app los reconoce.
- Unidades permitidas: u, g, kg, ml, L, paq., lata, atado, cabeza, frasco. Para "a gusto" usá cantidad 0.
- "motivo": una frase corta de por qué la sugerís (qué aprovecha y, si falta algo, qué falta).
- "kcal": calorías aproximadas por porción.
- Devolvé 3 recetas distintas entre sí.`;

export type DatosPedido = {
  hogar: string;
  items: Item[];
  secciones: Seccion[];
  comensales: { nombre: string; prefs: Preferencias }[];
  pedido: string;
};

/** Arma el mensaje con la alacena (sin lo vencido), los comensales y el pedido */
export function armarMensaje({ hogar, items, secciones, comensales, pedido }: DatosPedido) {
  const nombreSeccion = (id: string) => secciones.find((s) => s.id === id)?.nombre ?? "";
  const alacena = items
    .filter(hayStock)
    .map((i) => {
      const v = textoVencimiento(i);
      return `- ${i.nombre}: ${formatearCantidad(i.cantidad, i.unidad)} (${nombreSeccion(i.seccion_id)}${i.vence ? ", " + v.texto.toLowerCase() : ""})`;
    })
    .join("\n");

  const personas = comensales
    .map(({ nombre, prefs: p }) => {
      const partes = [
        p.dietas.length && `dieta: ${p.dietas.join(", ")}`,
        p.alergias.length && `alergias: ${p.alergias.join(", ")}`,
        p.evitar.length && `no le gusta: ${p.evitar.join(", ")}`,
        p.objetivos.length && `objetivos: ${p.objetivos.join(", ")}`,
        `meta diaria: ${p.kcal_diarias} kcal`,
      ].filter(Boolean);
      return `- ${nombre}: ${partes.join("; ")}`;
    })
    .join("\n");

  return `Hogar: ${hogar}

Alacena actual:
${alacena || "(vacía)"}

Comensales:
${personas}

Pedido: ${pedido.trim() || "Sugerime qué cocinar hoy."}`;
}
