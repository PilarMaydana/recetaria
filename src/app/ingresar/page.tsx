import type { Metadata } from "next";
import { FormIngreso } from "./FormIngreso";

export const metadata: Metadata = { title: "Ingresar" };

export default function PaginaIngresar() {
  return (
    <div className="portada">
      <div className="box">
        <div className="brand">
          <b><svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v7a2 2 0 0 0 4 0V3M9 10v11M17 3c-2 1.5-3 4-3 7h3v11" /></svg></b>
          <div>
            <strong>RecetarIA</strong>
            <div style={{ color: "var(--mute)" }}>Tu cocina inteligente, compartida con tu casa</div>
          </div>
        </div>
        <FormIngreso />
      </div>
    </div>
  );
}
