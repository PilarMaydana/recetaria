"use client";

import { useRouter } from "next/navigation";
import { useMemo, useTransition } from "react";
import { useAvisos } from "@/components/ui/Avisos";
import { crearClienteNavegador } from "./supabase/cliente";

/**
 * Hook para hacer cambios en la base de datos desde el navegador.
 * `ejecutar` corre la acción, muestra el error si lo hay y refresca la pantalla
 * para que se vean los datos nuevos.
 */
export function useAcciones(hogarId?: string) {
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const router = useRouter();
  const avisar = useAvisos();
  const [pendiente, startTransition] = useTransition();

  async function ejecutar(accion: () => PromiseLike<{ error: { message: string } | null }>, exito?: string) {
    const { error } = await accion();
    if (error) {
      avisar(traducirError(error.message), true);
      return false;
    }
    if (exito) avisar(exito);
    startTransition(() => router.refresh());
    return true;
  }

  /** Deja registro en el historial de actividad del hogar */
  async function registrar(texto: string) {
    if (!hogarId) return;
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    await supabase.from("actividad").insert({ hogar_id: hogarId, usuario_id: data.user.id, texto });
  }

  return { supabase, ejecutar, registrar, avisar, pendiente, refrescar: () => startTransition(() => router.refresh()) };
}

function traducirError(m: string) {
  if (/5 secciones/.test(m)) return "Un hogar puede tener hasta 5 secciones";
  if (/código/.test(m)) return m;
  if (/foreign key|violates/.test(m)) return "No se pudo guardar: hay datos relacionados";
  if (/fetch|network/i.test(m)) return "Sin conexión. Probá de nuevo.";
  return "Algo salió mal: " + m;
}
