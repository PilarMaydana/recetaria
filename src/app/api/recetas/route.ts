import { NextResponse } from "next/server";
import { z } from "zod";
import { obtenerContextoConHogar } from "@/lib/datos";
import { iaDisponible, sugerirConIA } from "@/lib/recetas/ia";
import { sugerirLocal } from "@/lib/recetas/motor-local";
import type { Item, Preferencias, Seccion } from "@/lib/tipos";

const Pedido = z.object({
  pedido: z.string().max(300).default(""),
  para: z.array(z.string()).default([]),
});

/**
 * POST /api/recetas
 * Devuelve recetas sugeridas para el hogar activo. Usa la IA si hay
 * ANTHROPIC_API_KEY; si no (o si falla), usa el motor local.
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

  if (iaDisponible()) {
    try {
      const recetas = await sugerirConIA({
        hogar: hogar.nombre,
        items: listaItems,
        secciones: (secciones.data ?? []) as Seccion[],
        comensales: listaPrefs.map((p) => ({
          nombre: hogar.miembros.find((m) => m.id === p.usuario_id)?.nombre ?? "Alguien",
          prefs: p,
        })),
        pedido: cuerpo.data.pedido,
      });
      return NextResponse.json({ recetas, fuente: "ia" });
    } catch (e) {
      console.error("Error al pedir recetas a la IA:", e);
    }
  }

  return NextResponse.json({
    recetas: sugerirLocal(listaItems, listaPrefs, cuerpo.data.pedido),
    fuente: "local",
  });
}
