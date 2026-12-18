"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icono } from "@/components/ui/Icono";
import { cerrarSesion } from "@/app/acciones";
import type { HogarConMiembros, Perfil } from "@/lib/tipos";

export type AvisoStock = { nombre: string; detalle: string; tipo: "vence" | "vencido" | "bajo" };

export function Encabezado({ hogar, yo, avisos }: { hogar: HogarConMiembros; yo: Perfil; avisos: AvisoStock[] }) {
  const [abierto, setAbierto] = useState<"avisos" | "cuenta" | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  // Cerrar los paneles al tocar afuera
  useEffect(() => {
    const cerrar = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(null);
    };
    document.addEventListener("click", cerrar);
    return () => document.removeEventListener("click", cerrar);
  }, []);

  return (
    <header className="encabezado" ref={ref}>
      <Link className="hchip" href="/hogares">
        <Icono nombre="hogares" />
        {hogar.nombre}
      </Link>
      <span className="avs">
        {hogar.miembros.map((m) => <Avatar key={m.id} perfil={m} />)}
      </span>
      <div className="sp" />
      <Link className="btn" href="/alacena?agregar=1">
        <Icono nombre="plus" />
        <span>Agregar ingrediente</span>
      </Link>
      <button className="ib" aria-label="Avisos" onClick={() => setAbierto(abierto === "avisos" ? null : "avisos")}>
        <Icono nombre="bell" />
        {avisos.length > 0 && <span className="dot">{avisos.length}</span>}
      </button>
      <button className="ib" aria-label="Mi cuenta" onClick={() => setAbierto(abierto === "cuenta" ? null : "cuenta")}>
        <Avatar perfil={yo} />
      </button>

      {abierto === "avisos" && (
        <div className="avisos">
          <div className="panel" style={{ boxShadow: "0 12px 32px rgb(0 0 0/.18)" }}>
            <h3>Avisos</h3>
            {avisos.length ? (
              <ul className="act">
                {avisos.map((a) => (
                  <li key={a.tipo + a.nombre}>
                    <Icono nombre={a.tipo === "bajo" ? "alacena" : a.tipo === "vencido" ? "trash" : "clock"} />
                    <span><b>{a.nombre}</b> · {a.detalle}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="sub">No hay avisos.</p>
            )}
            {avisos.some((a) => a.tipo === "bajo") && (
              <Link className="btn o sm" style={{ marginTop: 12, width: "100%" }} href="/lista?sumarBajos=1" onClick={() => setAbierto(null)}>
                Sumar lo que falta a la lista
              </Link>
            )}
          </div>
        </div>
      )}

      {abierto === "cuenta" && (
        <div className="avisos">
          <div className="panel" style={{ boxShadow: "0 12px 32px rgb(0 0 0/.18)", display: "grid", gap: 10 }}>
            <div className="row"><Avatar perfil={yo} /><b>{yo.nombre}</b></div>
            <Link className="btn s" href="/preferencias">Mis preferencias</Link>
            <form action={cerrarSesion}>
              <button className="btn s" style={{ width: "100%" }}>
                <Icono nombre="salir" />Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}
