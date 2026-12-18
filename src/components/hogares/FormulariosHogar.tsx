"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cambiarHogar } from "@/app/acciones";
import { crearClienteNavegador } from "@/lib/supabase/cliente";

/** Formularios para crear un hogar o unirse con un código. Se usan en Hogares y en Bienvenida. */
export function CrearHogar({ alTerminar }: { alTerminar?: () => void }) {
  return <FormHogar modo="crear" alTerminar={alTerminar} />;
}
export function UnirseHogar({ alTerminar }: { alTerminar?: () => void }) {
  return <FormHogar modo="unirse" alTerminar={alTerminar} />;
}

function FormHogar({ modo, alTerminar }: { modo: "crear" | "unirse"; alTerminar?: () => void }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pendiente, startTransition] = useTransition();

  async function enviar(form: FormData) {
    setError("");
    const valor = String(form.get("valor")).trim();
    if (!valor) return;
    const supabase = crearClienteNavegador();
    const { data, error } =
      modo === "crear"
        ? await supabase.rpc("crear_hogar", { p_nombre: valor })
        : await supabase.rpc("unirse_hogar", { p_codigo: valor });
    if (error || !data) {
      setError(modo === "unirse" ? "No encontramos un hogar con ese código." : "No se pudo crear el hogar.");
      return;
    }
    startTransition(async () => {
      await cambiarHogar(data as string);
      alTerminar?.();
      router.push("/alacena");
    });
  }

  return (
    <form action={enviar} style={{ display: "grid", gap: 10 }}>
      <label className="campo">
        {modo === "crear" ? "Nombre del hogar" : "Código de invitación"}
        <input type="text" name="valor" required maxLength={40} placeholder={modo === "crear" ? "Ej.: Casa de la playa" : "Ej.: FAMI-1937"} />
      </label>
      {modo === "crear" && (
        <p className="note" style={{ padding: 0 }}>Arranca con 5 secciones: Heladera, Alacena, Especias, Freezer y Verdulería. Podés renombrarlas.</p>
      )}
      {error && <p className="error">{error}</p>}
      <button className={`btn ${modo === "unirse" ? "o" : ""}`} disabled={pendiente}>{modo === "crear" ? "Crear hogar" : "Unirme"}</button>
    </form>
  );
}
