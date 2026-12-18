"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { crearClienteNavegador } from "@/lib/supabase/cliente";

/**
 * Escucha los cambios que hacen otras personas del hogar (alacena, lista,
 * secciones) y refresca la pantalla sola. No muestra nada.
 */
export function EnVivo({ hogarId }: { hogarId: string }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = crearClienteNavegador();
    let espera: ReturnType<typeof setTimeout>;
    const refrescar = () => {
      clearTimeout(espera);
      espera = setTimeout(() => router.refresh(), 400);
    };
    const canal = supabase.channel(`hogar-${hogarId}`);
    for (const tabla of ["items", "lista_compras", "secciones"]) {
      canal.on("postgres_changes", { event: "*", schema: "public", table: tabla, filter: `hogar_id=eq.${hogarId}` }, refrescar);
    }
    canal.subscribe();
    return () => {
      clearTimeout(espera);
      supabase.removeChannel(canal);
    };
  }, [hogarId, router]);

  return null;
}
