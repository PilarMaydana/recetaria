"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { crearClienteNavegador } from "@/lib/supabase/cliente";

export function FormIngreso() {
  const router = useRouter();
  const [modo, setModo] = useState<"ingresar" | "registro">("ingresar");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  async function enviar(form: FormData) {
    setError("");
    setMensaje("");
    setCargando(true);
    const supabase = crearClienteNavegador();
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));

    if (modo === "ingresar") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setCargando(false);
      if (error) return setError(/confirm/i.test(error.message) ? "Primero confirmá tu email con el link que te mandamos." : "Email o contraseña incorrectos.");
      router.replace("/alacena");
      router.refresh();
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { nombre: String(form.get("nombre")).trim() },
        emailRedirectTo: `${location.origin}/auth/confirmar`,
      },
    });
    setCargando(false);
    if (error) {
      return setError(
        /registered|already/i.test(error.message) ? "Ya hay una cuenta con ese email. Probá ingresar."
        : /password/i.test(error.message) ? "La contraseña tiene que tener al menos 6 caracteres."
        : "No pudimos crear la cuenta: " + error.message,
      );
    }
    if (data.session) {
      router.replace("/bienvenida");
      router.refresh();
    } else {
      setMensaje("¡Listo! Te mandamos un email para confirmar tu cuenta. Abrí el link y volvé a ingresar.");
    }
  }

  return (
    <>
      <div className="seg" role="tablist">
        <button type="button" className={modo === "ingresar" ? "on" : ""} onClick={() => setModo("ingresar")}>Ingresar</button>
        <button type="button" className={modo === "registro" ? "on" : ""} onClick={() => setModo("registro")}>Crear cuenta</button>
      </div>
      <form action={enviar} style={{ display: "grid", gap: 14 }}>
        {modo === "registro" && (
          <label className="campo">Tu nombre<input type="text" name="nombre" required maxLength={40} autoComplete="given-name" placeholder="Ej.: Pili" /></label>
        )}
        <label className="campo">Email<input type="email" name="email" required autoComplete="email" /></label>
        <label className="campo">
          Contraseña
          <input type="password" name="password" required minLength={6} autoComplete={modo === "ingresar" ? "current-password" : "new-password"} />
        </label>
        {error && <p className="error">{error}</p>}
        {mensaje && <p className="sub" style={{ color: "var(--g)", fontWeight: 600 }}>{mensaje}</p>}
        <button className="btn" disabled={cargando}>{cargando ? "Un momento…" : modo === "ingresar" ? "Ingresar" : "Crear cuenta"}</button>
      </form>
      <p className="note" style={{ padding: 0 }}>
        Con una cuenta podés crear tu hogar o sumarte al de tu familia con un código, y pertenecer a varios hogares a la vez.
      </p>
    </>
  );
}
