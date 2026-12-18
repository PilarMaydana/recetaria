"use client";

import { useTransition } from "react";
import { cambiarHogar } from "@/app/acciones";
import type { Hogar } from "@/lib/tipos";

export function SelectorHogar({ hogares, activo }: { hogares: Hogar[]; activo: string }) {
  const [pendiente, startTransition] = useTransition();
  return (
    <div className="hsel">
      <label htmlFor="hogarSel">Hogar activo</label>
      <select
        id="hogarSel"
        value={activo}
        disabled={pendiente}
        onChange={(e) => startTransition(() => cambiarHogar(e.target.value))}
      >
        {hogares.map((h) => (
          <option key={h.id} value={h.id}>{h.nombre}</option>
        ))}
      </select>
    </div>
  );
}
