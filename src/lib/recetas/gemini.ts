import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { Receta } from "../tipos";
import { ESQUEMA_RECETAS, INSTRUCCIONES, armarMensaje, type DatosPedido } from "./prompt";

/**
 * Recetas con Gemini (Google). Necesita GEMINI_API_KEY (de aistudio.google.com).
 * Es la IA principal para las recetas: Claude queda de respaldo.
 * El modelo se puede cambiar con GEMINI_MODEL.
 */

export const geminiDisponible = () => !!process.env.GEMINI_API_KEY;
export const limiteDiarioGemini = () => Number(process.env.LIMITE_DIARIO_GEMINI) || 100;

export async function sugerirConGemini(datos: DatosPedido): Promise<Receta[]> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const respuesta = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    contents: armarMensaje(datos),
    config: {
      systemInstruction: INSTRUCCIONES,
      responseMimeType: "application/json",
      responseJsonSchema: z.toJSONSchema(ESQUEMA_RECETAS),
    },
  });
  if (!respuesta.text) throw new Error("Gemini no devolvió recetas");
  return ESQUEMA_RECETAS.parse(JSON.parse(respuesta.text)).recetas;
}
