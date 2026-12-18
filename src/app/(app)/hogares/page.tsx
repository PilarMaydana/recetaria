import type { Metadata } from "next";
import { VistaHogares } from "@/components/hogares/VistaHogares";
import { obtenerContextoConHogar } from "@/lib/datos";
import type { Actividad } from "@/lib/tipos";

export const metadata: Metadata = { title: "Hogares" };

export default async function PaginaHogares() {
  const { supabase, perfil, hogares, hogar } = await obtenerContextoConHogar();
  const ids = hogares.map((h) => h.id);
  const [actividad, items, lista] = await Promise.all([
    supabase.from("actividad").select("id, usuario_id, texto, creado_en").eq("hogar_id", hogar.id).order("creado_en", { ascending: false }).limit(15),
    supabase.from("items").select("hogar_id").in("hogar_id", ids),
    supabase.from("lista_compras").select("hogar_id").in("hogar_id", ids).eq("comprado", false),
  ]);
  const contar = (filas: { hogar_id: string }[] | null) =>
    (filas ?? []).reduce<Record<string, number>>((a, f) => ({ ...a, [f.hogar_id]: (a[f.hogar_id] ?? 0) + 1 }), {});

  return (
    <VistaHogares
      yo={perfil}
      hogares={hogares}
      activo={hogar.id}
      actividad={(actividad.data ?? []) as Actividad[]}
      productos={contar(items.data)}
      enLista={contar(lista.data)}
    />
  );
}
