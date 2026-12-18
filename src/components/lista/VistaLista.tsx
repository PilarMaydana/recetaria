"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icono } from "@/components/ui/Icono";
import { ICONO_CATEGORIA, ORDEN_CATEGORIAS, categoriaDe, seccionSugerida } from "@/lib/catalogo";
import type { HogarConMiembros, Item, ItemLista, Seccion } from "@/lib/tipos";
import { useAcciones } from "@/lib/useAcciones";
import { UNIDADES, cantidadUtil, capitalizar, formatearCantidad, normalizar, plural, stockBajo } from "@/lib/utilidades";

export function VistaLista({
  hogar,
  secciones,
  items,
  lista,
  sumarBajosAlEntrar,
}: {
  hogar: HogarConMiembros;
  secciones: Seccion[];
  items: Item[];
  lista: ItemLista[];
  sumarBajosAlEntrar: boolean;
}) {
  const router = useRouter();
  const { supabase, ejecutar, registrar, avisar } = useAcciones(hogar.id);
  const [nombre, setNombre] = useState("");
  const [destino, setDestino] = useState("");
  // Tildes pendientes, para que el check responda al instante
  const [tildes, setTildes] = useState<Record<string, boolean>>({});
  const nombreRef = useRef<HTMLInputElement>(null);

  const comprado = (l: ItemLista) => tildes[l.id] ?? l.comprado;
  const hechos = lista.filter(comprado).length;
  const pendientes = lista.filter((l) => !l.comprado);
  const yaEnLista = (n: string) => pendientes.some((l) => normalizar(l.nombre) === normalizar(n));
  const autor = (id: string | null) => hogar.miembros.find((m) => m.id === id);

  async function tildar(l: ItemLista, valor: boolean) {
    setTildes((t) => ({ ...t, [l.id]: valor }));
    const destinoNombre = secciones.find((s) => s.id === l.seccion_destino_id)?.nombre ?? "la alacena";
    await ejecutar(
      () => supabase.rpc("tildar_compra", { p_id: l.id, p_comprado: valor }),
      valor ? `${l.nombre} se sumó a ${destinoNombre}` : `${l.nombre} volvió a la lista y se descontó de la alacena`,
    );
    setTildes((t) => {
      const { [l.id]: _quitado, ...resto } = t;
      void _quitado;
      return resto;
    });
  }

  async function agregar(form: FormData) {
    const n = capitalizar(String(form.get("nombre")).trim());
    if (!n) return;
    if (yaEnLista(n)) return avisar(`${n} ya está en la lista`, true);
    const ok = await ejecutar(() =>
      supabase.from("lista_compras").insert({
        hogar_id: hogar.id,
        nombre: n,
        cantidad: Number(form.get("cantidad")) || 1,
        unidad: String(form.get("unidad")),
        seccion_destino_id: String(form.get("destino")) || null,
      }),
    );
    if (ok) {
      registrar(`agregó ${n} a la lista`);
      setNombre("");
      setDestino("");
      nombreRef.current?.focus();
    }
  }

  async function sumarBajos() {
    const nuevos = stockBajo(items, hogar.umbral_bajo)
      .filter((i) => !yaEnLista(i.nombre))
      .map((i) => ({
        hogar_id: hogar.id,
        nombre: i.nombre,
        cantidad: +(i.cantidad_max - cantidadUtil(i)).toFixed(2) || 1,
        unidad: i.unidad,
        seccion_destino_id: i.seccion_id,
        sugerido: true,
      }));
    if (!nuevos.length) return avisar("Lo que falta ya está en la lista");
    const ok = await ejecutar(
      () => supabase.from("lista_compras").insert(nuevos),
      `Sumé ${nuevos.length} ${plural(nuevos.length, "producto", "productos")} con poco stock`,
    );
    if (ok) registrar(`sumó ${nuevos.length} ${plural(nuevos.length, "producto", "productos")} con poco stock a la lista`);
  }

  async function quitar(l: ItemLista) {
    await ejecutar(() => supabase.from("lista_compras").delete().eq("id", l.id), `${l.nombre} quitado de la lista`);
  }

  async function limpiarComprados() {
    await ejecutar(
      () => supabase.from("lista_compras").delete().eq("hogar_id", hogar.id).eq("comprado", true),
      `Quitamos ${hechos} ${plural(hechos, "producto comprado", "productos comprados")}`,
    );
  }

  // Si se llegó desde el aviso "Sumar lo que falta"
  const yaSumo = useRef(false);
  useEffect(() => {
    if (sumarBajosAlEntrar && !yaSumo.current) {
      yaSumo.current = true;
      router.replace("/lista");
      sumarBajos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sumarBajosAlEntrar]);

  const grupos: Record<string, ItemLista[]> = {};
  for (const l of lista) (grupos[categoriaDe(l.nombre)] ??= []).push(l);
  const destinoElegido = destino || (nombre ? seccionSugerida(nombre, secciones) ?? "" : secciones[0]?.id ?? "");
  const sugerencias = [...new Set(items.map((i) => i.nombre))];

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h1 className="hello">Lista del súper</h1>
          <p className="sub">Lo que hay que comprar para {hogar.nombre}. La comparten todos los del hogar.</p>
        </div>
        <div className="row">
          <button className="btn o" onClick={sumarBajos}><Icono nombre="spark" />Sumar lo que falta</button>
          {hechos > 0 && (
            <button className="btn s" onClick={limpiarComprados}><Icono nombre="trash" />Quitar comprados ({hechos})</button>
          )}
        </div>
      </div>

      <div className="tip">
        <span className="bub"><Icono nombre="info" /></span>
        <div>
          <b>Al tildar un producto, se reabastece automáticamente tu alacena.</b>
          <small>
            Si te equivocaste, destildalo y se descuenta. Lo que baja de {hogar.umbral_bajo}% o se agota se suma solo como
            “Sugerido”; si lo quitás, no vuelve hasta que se reponga y vuelva a bajar.
          </small>
        </div>
      </div>

      <form className="addl" action={agregar}>
        <input ref={nombreRef} name="nombre" type="text" placeholder="¿Qué hay que comprar?" aria-label="Producto" list="sugerenciasLista" required value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <input name="cantidad" type="number" min="0" step="any" defaultValue={1} aria-label="Cantidad" />
        <select name="unidad" aria-label="Unidad" defaultValue="u">
          {UNIDADES.map((u) => <option key={u}>{u}</option>)}
        </select>
        <select name="destino" aria-label="Va a la sección" value={destinoElegido} onChange={(e) => setDestino(e.target.value)}>
          {secciones.map((s) => <option key={s.id} value={s.id}>Va a: {s.nombre}</option>)}
        </select>
        <button className="btn"><Icono nombre="plus" />Agregar</button>
      </form>
      <datalist id="sugerenciasLista">
        {sugerencias.map((n) => <option key={n} value={n} />)}
      </datalist>

      {lista.length ? (
        <div className="lgrid">
          {ORDEN_CATEGORIAS.filter((c) => grupos[c]).map((c) => (
            <section key={c} className="panel lc">
              <h3>
                <Icono nombre={ICONO_CATEGORIA[c]} />{c}
                <small>{grupos[c].length} {plural(grupos[c].length, "producto", "productos")}</small>
              </h3>
              {grupos[c].map((l) => {
                const hecho = comprado(l);
                const d = secciones.find((s) => s.id === l.seccion_destino_id);
                const quien = autor(l.agregado_por);
                return (
                  <div key={l.id} className={`li ${hecho ? "done" : ""}`}>
                    <input type="checkbox" id={`c_${l.id}`} checked={hecho} onChange={(e) => tildar(l, e.target.checked)} />
                    <label htmlFor={`c_${l.id}`}>
                      <span>{l.nombre}</span>{" "}
                      <span style={{ color: "var(--mute)", fontSize: 14 }}>{formatearCantidad(Number(l.cantidad), l.unidad)}</span>
                      {quien && <Avatar perfil={quien} mini />}
                      <small>
                        {hecho ? "✓ Sumado a " : "Va a "}{d?.nombre ?? "la alacena"}{" "}
                        {l.sugerido && !hecho && <span className="tag">Sugerido: poco stock</span>}
                      </small>
                    </label>
                    <button className="x" onClick={() => quitar(l)} aria-label={`Quitar ${l.nombre}`}><Icono nombre="x" /></button>
                  </div>
                );
              })}
            </section>
          ))}
        </div>
      ) : (
        <div className="empty" style={{ marginTop: 20 }}>La lista está vacía. Agregá algo arriba o tocá “Sumar lo que falta”.</div>
      )}
    </>
  );
}
