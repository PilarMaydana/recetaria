import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { crearClienteServidor } from "./supabase/servidor";
import type { HogarConMiembros, Perfil } from "./tipos";

export const COOKIE_HOGAR = "hogar_activo";

/**
 * Carga lo básico que necesita cualquier pantalla: quién está logueado,
 * sus hogares y cuál es el hogar activo. Si falta algo, redirige.
 * `cache` hace que se ejecute una sola vez por pedido aunque se llame varias veces.
 */
export const obtenerContexto = cache(async () => {
  const supabase = await crearClienteServidor();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/ingresar");

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("id, nombre, color")
    .eq("id", auth.user.id)
    .single<Perfil>();
  if (!perfil) redirect("/ingresar");

  const { data: filas } = await supabase
    .from("miembros_hogar")
    .select("hogares(id, nombre, codigo, umbral_bajo, admin_id, miembros_hogar(unido_en, perfiles(id, nombre, color)))")
    .eq("usuario_id", perfil.id);

  type Fila = {
    hogares: {
      id: string;
      nombre: string;
      codigo: string;
      umbral_bajo: number;
      admin_id: string | null;
      miembros_hogar: { unido_en: string; perfiles: Perfil }[];
    };
  };
  const hogares: HogarConMiembros[] = ((filas ?? []) as unknown as Fila[])
    .map((f) => f.hogares)
    .filter(Boolean)
    .map((h) => ({
      id: h.id,
      nombre: h.nombre,
      codigo: h.codigo,
      umbral_bajo: h.umbral_bajo,
      admin_id: h.admin_id,
      miembros: [...h.miembros_hogar]
        .sort((a, b) => a.unido_en.localeCompare(b.unido_en))
        .map((m) => m.perfiles)
        .filter(Boolean),
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  const guardado = (await cookies()).get(COOKIE_HOGAR)?.value;
  const hogar = hogares.find((h) => h.id === guardado) ?? hogares[0] ?? null;

  return { supabase, perfil, hogares, hogar };
});

/** Igual que obtenerContexto, pero exige tener un hogar activo */
export async function obtenerContextoConHogar() {
  const ctx = await obtenerContexto();
  if (!ctx.hogar) redirect("/bienvenida");
  return { ...ctx, hogar: ctx.hogar };
}
