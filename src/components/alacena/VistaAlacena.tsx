"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icono } from "@/components/ui/Icono";
import type { Hogar, Item, Perfil, Seccion } from "@/lib/tipos";
import { useAcciones } from "@/lib/useAcciones";
import { MAX_SECCIONES, enumerar, normalizar, pasoDe, porVencer, stockBajo } from "@/lib/utilidades";
import { DialogoItem } from "./DialogoItem";
import { DialogoSeccion } from "./DialogoSeccion";
import { TarjetaItem } from "./TarjetaItem";

type Filtro = "todo" | "bajo" | "vence";

export function VistaAlacena(props: {
  hogar: Hogar;
  yo: Perfil;
  secciones: Seccion[];
  items: Item[];
  enLista: number;
  abrirAgregar: boolean;
}) {
  const { hogar, yo, secciones, items, enLista } = props;
  const router = useRouter();
  const { supabase, ejecutar } = useAcciones(hogar.id);
  const [filtro, setFiltro] = useState<Filtro>("todo");
  const [tab, setTab] = useState<string>("todos");
  const [busca, setBusca] = useState("");
  const [itemAbierto, setItemAbierto] = useState<Item | "nuevo" | null>(null);
  const [seccionAbierta, setSeccionAbierta] = useState<Seccion | "nueva" | null>(null);
  // Cantidades cambiadas con +/- que todavía no llegaron a la base
  // (se guarda también el valor del servidor al momento del cambio: cuando el
  // servidor trae un valor distinto, el cambio local deja de aplicarse)
  const [cantidades, setCantidades] = useState<Record<string, { valor: number; base: number }>>({});

  // El botón "Agregar ingrediente" del encabezado llega con ?agregar=1 y abre el diálogo
  const [pedidoAgregar, setPedidoAgregar] = useState(false);
  if (props.abrirAgregar !== pedidoAgregar) {
    setPedidoAgregar(props.abrirAgregar);
    if (props.abrirAgregar) setItemAbierto("nuevo");
  }
  useEffect(() => {
    if (props.abrirAgregar) router.replace("/alacena", { scroll: false });
  }, [props.abrirAgregar, router]);

  const conCambios = items.map((i) =>
    cantidades[i.id] && cantidades[i.id].base === i.cantidad ? { ...i, cantidad: cantidades[i.id].valor } : i,
  );
  const bajos = stockBajo(conCambios);
  const vencen = porVencer(conCambios);
  const tabActiva = secciones.some((s) => s.id === tab) ? tab : "todos";

  let visibles = conCambios.filter((i) => tabActiva === "todos" || i.seccion_id === tabActiva);
  if (busca) visibles = visibles.filter((i) => normalizar(i.nombre).includes(normalizar(busca)));
  if (filtro === "bajo") visibles = visibles.filter((i) => bajos.includes(i));
  if (filtro === "vence") visibles = visibles.filter((i) => vencen.includes(i));

  async function sumar(it: Item, signo: 1 | -1) {
    const nueva = Math.max(0, +(it.cantidad + signo * pasoDe(it)).toFixed(2));
    const base = items.find((i) => i.id === it.id)?.cantidad ?? it.cantidad;
    setCantidades((c) => ({ ...c, [it.id]: { valor: nueva, base } }));
    await ejecutar(() =>
      supabase
        .from("items")
        .update({ cantidad: nueva, cantidad_max: Math.max(it.cantidad_max, nueva), actualizado_en: new Date().toISOString() })
        .eq("id", it.id),
    );
  }

  const stats: { k: Filtro | "lista"; t: string; n: number; d: string }[] = [
    { k: "todo", t: "Productos", n: items.length, d: `en ${secciones.length} secciones` },
    { k: "bajo", t: "Poco stock", n: bajos.length, d: bajos.length ? "tocá para ver" : "todo en orden" },
    { k: "vence", t: "Por vencer", n: vencen.length, d: "en 3 días o menos" },
    { k: "lista", t: "En la lista", n: enLista, d: "para comprar" },
  ];

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h1 className="hello">¡Hola, {yo.nombre}!</h1>
          <p className="sub">Así está la alacena de {hogar.nombre} hoy.</p>
        </div>
        <Link className="btn o" href="/recetas"><Icono nombre="spark" />¿Qué cocino?</Link>
      </div>

      <div className="stats">
        {stats.map((s) =>
          s.k === "lista" ? (
            <Link key={s.k} className="stat" href="/lista">
              <small>{s.t}</small><b>{s.n}</b><span>{s.d}</span>
            </Link>
          ) : (
            <button
              key={s.k}
              className={`stat ${filtro === s.k ? "on" : ""} ${(s.k === "bajo" || s.k === "vence") && s.n ? "alert" : ""}`}
              onClick={() => setFiltro(filtro === s.k ? "todo" : (s.k as Filtro))}
            >
              <small>{s.t}</small><b>{s.n}</b><span>{s.d}</span>
            </button>
          ),
        )}
      </div>

      <div className="inv">
        <h2>Inventario</h2>
        <div className="tabs" role="tablist">
          <div className={`tab ${tabActiva === "todos" ? "on" : ""}`}>
            <button onClick={() => setTab("todos")}>Todos ({items.length})</button>
          </div>
          {secciones.map((s) => (
            <div key={s.id} className={`tab ${tabActiva === s.id ? "on" : ""}`}>
              <button onClick={() => setTab(s.id)}>
                {s.nombre} ({items.filter((i) => i.seccion_id === s.id).length})
              </button>
              <button className="pe" onClick={() => setSeccionAbierta(s)} aria-label={`Editar sección ${s.nombre}`}>
                <Icono nombre="pen" />
              </button>
            </div>
          ))}
          {secciones.length < MAX_SECCIONES && (
            <div className="tab add">
              <button onClick={() => setSeccionAbierta("nueva")}><Icono nombre="plus" /> Sección</button>
            </div>
          )}
        </div>
      </div>

      <div className="tools">
        <div className="srch">
          <Icono nombre="search" />
          <input type="search" placeholder="Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar en el inventario" />
        </div>
        <span style={{ color: "var(--mute)", fontSize: 14 }}>{secciones.length} de {MAX_SECCIONES} secciones</span>
      </div>

      <div className="grid">
        {visibles.length ? (
          visibles.map((it) => (
            <TarjetaItem
              key={it.id}
              item={it}
              seccion={secciones.find((s) => s.id === it.seccion_id)}
              alSumar={() => sumar(it, 1)}
              alRestar={() => sumar(it, -1)}
              alEditar={() => setItemAbierto(it)}
            />
          ))
        ) : (
          <div className="empty" style={{ gridColumn: "1/-1" }}>
            {busca ? "No hay nada con ese nombre." : filtro !== "todo" ? "Nada por acá. ¡Bien!" : "Esta sección está vacía. Tocá + para agregar algo."}
          </div>
        )}
      </div>

      {vencen.length > 0 && (
        <div className="chef" style={{ marginTop: 28 }}>
          <span className="bub"><Icono nombre="recetas" /></span>
          <div>
            <h3>Consejo del Chef <Icono nombre="spark" /></h3>
            <p>
              Conviene usar pronto {enumerar(vencen.slice(0, 3).map((i) => i.nombre.toLowerCase()))} antes de que se
              echen a perder.
            </p>
            <Link className="link" href={`/recetas?pedido=${encodeURIComponent("Algo con lo que vence pronto")}`}>
              Pedirle una receta al Chef IA →
            </Link>
          </div>
        </div>
      )}

      <button className="fab" onClick={() => setItemAbierto("nuevo")} aria-label="Agregar ingrediente">
        <Icono nombre="plus" />
      </button>

      <DialogoItem
        abierto={itemAbierto !== null}
        item={itemAbierto === "nuevo" ? null : itemAbierto}
        seccionInicial={tabActiva !== "todos" ? tabActiva : secciones[0]?.id}
        secciones={secciones}
        items={items}
        hogarId={hogar.id}
        alCerrar={() => setItemAbierto(null)}
      />
      <DialogoSeccion
        abierto={seccionAbierta !== null}
        seccion={seccionAbierta === "nueva" ? null : seccionAbierta}
        secciones={secciones}
        items={items}
        hogarId={hogar.id}
        alCerrar={() => setSeccionAbierta(null)}
        alCrear={(id) => setTab(id)}
      />
    </>
  );
}
