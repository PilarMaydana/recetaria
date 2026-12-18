import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { Receta } from "../tipos";
import { ESQUEMA_RECETAS, INSTRUCCIONES, armarMensaje, type DatosPedido } from "./prompt";

/**
 * Recetas con Claude (Anthropic). Necesita ANTHROPIC_API_KEY. Solo corre en el servidor.
 * Tiene un límite diario por hogar (LIMITE_DIARIO_CLAUDE, 5 por defecto).
 */

export const claudeDisponible = () => !!process.env.ANTHROPIC_API_KEY;
export const limiteDiarioClaude = () => Number(process.env.LIMITE_DIARIO_CLAUDE) || 5;

export async function sugerirConClaude(datos: DatosPedido): Promise<Receta[]> {
  const client = new Anthropic();
  const respuesta = await client.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "low", format: zodOutputFormat(ESQUEMA_RECETAS) },
    system: INSTRUCCIONES,
    messages: [{ role: "user", content: armarMensaje(datos) }],
  });

  if (respuesta.stop_reason === "refusal" || !respuesta.parsed_output) {
    throw new Error("Claude no devolvió recetas");
  }
  return respuesta.parsed_output.recetas;
}
