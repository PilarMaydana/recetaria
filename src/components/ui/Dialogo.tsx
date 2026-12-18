"use client";

import { useEffect, useRef } from "react";
import { Icono } from "./Icono";

/** Ventana modal basada en <dialog>. Se muestra mientras `abierto` sea true. */
export function Dialogo({
  abierto,
  titulo,
  alCerrar,
  cabecera,
  children,
}: {
  abierto: boolean;
  titulo: string;
  alCerrar: () => void;
  cabecera?: React.ReactNode;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  return (
    <dialog ref={ref} onClose={alCerrar} aria-label={titulo}>
      {abierto && (
        <>
          {cabecera}
          <div className="dh">
            <h3>{titulo}</h3>
            <button type="button" className="ib" onClick={alCerrar} aria-label="Cerrar">
              <Icono nombre="x" />
            </button>
          </div>
          <div className="db">{children}</div>
        </>
      )}
    </dialog>
  );
}
