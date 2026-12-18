"use client";

import { Dialogo } from "@/components/ui/Dialogo";
import { Icono } from "@/components/ui/Icono";
import type { Item, Seccion } from "@/lib/tipos";
import { useAcciones } from "@/lib/useAcciones";
import { UNIDADES, capitalizar, normalizar } from "@/lib/utilidades";

/** Agregar o editar un producto de la alacena */
export function DialogoItem({
  abierto,
  item,
  seccionInicial,
  secciones,
  items,
  hogarId,
  alCerrar,
}: {
  abierto: boolean;
  item: Item | null;
  seccionInicial?: string;
  secciones: Seccion[];
  items: Item[];
  hogarId: string;
  alCerrar: () => void;
}) {
  const { supabase, ejecutar, registrar, pendiente } = useAcciones(hogarId);
  const base = item ?? { nombre: "", seccion_id: seccionInicial ?? "", cantidad: 1, cantidad_max: 1, unidad: "u", vence: null };

  async function guardar(form: FormData) {
    const nombre = capitalizar(String(form.get("nombre")).trim());
    const cantidad = Math.max(0, Number(form.get("cantidad")) || 0);
    const datos = {
      nombre,
      seccion_id: String(form.get("seccion")),
      cantidad,
      cantidad_max: Math.max(Number(form.get("max")) || 0, cantidad, 0.01),
      unidad: String(form.get("unidad")),
      vence: String(form.get("vence")) || null,
      actualizado_en: new Date().toISOString(),
    };
    const seccion = secciones.find((s) => s.id === datos.seccion_id)?.nombre ?? "la alacena";
    // Si ya existe un producto con ese nombre, lo actualizamos en vez de duplicarlo
    const existente = item ?? items.find((i) => normalizar(i.nombre) === normalizar(nombre));
    const ok = await ejecutar(
      () =>
        existente
          ? supabase.from("items").update(datos).eq("id", existente.id)
          : supabase.from("items").insert({ ...datos, hogar_id: hogarId }),
      `${nombre} guardado en ${seccion}`,
    );
    if (ok) {
      registrar(`${existente ? "editó" : "agregó"} ${nombre} en ${seccion}`);
      alCerrar();
    }
  }

  async function eliminar() {
    if (!item) return;
    const ok = await ejecutar(() => supabase.from("items").delete().eq("id", item.id), `${item.nombre} eliminado`);
    if (ok) {
      registrar(`eliminó ${item.nombre} de la alacena`);
      alCerrar();
    }
  }

  return (
    <Dialogo abierto={abierto} titulo={item ? "Editar ingrediente" : "Agregar ingrediente"} alCerrar={alCerrar}>
      <form action={guardar} style={{ display: "grid", gap: 14 }} key={item?.id ?? "nuevo"}>
        <label>Nombre<input type="text" name="nombre" defaultValue={base.nombre} required maxLength={60} autoFocus /></label>
        <label>
          Sección
          <select name="seccion" defaultValue={base.seccion_id}>
            {secciones.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
          </select>
        </label>
        <div className="two">
          <label>Cantidad<input type="number" name="cantidad" min="0" step="any" defaultValue={base.cantidad} /></label>
          <label>
            Unidad
            <select name="unidad" defaultValue={base.unidad}>
              {UNIDADES.map((u) => <option key={u}>{u}</option>)}
            </select>
          </label>
        </div>
        <div className="two">
          <label>Cantidad cuando está lleno<input type="number" name="max" min="0" step="any" defaultValue={base.cantidad_max} /></label>
          <label>Vence (opcional)<input type="date" name="vence" defaultValue={base.vence ?? ""} /></label>
        </div>
        <div className="row" style={{ justifyContent: "space-between" }}>
          {item ? (
            <button type="button" className="btn s" onClick={eliminar} disabled={pendiente}><Icono nombre="trash" />Eliminar</button>
          ) : <span />}
          <button className="btn" disabled={pendiente}>{item ? "Guardar" : "Agregar a la alacena"}</button>
        </div>
      </form>
    </Dialogo>
  );
}
