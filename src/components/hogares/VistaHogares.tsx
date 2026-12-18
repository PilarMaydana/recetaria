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

type Abierto = { tipo: "crear" | "unirse" } | { tipo: "invitar" | "renombrar"; hogar: HogarConMiembros } | null;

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

  async function salir(h: HogarConMiembros) {
    if (!confirm(`¿Seguro que querés salir de ${h.nombre}?`)) return;
    const ok = await ejecutar(() => supabase.from("miembros_hogar").delete().eq("hogar_id", h.id).eq("usuario_id", yo.id), `Saliste de ${h.nombre}`);
    if (ok) {
      const otro = hogares.find((x) => x.id !== h.id);
      if (otro) entrar(otro.id);
      else router.push("/bienvenida");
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
                <div key={m.id} className="mem"><Avatar perfil={m} /><span>{m.nombre}{m.id === yo.id ? " (vos)" : ""}</span></div>
              ))}
            </div>
            <p style={{ fontSize: 14, margin: "0 0 14px" }}>Código para invitar: <span className="code">{h.codigo}</span></p>
            <div className="row">
              <button className="btn s sm" onClick={() => setAbierto({ tipo: "invitar", hogar: h })}><Icono nombre="users" />Invitar</button>
              <button className="btn s sm" onClick={() => setAbierto({ tipo: "renombrar", hogar: h })}><Icono nombre="pen" />Renombrar</button>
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
