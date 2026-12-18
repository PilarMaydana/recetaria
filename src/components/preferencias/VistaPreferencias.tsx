"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icono } from "@/components/ui/Icono";
import { OPCIONES } from "@/lib/catalogo";
import type { HogarConMiembros, Perfil, Preferencias } from "@/lib/tipos";
import { useAcciones } from "@/lib/useAcciones";
import { capitalizar, normalizar } from "@/lib/utilidades";

type Lista = "dietas" | "objetivos" | "alergias" | "evitar";

export function VistaPreferencias({ hogar, yo, preferencias }: { hogar: HogarConMiembros; yo: Perfil; preferencias: Preferencias[] }) {
  const { supabase, ejecutar } = useAcciones(hogar.id);
  const [elegido, setElegido] = useState(yo.id);
  const persona = hogar.miembros.find((m) => m.id === elegido) ?? yo;
  const p: Preferencias = preferencias.find((x) => x.usuario_id === persona.id) ?? {
    usuario_id: persona.id, dietas: [], alergias: [], objetivos: [], evitar: [], kcal_diarias: 2000,
  };

  // Cada persona edita solo sus preferencias; las de los demás se ven pero no se tocan
  const editable = persona.id === yo.id;

  async function guardar(cambios: Partial<Preferencias>) {
    if (!editable) return;
    await ejecutar(() => supabase.from("preferencias").update(cambios).eq("usuario_id", yo.id));
  }

  const alternar = (campo: Lista, valor: string) =>
    guardar({ [campo]: p[campo].includes(valor) ? p[campo].filter((x) => x !== valor) : [...p[campo], valor] });

  function cajaEtiquetas({ campo, titulo, sub, ejemplo }: { campo: "alergias" | "evitar"; titulo: string; sub: string; ejemplo: string }) {
    return (
      <div className="panel" key={campo}>
        <h4>{titulo}</h4>
        <p className="s">{sub}</p>
        <div className="chips">
          {p[campo].length ? p[campo].map((a) => (
            <span key={a} className="chip on">
              {a}
              {editable && <button className="x" onClick={() => alternar(campo, a)} aria-label={`Quitar ${a}`}><Icono nombre="x" /></button>}
            </span>
          )) : <span style={{ color: "var(--mute)", fontSize: 14 }}>Nada cargado.</span>}
        </div>
        {editable && <form
          className="taginp"
          action={(f) => {
            const v = capitalizar(String(f.get("valor")).trim());
            if (v && !p[campo].some((x) => normalizar(x) === normalizar(v))) guardar({ [campo]: [...p[campo], v] });
          }}
        >
          <input type="text" name="valor" placeholder={ejemplo} aria-label={titulo} maxLength={40} />
          <button className="btn s" aria-label="Agregar"><Icono nombre="plus" /></button>
        </form>}
      </div>
    );
  }

  return (
    <>
      <h1 className="hello">Preferencias</h1>
      <p className="sub">Alimentación y salud de cada persona del hogar. El Chef IA las combina cuando cocinás para varios. Cada persona edita solo las suyas.</p>

      <div className="ptabs">
        {hogar.miembros.map((m) => (
          <button key={m.id} className={m.id === persona.id ? "on" : ""} onClick={() => setElegido(m.id)}>
            <Avatar perfil={m} />{m.nombre}{m.id === yo.id ? " (vos)" : ""}
          </button>
        ))}
      </div>

      {!editable && (
        <p className="note" style={{ padding: "0 0 16px" }}>Estás viendo las preferencias de {persona.nombre}. Solo {persona.nombre} las puede cambiar.</p>
      )}
      <div className="pgrid" key={persona.id}>
        <div className="panel">
          <h4>Tipo de alimentación</h4>
          <p className="s">Las recetas que no encajan no se sugieren.</p>
          <div className="chips">
            {OPCIONES.dietas.map((o) => (
              <button key={o} className={`chip ${p.dietas.includes(o) ? "on" : ""}`} aria-pressed={p.dietas.includes(o)} disabled={!editable} onClick={() => alternar("dietas", o)}>{o}</button>
            ))}
          </div>
        </div>
        <div className="panel">
          <h4>Objetivos de salud</h4>
          <p className="s">Suben en las sugerencias las recetas que ayudan.</p>
          <div className="chips">
            {OPCIONES.objetivos.map((o) => (
              <button key={o} className={`chip ${p.objetivos.includes(o) ? "on" : ""}`} aria-pressed={p.objetivos.includes(o)} disabled={!editable} onClick={() => alternar("objetivos", o)}>{o}</button>
            ))}
          </div>
          <label className="campo" style={{ marginTop: 16 }}>
            Meta diaria (kcal)
            <input
              type="number" min={800} max={6000} step={50} defaultValue={p.kcal_diarias} disabled={!editable}
              onBlur={(e) => {
                const v = Math.min(6000, Math.max(800, Number(e.target.value) || 2000));
                if (v !== p.kcal_diarias) guardar({ kcal_diarias: v });
              }}
            />
          </label>
        </div>
        {cajaEtiquetas({ campo: "alergias", titulo: "Alergias e intolerancias", sub: `Nunca se sugieren recetas con esto para ${persona.nombre}.`, ejemplo: "Ej.: maní, mariscos" })}
        {cajaEtiquetas({ campo: "evitar", titulo: "No me gusta", sub: `El Chef IA lo evita cuando cocina para ${persona.nombre}.`, ejemplo: "Ej.: cebolla" })}
      </div>
    </>
  );
}
