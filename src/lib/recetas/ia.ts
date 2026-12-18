import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Item, Preferencias, Receta, Seccion } from "../tipos";
import { formatearCantidad, textoVencimiento } from "../utilidades";

/**
 * Generador de recetas con IA (Claude, de Anthropic).
 * Necesita la variable de entorno ANTHROPIC_API_KEY. Solo corre en el servidor.
 */

const ESQUEMA = z.object({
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

const INSTRUCCIONES = `Sos el Chef IA de RecetarIA, una app argentina para administrar la alacena de un hogar.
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

export const iaDisponible = () => !!process.env.ANTHROPIC_API_KEY;

export async function sugerirConIA(opciones: {
  hogar: string;
  items: Item[];
  secciones: Seccion[];
  comensales: { nombre: string; prefs: Preferencias }[];
  pedido: string;
}): Promise<Receta[]> {
  const { hogar, items, secciones, comensales, pedido } = opciones;
  const nombreSeccion = (id: string) => secciones.find((s) => s.id === id)?.nombre ?? "";

  const alacena = items
    .filter((i) => i.cantidad > 0)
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

  const mensaje = `Hogar: ${hogar}

Alacena actual:
${alacena || "(vacía)"}

Comensales:
${personas}

Pedido: ${pedido.trim() || "Sugerime qué cocinar hoy."}`;

  const client = new Anthropic();
  const respuesta = await client.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "low", format: zodOutputFormat(ESQUEMA) },
    system: INSTRUCCIONES,
    messages: [{ role: "user", content: mensaje }],
  });

  if (respuesta.stop_reason === "refusal" || !respuesta.parsed_output) {
    throw new Error("La IA no devolvió recetas");
  }
  return respuesta.parsed_output.recetas;
}
