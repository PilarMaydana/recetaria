import type { Metadata } from "next";
import { VistaRecetas } from "@/components/recetas/VistaRecetas";
import { obtenerContextoConHogar } from "@/lib/datos";
import { geminiDisponible } from "@/lib/recetas/gemini";
import { claudeDisponible } from "@/lib/recetas/ia";
import { sugerirLocal } from "@/lib/recetas/motor-local";
import type { Item, Preferencias, Seccion } from "@/lib/tipos";
import { aISO, hoy } from "@/lib/utilidades";

export const metadata: Metadata = { title: "Recetas con IA" };

export default async function PaginaRecetas({ searchParams }: { searchParams: Promise<{ pedido?: string }> }) {
  const { supabase, perfil, hogar } = await obtenerContextoConHogar();
  const ids = hogar.miembros.map((m) => m.id);
  const [items, secciones, prefs, consumo] = await Promise.all([
    supabase.from("items").select("*").eq("hogar_id", hogar.id),
    supabase.from("secciones").select("*").eq("hogar_id", hogar.id),
    supabase.from("preferencias").select("*").in("usuario_id", ids),
    supabase.from("consumo").select("kcal").eq("usuario_id", perfil.id).eq("fecha", aISO(hoy())).maybeSingle(),
  ]);
  const listaItems = (items.data ?? []) as Item[];
  const listaPrefs = (prefs.data ?? []) as Preferencias[];

  return (
    <VistaRecetas
      key={hogar.id}
      hogar={hogar}
      yo={perfil}
      items={listaItems}
      secciones={(secciones.data ?? []) as Seccion[]}
      misPrefs={listaPrefs.find((p) => p.usuario_id === perfil.id)}
      kcalHoy={consumo.data?.kcal ?? 0}
      iniciales={sugerirLocal(listaItems, listaPrefs, "")}
      conIA={geminiDisponible() || claudeDisponible()}
      pedidoInicial={(await searchParams).pedido ?? ""}
    />
  );
}
