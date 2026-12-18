"use client";

import { useEffect, useRef, useState } from "react";
import { Icono } from "@/components/ui/Icono";
import type { Fuente, HogarConMiembros, Item, Perfil, Preferencias, Receta, RespuestaRecetas, Seccion } from "@/lib/tipos";
import { DialogoReceta } from "./DialogoReceta";
import { evaluarReceta } from "./evaluar";
import { TarjetaReceta } from "./TarjetaReceta";

const RAPIDOS = ["Algo rápido", "Con lo que vence", "Alto en proteína", "Liviano", "Desayuno"];

export function VistaRecetas(props: {
  hogar: HogarConMiembros;
  yo: Perfil;
  items: Item[];
  secciones: Seccion[];
  misPrefs?: Preferencias;
  kcalHoy: number;
  iniciales: Receta[];
  conIA: boolean;
  pedidoInicial: string;
}) {
  const { hogar, yo, items, secciones, misPrefs, kcalHoy, conIA } = props;
  const [pedido, setPedido] = useState(props.pedidoInicial);
  const [recetas, setRecetas] = useState<Receta[]>(props.iniciales.slice(0, 3));
  const [fuente, setFuente] = useState<Fuente | "inicial">("inicial");
  const [aviso, setAviso] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [para, setPara] = useState<string[]>(hogar.miembros.map((m) => m.id));
  const [abierta, setAbierta] = useState<Receta | null>(null);
  const [desde, setDesde] = useState(0);

  async function pedir(texto = pedido, comensales = para) {
    setCargando(true);
    setError("");
    try {
      const r = await fetch("/api/recetas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pedido: texto, para: comensales }),
      });
      if (!r.ok) throw new Error();
      const datos = (await r.json()) as RespuestaRecetas;
      setRecetas(datos.recetas);
      setFuente(datos.fuente);
      setAviso(datos.aviso ?? "");
      setDesde(0);
    } catch {
      setError("No pudimos traer recetas. Revisá tu conexión y probá de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  // Si se llegó con un pedido armado (por ejemplo desde el consejo del Chef)
  const pedido0 = useRef(props.pedidoInicial);
  useEffect(() => {
    if (pedido0.current) pedir(pedido0.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function cambiarPara(id: string) {
    const nuevo = para.includes(id) ? (para.length > 1 ? para.filter((x) => x !== id) : para) : [...para, id];
    setPara(nuevo);
    pedir(pedido, nuevo);
  }

  const esIA = fuente === "gemini" || fuente === "claude";
  const visibles = esIA ? recetas : recetas.slice(desde, desde + 3).length ? recetas.slice(desde, desde + 3) : recetas.slice(0, 3);
  const meta = misPrefs?.kcal_diarias ?? 2000;
  const pct = Math.min(kcalHoy / meta, 1);
  const C = 2 * Math.PI * 66;

  return (
    <>
      <h1 className="hello">Recetas con IA</h1>
      <p className="sub">El Chef IA te sugiere qué cocinar con lo que hay en {hogar.nombre}, priorizando lo que vence pronto.</p>

      <form className="ask" onSubmit={(e) => { e.preventDefault(); pedir(); }}>
        <Icono nombre="spark" />
        <input type="text" value={pedido} onChange={(e) => setPedido(e.target.value)} placeholder="Pedile algo al Chef IA: “algo rápido con huevos”" aria-label="Pregunta para el Chef IA" maxLength={300} />
        <button className="btn" disabled={cargando}>Preguntar</button>
      </form>
      <div className="chips">
        {RAPIDOS.map((t) => (
          <button key={t} className="chip" disabled={cargando} onClick={() => { setPedido(t); pedir(t); }}>{t}</button>
        ))}
      </div>

      <div className="dash">
        <div>
          <div className="h2" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
            <span className="row"><Icono nombre="spark" />Sugerencias del Chef IA</span>
            <button className="btn s sm" disabled={cargando} onClick={() => (esIA ? pedir() : setDesde(desde + 3))}>
              <Icono nombre="spark" />Otras ideas
            </button>
          </div>
          <div className="row" style={{ marginBottom: 16, fontSize: 14 }}>
            <span style={{ color: "var(--mute)" }}>Cocinás para:</span>
            {hogar.miembros.map((m) => (
              <button key={m.id} className={`chip ${para.includes(m.id) ? "on" : ""}`} aria-pressed={para.includes(m.id)} disabled={cargando} onClick={() => cambiarPara(m.id)}>
                {m.nombre}
              </button>
            ))}
          </div>
          {!conIA && (
            <p className="note" style={{ padding: "0 0 12px" }}>
              Modo sin IA: las ideas salen de un recetario básico. Configurá GEMINI_API_KEY o ANTHROPIC_API_KEY para recetas generadas por IA.
            </p>
          )}
          {conIA && fuente !== "inicial" && !cargando && (
            <p className="note" style={{ padding: "0 0 12px" }}>
              {fuente === "gemini" ? "Ideas generadas por Gemini." : fuente === "claude" ? "Ideas generadas por Claude." : "Ideas del recetario básico."}
            </p>
          )}
          {aviso && <p className="tip" style={{ margin: "0 0 12px", padding: "12px 16px" }}><small>{aviso}</small></p>}
          {error && <p className="error" style={{ marginBottom: 12 }}>{error}</p>}
          {cargando ? (
            <div className="empty cargando" style={{ justifyContent: "center" }}><Icono nombre="cargando" />El Chef está pensando…</div>
          ) : (
            <div className="cards">
              {visibles.length ? (
                visibles.map((r) => (
                  <TarjetaReceta key={r.nombre} receta={r} porcentaje={evaluarReceta(r, items).porcentaje} alAbrir={() => setAbierta(r)} />
                ))
              ) : (
                <div className="empty">No hay recetas que encajen. Probá con otro pedido o cambiá para quién cocinás.</div>
              )}
            </div>
          )}
        </div>

        <div className="side2" style={{ display: "grid", gap: 20 }}>
          <div className="panel">
            <h3 style={{ color: "var(--am)" }}>Meta diaria de {yo.nombre}</h3>
            <div className="ring">
              <svg width="170" height="170" viewBox="0 0 170 170" aria-hidden="true">
                <circle cx="85" cy="85" r="66" fill="none" stroke="var(--ams)" strokeWidth="13" />
                {pct > 0 && <circle cx="85" cy="85" r="66" fill="none" stroke="var(--am)" strokeWidth="13" strokeLinecap="round" strokeDasharray={`${(C * pct).toFixed(1)} ${C.toFixed(1)}`} transform="rotate(-90 85 85)" />}
              </svg>
              <div>
                <b>{(kcalHoy / 1000).toFixed(1).replace(".", ",")}k</b>
                <small>de {(meta / 1000).toFixed(1).replace(".", ",")}k kcal</small>
              </div>
            </div>
            <p style={{ margin: 0, color: "var(--am)", fontSize: 15 }}>
              {kcalHoy >= meta ? "Llegaste a tu meta de hoy. ¡Bien ahí!" : `Te quedan ${meta - kcalHoy} kcal.`}
              {misPrefs?.objetivos.length ? ` Tu objetivo: ${misPrefs.objetivos.join(", ").toLowerCase()}.` : ""}
            </p>
          </div>
        </div>
      </div>

      <DialogoReceta receta={abierta} items={items} secciones={secciones} hogarId={hogar.id} alCerrar={() => setAbierta(null)} />
    </>
  );
}
