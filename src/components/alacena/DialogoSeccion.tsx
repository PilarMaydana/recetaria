"use client";

import { useState } from "react";
import { Dialogo } from "@/components/ui/Dialogo";
import { Icono } from "@/components/ui/Icono";
import type { Item, Seccion } from "@/lib/tipos";
import { useAcciones } from "@/lib/useAcciones";
import { MAX_SECCIONES, plural } from "@/lib/utilidades";

/** Crear, renombrar o eliminar una sección del inventario (máximo 5) */
export function DialogoSeccion({
  abierto,
  seccion,
  secciones,
  items,
  hogarId,
  alCerrar,
  alCrear,
}: {
  abierto: boolean;
  seccion: Seccion | null;
  secciones: Seccion[];
  items: Item[];
  hogarId: string;
  alCerrar: () => void;
  alCrear: (id: string) => void;
}) {
  const { supabase, ejecutar, registrar, avisar, pendiente } = useAcciones(hogarId);
  const otras = secciones.filter((s) => s.id !== seccion?.id);
  const [destino, setDestino] = useState("");
  const cantidad = seccion ? items.filter((i) => i.seccion_id === seccion.id).length : 0;

  async function guardar(form: FormData) {
    const nombre = String(form.get("nombre")).trim();
    if (!nombre) return;
    if (seccion) {
      const ok = await ejecutar(() => supabase.from("secciones").update({ nombre }).eq("id", seccion.id));
      if (ok) {
        registrar(`renombró la sección ${seccion.nombre} a ${nombre}`);
        alCerrar();
      }
      return;
    }
    if (secciones.length >= MAX_SECCIONES) return avisar(`Llegaste al máximo de ${MAX_SECCIONES} secciones`, true);
    const { data, error } = await supabase
      .from("secciones")
      .insert({ hogar_id: hogarId, nombre, orden: secciones.length + 1 })
      .select("id")
      .single();
    const ok = await ejecutar(async () => ({ error }), `Sección ${nombre} creada`);
    if (ok && data) {
      registrar(`creó la sección ${nombre}`);
      alCrear(data.id);
      alCerrar();
    }
  }

  async function eliminar() {
    if (!seccion) return;
    const a = destino || otras[0]?.id;
    // Primero movemos los productos y la lista a otra sección, después borramos
    const ok = await ejecutar(async () => {
      const r1 = await supabase.from("items").update({ seccion_id: a }).eq("seccion_id", seccion.id);
      if (r1.error) return r1;
      await supabase.from("lista_compras").update({ seccion_destino_id: a }).eq("seccion_destino_id", seccion.id);
      return supabase.from("secciones").delete().eq("id", seccion.id);
    }, `Sección ${seccion.nombre} eliminada`);
    if (ok) {
      registrar(`eliminó la sección ${seccion.nombre}`);
      alCerrar();
    }
  }

  return (
    <Dialogo abierto={abierto} titulo={seccion ? "Editar sección" : "Nueva sección"} alCerrar={alCerrar}>
      <form action={guardar} style={{ display: "grid", gap: 14 }} key={seccion?.id ?? "nueva"}>
        <label>
          Nombre de la sección
          <input type="text" name="nombre" defaultValue={seccion?.nombre ?? ""} placeholder="Ej.: Bodega, Limpieza, Bebidas" maxLength={24} required autoFocus />
        </label>
        {seccion && otras.length > 0 && (
          <details>
            <summary style={{ cursor: "pointer", fontWeight: 600 }}>Eliminar esta sección</summary>
            <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
              {cantidad > 0 && (
                <label>
                  Mover {plural(cantidad, "su producto", `sus ${cantidad} productos`)} a
                  <select value={destino || otras[0].id} onChange={(e) => setDestino(e.target.value)}>
                    {otras.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                  </select>
                </label>
              )}
              <button type="button" className="btn s" onClick={eliminar} disabled={pendiente}>
                <Icono nombre="trash" />Eliminar sección
              </button>
            </div>
          </details>
        )}
        <p className="note" style={{ padding: 0 }}>Podés tener hasta {MAX_SECCIONES} secciones por hogar, con el nombre que quieras.</p>
        <button className="btn" disabled={pendiente}>{seccion ? "Guardar" : "Crear sección"}</button>
      </form>
    </Dialogo>
  );
}
