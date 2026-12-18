"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cambiarHogar } from "@/app/acciones";
import { Avatar } from "@/components/ui/Avatar";
import { Dialogo } from "@/components/ui/Dialogo";
import { Icono } from "@/components/ui/Icono";
import type { Actividad, HogarConMiembros, Perfil } from "@/lib/tipos";
import { useAcciones } from "@/lib/useAcciones";
import { hace } from "@/lib/utilidades";
import { CrearHogar, UnirseHogar } from "./FormulariosHogar";

type Abierto = { tipo: "crear" | "unirse" } | { tipo: "invitar" | "renombrar" | "admin"; hogar: HogarConMiembros } | null;

export function VistaHogares({
  yo, hogares, activo, actividad, productos, enLista,
}: {
  yo: Perfil;
  hogares: HogarConMiembros[];
  activo: string;
  actividad: Actividad[];
  productos: Record<string, number>;
  enLista: Record<string, number>;
}) {
  const router = useRouter();
  const { supabase, ejecutar, avisar } = useAcciones(activo);
  const [abierto, setAbierto] = useState<Abierto>(null);
  const [pendiente, startTransition] = useTransition();
  const actual = hogares.find((h) => h.id === activo)!;
  const todos = new Map(hogares.flatMap((h) => h.miembros).map((m) => [m.id, m]));

  const entrar = (id: string) => startTransition(async () => {
    await cambiarHogar(id);
    avisar(`Estás en ${hogares.find((h) => h.id === id)?.nombre}`);
  });

  // Al salir el administrador, el rol pasa solo al miembro más antiguo.
  // Si sale el último miembro, el hogar se borra.
  async function salir(h: HogarConMiembros) {
    const ultimo = h.miembros.length === 1;
    const aviso = ultimo
      ? `Sos la única persona en ${h.nombre}: si salís, el hogar se borra con todo lo que tiene. ¿Seguro?`
      : `¿Seguro que querés salir de ${h.nombre}?`;
    if (!confirm(aviso)) return;
    const ok = await ejecutar(() => supabase.rpc("salir_hogar", { p_hogar: h.id }), `Saliste de ${h.nombre}`);
    if (ok) irAOtro(h.id);
  }

  function irAOtro(sinEste: string) {
    const otro = hogares.find((x) => x.id !== sinEste);
    if (otro) entrar(otro.id);
    else router.push("/bienvenida");
  }

  // ---- Acciones del administrador ----
  async function echar(h: HogarConMiembros, persona: Perfil) {
    if (!confirm(`¿Sacar a ${persona.nombre} de ${h.nombre}?`)) return;
    await ejecutar(() => supabase.rpc("echar_miembro", { p_hogar: h.id, p_usuario: persona.id }), `${persona.nombre} ya no es parte del hogar`);
  }
  async function pasarAdmin(h: HogarConMiembros, persona: Perfil) {
    if (!confirm(`¿Pasarle la administración de ${h.nombre} a ${persona.nombre}? Vas a dejar de ser administrador/a.`)) return;
    const ok = await ejecutar(() => supabase.rpc("transferir_admin", { p_hogar: h.id, p_usuario: persona.id }), `Ahora ${persona.nombre} administra el hogar`);
    if (ok) setAbierto(null);
  }
  async function nuevoCodigo(h: HogarConMiembros) {
    if (!confirm("El código actual va a dejar de servir. ¿Generar uno nuevo?")) return;
    await ejecutar(() => supabase.rpc("regenerar_codigo", { p_hogar: h.id }), "Código nuevo generado");
  }
  async function cambiarUmbral(h: HogarConMiembros, valor: number) {
    const umbral = Math.min(90, Math.max(5, Math.round(valor) || 30));
    if (umbral === h.umbral_bajo) return;
    await ejecutar(() => supabase.rpc("cambiar_umbral", { p_hogar: h.id, p_umbral: umbral }), `Aviso de poco stock: menos del ${umbral}%`);
  }
  async function borrar(h: HogarConMiembros) {
    if (prompt(`Esto borra ${h.nombre} con su alacena, lista e historial, para todos. Escribí BORRAR para confirmar.`) !== "BORRAR") return;
    const ok = await ejecutar(() => supabase.rpc("borrar_hogar", { p_hogar: h.id }), `${h.nombre} se borró`);
    if (ok) {
      setAbierto(null);
      irAOtro(h.id);
    }
  }

  async function renombrar(form: FormData) {
    if (abierto?.tipo !== "renombrar") return;
    const nombre = String(form.get("nombre")).trim();
    if (nombre && (await ejecutar(() => supabase.from("hogares").update({ nombre }).eq("id", abierto.hogar.id)))) setAbierto(null);
  }

  function copiar(codigo: string) {
    navigator.clipboard?.writeText(codigo).then(() => avisar("Código copiado"), () => avisar("No se pudo copiar, anotalo a mano", true));
  }

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h1 className="hello">Hogares</h1>
          <p className="sub">Cada hogar tiene su alacena, su lista y sus integrantes. Todos pueden agregar, editar y tildar.</p>
        </div>
        <div className="row">
          <button className="btn o" onClick={() => setAbierto({ tipo: "unirse" })}><Icono nombre="users" />Unirme con un código</button>
          <button className="btn" onClick={() => setAbierto({ tipo: "crear" })}><Icono nombre="plus" />Crear hogar</button>
        </div>
      </div>

      <div className="hgrid">
        {hogares.map((h) => (
          <section key={h.id} className={`panel hc ${h.id === activo ? "on" : ""}`}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h3>{h.nombre}</h3>
              {h.id === activo ? <span className="badge b-full">Activo</span> : (
                <button className="btn sm" disabled={pendiente} onClick={() => entrar(h.id)}>Entrar</button>
              )}
            </div>
            <p className="sub" style={{ fontSize: 15 }}>{productos[h.id] ?? 0} productos · {enLista[h.id] ?? 0} en la lista</p>
            <div style={{ margin: "10px 0" }}>
              {h.miembros.map((m) => (
                <div key={m.id} className="mem">
                  <Avatar perfil={m} />
                  <span>{m.nombre}{m.id === yo.id ? " (vos)" : ""}</span>
                  {m.id === h.admin_id && <span className="badge">Administra</span>}
                </div>
              ))}
            </div>
            <p style={{ fontSize: 14, margin: "0 0 6px" }}>Código para invitar: <span className="code">{h.codigo}</span></p>
            <p style={{ fontSize: 14, margin: "0 0 14px", color: "var(--mute)" }}>Aviso de poco stock: menos del {h.umbral_bajo}%</p>
            <div className="row">
              <button className="btn s sm" onClick={() => setAbierto({ tipo: "invitar", hogar: h })}><Icono nombre="users" />Invitar</button>
              <button className="btn s sm" onClick={() => setAbierto({ tipo: "renombrar", hogar: h })}><Icono nombre="pen" />Renombrar</button>
              {h.admin_id === yo.id && (
                <button className="btn s sm" onClick={() => setAbierto({ tipo: "admin", hogar: h })}><Icono nombre="preferencias" />Administrar</button>
              )}
              <button className="btn s sm" onClick={() => salir(h)}>Salir</button>
            </div>
          </section>
        ))}
      </div>

      <h2 className="h2"><Icono nombre="clock" />Actividad reciente en {actual.nombre}</h2>
      <div className="panel">
        <ul className="act">
          {actividad.length ? actividad.map((a) => {
            const quien = a.usuario_id ? todos.get(a.usuario_id) : undefined;
            return (
              <li key={a.id}>
                {quien && <Avatar perfil={quien} />}
                <span><b>{quien?.nombre ?? "Alguien"}</b> {a.texto}</span>
                <small>{hace(a.creado_en)}</small>
              </li>
            );
          }) : <li>Sin actividad todavía.</li>}
        </ul>
      </div>

      <Dialogo abierto={abierto?.tipo === "crear"} titulo="Crear hogar" alCerrar={() => setAbierto(null)}>
        <CrearHogar alTerminar={() => setAbierto(null)} />
      </Dialogo>
      <Dialogo abierto={abierto?.tipo === "unirse"} titulo="Unirme a un hogar" alCerrar={() => setAbierto(null)}>
        <UnirseHogar alTerminar={() => setAbierto(null)} />
      </Dialogo>
      <Dialogo abierto={abierto?.tipo === "invitar"} titulo={abierto?.tipo === "invitar" ? `Invitar a ${abierto.hogar.nombre}` : ""} alCerrar={() => setAbierto(null)}>
        {abierto?.tipo === "invitar" && (
          <>
            <p style={{ margin: 0 }}>
              Compartí este código. Quien lo use (después de crear su cuenta) entra al hogar y puede editar la alacena, la lista y las preferencias.
            </p>
            <p style={{ fontSize: 26, margin: 0 }}>
              <span className="code">{abierto.hogar.codigo}</span>{" "}
              <button className="btn s sm" onClick={() => copiar(abierto.hogar.codigo)}>Copiar</button>
            </p>
          </>
        )}
      </Dialogo>
      <Dialogo abierto={abierto?.tipo === "admin"} titulo={abierto?.tipo === "admin" ? `Administrar ${abierto.hogar.nombre}` : ""} alCerrar={() => setAbierto(null)}>
        {abierto?.tipo === "admin" && (() => {
          // Se lee el hogar actualizado (después de cada cambio se refresca la lista)
          const h = hogares.find((x) => x.id === abierto.hogar.id) ?? abierto.hogar;
          const otros = h.miembros.filter((m) => m.id !== yo.id);
          return (
            <>
              <label className="campo">
                Avisar &quot;poco stock&quot; cuando quede menos del… (%)
                <input type="number" min={5} max={90} step={5} defaultValue={h.umbral_bajo} onBlur={(e) => cambiarUmbral(h, Number(e.target.value))} />
              </label>
              <div>
                <h4 style={{ margin: "4px 0" }}>Integrantes</h4>
                {otros.length ? (
                  <ul className="act">
                    {otros.map((m) => (
                      <li key={m.id}>
                        <Avatar perfil={m} /><span>{m.nombre}</span>
                        <span className="row" style={{ marginLeft: "auto", gap: 8 }}>
                          <button className="btn s sm" onClick={() => pasarAdmin(h, m)}>Pasarle la administración</button>
                          <button className="btn s sm" onClick={() => echar(h, m)}>Sacar</button>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="note" style={{ padding: 0 }}>Todavía no hay nadie más en este hogar.</p>}
              </div>
              <div className="row">
                <button className="btn s" onClick={() => nuevoCodigo(h)}>Generar código nuevo ({h.codigo})</button>
                <button className="btn s" style={{ color: "var(--red)" }} onClick={() => borrar(h)}><Icono nombre="trash" />Borrar hogar</button>
              </div>
            </>
          );
        })()}
      </Dialogo>
      <Dialogo abierto={abierto?.tipo === "renombrar"} titulo="Renombrar hogar" alCerrar={() => setAbierto(null)}>
        {abierto?.tipo === "renombrar" && (
          <form action={renombrar} style={{ display: "grid", gap: 10 }}>
            <label>Nombre<input type="text" name="nombre" defaultValue={abierto.hogar.nombre} required maxLength={40} /></label>
            <button className="btn">Guardar</button>
          </form>
        )}
      </Dialogo>
    </>
  );
}
