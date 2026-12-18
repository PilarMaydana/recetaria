import type { Metadata } from "next";
import { VistaAlacena } from "@/components/alacena/VistaAlacena";
import { obtenerContextoConHogar } from "@/lib/datos";
import type { Item, Seccion } from "@/lib/tipos";

export const metadata: Metadata = { title: "Mi alacena" };

export default async function PaginaAlacena({ searchParams }: { searchParams: Promise<{ agregar?: string }> }) {
  const { supabase, perfil, hogar } = await obtenerContextoConHogar();
  const [secciones, items, lista] = await Promise.all([
    supabase.from("secciones").select("*").eq("hogar_id", hogar.id).order("orden").order("creado_en"),
    supabase.from("items").select("*").eq("hogar_id", hogar.id).order("nombre"),
    supabase.from("lista_compras").select("id", { count: "exact", head: true }).eq("hogar_id", hogar.id).eq("comprado", false),
  ]);

  return (
    <VistaAlacena
      key={hogar.id}
      hogar={hogar}
      yo={perfil}
      secciones={(secciones.data ?? []) as Seccion[]}
      items={(items.data ?? []) as Item[]}
      enLista={lista.count ?? 0}
      abrirAgregar={(await searchParams).agregar === "1"}
    />
  );
}
