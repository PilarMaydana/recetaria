"use client";

import { Dialogo } from "@/components/ui/Dialogo";
import { Icono } from "@/components/ui/Icono";
import type { Item, Receta, Seccion } from "@/lib/tipos";
import { useAcciones } from "@/lib/useAcciones";
import { convertir, formatearCantidad, normalizar, plural } from "@/lib/utilidades";
import { destinoPara, evaluarReceta } from "./evaluar";
import { Plato } from "./Plato";

export function DialogoReceta({
  receta,
  items,
  secciones,
  hogarId,
  alCerrar,
}: {
  receta: Receta | null;
  items: Item[];
  secciones: Seccion[];
  hogarId: string;
  alCerrar: () => void;
}) {
  const { supabase, ejecutar, registrar, avisar, pendiente } = useAcciones(hogarId);
  if (!receta) return <Dialogo abierto={false} titulo="" alCerrar={alCerrar}>{null}</Dialogo>;
  const r = receta;
  const ev = evaluarReceta(r, items);

  async function sumarFaltantes() {
    const { data: lista } = await supabase.from("lista_compras").select("nombre").eq("hogar_id", hogarId).eq("comprado", false);
    const enLista = (lista ?? []).map((l) => normalizar(l.nombre));
    const nuevos = ev.faltan
      .filter((f) => !enLista.includes(normalizar(f.nombre)))
      .map((f) => ({
        hogar_id: hogarId,
        nombre: f.nombre,
        cantidad: f.cantidad > 0 ? f.cantidad : 1,
        unidad: f.cantidad > 0 ? f.unidad : "u",
        seccion_destino_id: destinoPara(f.nombre, secciones),
      }));
    if (!nuevos.length) return avisar("Ya estaban en la lista");
    const ok = await ejecutar(
      () => supabase.from("lista_compras").insert(nuevos),
      `Sumé ${nuevos.length} ${plural(nuevos.length, "ingrediente", "ingredientes")} a la lista del súper`,
    );
    if (ok) {
      registrar(`sumó los faltantes de ${r.nombre} a la lista`);
      alCerrar();
    }
  }

  async function loCocine() {
    // Descontamos de la alacena lo que usa la receta (cuando las unidades son compatibles)
    const cambios = ev.ingredientes
      .filter((i) => i.item && i.cantidad > 0)
      .map((i) => {
        const usado = convertir(i.cantidad, i.unidad, i.item!.unidad);
        return usado == null ? null : { id: i.item!.id, cantidad: Math.max(0, +(i.item!.cantidad - usado).toFixed(2)) };
      })
      .filter((c): c is { id: string; cantidad: number } => !!c);

    const ok = await ejecutar(async () => {
      for (const c of cambios) {
        const res = await supabase.from("items").update({ cantidad: c.cantidad, actualizado_en: new Date().toISOString() }).eq("id", c.id);
        if (res.error) return res;
      }
      return supabase.rpc("sumar_consumo", { p_kcal: Math.round(r.kcal) });
    }, `¡Buen provecho! Descontamos los ingredientes de ${r.nombre}`);
    if (ok) {
      registrar(`cocinó ${r.nombre}`);
      alCerrar();
    }
  }

  return (
    <Dialogo abierto titulo={receta.nombre} alCerrar={alCerrar} cabecera={<div className="dpic"><Plato nombre={receta.nombre} grande /></div>}>
      <div className="meta">
        <span><Icono nombre="clock" />{receta.minutos} min</span>
        <span><Icono nombre="bars" />{receta.dificultad}</span>
        <span>{receta.kcal} kcal por porción</span>
        <span style={{ color: "var(--g)", fontWeight: 700 }}>{ev.porcentaje}% coincidencia</span>
      </div>
      <p className="why" style={{ margin: 0 }}>{receta.motivo}</p>
      <h4 style={{ margin: "4px 0 0" }}>Ingredientes</h4>
      <ul className="ing">
        {ev.ingredientes.map((i) => (
          <li key={i.nombre}>
            <span className={`k ${i.tengo ? "y" : "n"}`}><Icono nombre={i.tengo ? "check" : "x"} /></span>
            {i.nombre}{i.cantidad > 0 && <span style={{ color: "var(--mute)" }}> · {formatearCantidad(i.cantidad, i.unidad)}</span>}
            <span style={{ color: "var(--mute)", fontSize: 14, marginLeft: "auto" }}>
              {i.item ? "En " + (secciones.find((s) => s.id === i.item!.seccion_id)?.nombre ?? "la alacena") : i.tengo ? "Básico" : "No tenés"}
            </span>
          </li>
        ))}
      </ul>
      <h4 style={{ margin: "4px 0 0" }}>Paso a paso</h4>
      <ol className="steps">
        {receta.pasos.map((p, n) => <li key={n}>{p}</li>)}
      </ol>
      <div className="row" style={{ justifyContent: "flex-end" }}>
        {ev.faltan.length > 0 && (
          <button className="btn o" onClick={sumarFaltantes} disabled={pendiente}>
            <Icono nombre="cart" />Sumar {ev.faltan.length} {plural(ev.faltan.length, "faltante", "faltantes")} a la lista
          </button>
        )}
        <button className="btn" onClick={loCocine} disabled={pendiente}><Icono nombre="check" />Lo cociné</button>
      </div>
      <p className="note" style={{ padding: 0 }}>“Lo cociné” descuenta los ingredientes de la alacena y suma las calorías a tu meta diaria.</p>
    </Dialogo>
  );
}
