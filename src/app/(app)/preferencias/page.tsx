import type { Metadata } from "next";
import { VistaPreferencias } from "@/components/preferencias/VistaPreferencias";
import { obtenerContextoConHogar } from "@/lib/datos";
import type { Preferencias } from "@/lib/tipos";

export const metadata: Metadata = { title: "Preferencias" };

export default async function PaginaPreferencias() {
  const { supabase, perfil, hogar } = await obtenerContextoConHogar();
  const { data } = await supabase.from("preferencias").select("*").in("usuario_id", hogar.miembros.map((m) => m.id));
  return <VistaPreferencias key={hogar.id} hogar={hogar} yo={perfil} preferencias={(data ?? []) as Preferencias[]} />;
}
