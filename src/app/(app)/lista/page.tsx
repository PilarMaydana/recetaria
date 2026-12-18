import type { Metadata } from "next";
import { VistaLista } from "@/components/lista/VistaLista";
import { obtenerContextoConHogar } from "@/lib/datos";
import type { Item, ItemLista, Seccion } from "@/lib/tipos";

export const metadata: Metadata = { title: "Lista del súper" };

export default async function PaginaLista({ searchParams }: { searchParams: Promise<{ sumarBajos?: string }> }) {
  const { supabase, hogar } = await obtenerContextoConHogar();
  const [secciones, items, lista] = await Promise.all([
    supabase.from("secciones").select("*").eq("hogar_id", hogar.id).order("orden").order("creado_en"),
    supabase.from("items").select("*").eq("hogar_id", hogar.id),
    supabase.from("lista_compras").select("*").eq("hogar_id", hogar.id).order("creado_en"),
  ]);
  return (
    <VistaLista
      key={hogar.id}
      hogar={hogar}
      secciones={(secciones.data ?? []) as Seccion[]}
      items={(items.data ?? []) as Item[]}
      lista={(lista.data ?? []) as ItemLista[]}
      sumarBajosAlEntrar={(await searchParams).sumarBajos === "1"}
    />
  );
}
