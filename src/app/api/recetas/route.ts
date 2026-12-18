import { NextResponse } from "next/server";
import { z } from "zod";
import { obtenerContextoConHogar } from "@/lib/datos";
import { geminiDisponible, limiteDiarioGemini, sugerirConGemini } from "@/lib/recetas/gemini";
import { claudeDisponible, limiteDiarioClaude, sugerirConClaude } from "@/lib/recetas/ia";
import { sugerirLocal } from "@/lib/recetas/motor-local";
import type { DatosPedido } from "@/lib/recetas/prompt";
import type { Fuente, Item, Preferencias, RespuestaRecetas, Seccion } from "@/lib/tipos";

const Pedido = z.object({
  pedido: z.string().max(300).default(""),
  para: z.array(z.string()).default([]),
});

/**
 * POST /api/recetas
 * Orden: 1) Gemini (si hay GEMINI_API_KEY), 2) Claude (si hay ANTHROPIC_API_KEY,
 * hasta 5 pedidos por día por hogar), 3) recetario básico incluido en la app.
 */
export async function POST(request: Request) {
  const cuerpo = Pedido.safeParse(await request.json().catch(() => ({})));
  if (!cuerpo.success) return NextResponse.json({ error: "Pedido inválido" }, { status: 400 });

  const { supabase, hogar } = await obtenerContextoConHogar();
  const idsMiembros = hogar.miembros.map((m) => m.id);
  const para = cuerpo.data.para.filter((id) => idsMiembros.includes(id));
  const comensales = para.length ? para : idsMiembros;

  const [items, secciones, prefs] = await Promise.all([
    supabase.from("items").select("*").eq("hogar_id", hogar.id),
    supabase.from("secciones").select("*").eq("hogar_id", hogar.id),
    supabase.from("preferencias").select("*").in("usuario_id", comensales),
  ]);
  const listaItems = (items.data ?? []) as Item[];
  const listaPrefs = (prefs.data ?? []) as Preferencias[];
  const datos: DatosPedido = {
    hogar: hogar.nombre,
    items: listaItems,
    secciones: (secciones.data ?? []) as Seccion[],
    comensales: listaPrefs.map((p) => ({
      nombre: hogar.miembros.find((m) => m.id === p.usuario_id)?.nombre ?? "Alguien",
      prefs: p,
    })),
    pedido: cuerpo.data.pedido,
  };

  /** Cuenta un pedido del hogar para ese proveedor; false si ya llegó al límite de hoy */
  const quedanPedidos = async (proveedor: Fuente, limite: number) => {
    const { data, error } = await supabase.rpc("usar_ia", { p_hogar: hogar.id, p_proveedor: proveedor, p_limite: limite });
    return !error && data === true;
  };

  let aviso: string | undefined;

  if (geminiDisponible() && (await quedanPedidos("gemini", limiteDiarioGemini()))) {
    try {
      return responder({ recetas: await sugerirConGemini(datos), fuente: "gemini" });
    } catch (e) {
      console.error("Error al pedir recetas a Gemini:", e);
    }
  }

  if (claudeDisponible()) {
    if (await quedanPedidos("claude", limiteDiarioClaude())) {
      try {
        return responder({ recetas: await sugerirConClaude(datos), fuente: "claude" });
      } catch (e) {
        console.error("Error al pedir recetas a Claude:", e);
      }
    } else {
      aviso = `Hoy ya se usaron las ${limiteDiarioClaude()} recetas con IA del hogar. Mañana podés pedir más; mientras tanto te muestro ideas del recetario básico.`;
    }
  }

  return responder({ recetas: sugerirLocal(listaItems, listaPrefs, cuerpo.data.pedido), fuente: "local", aviso });
}

const responder = (r: RespuestaRecetas) => NextResponse.json(r);
