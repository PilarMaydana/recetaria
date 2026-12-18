"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icono } from "@/components/ui/Icono";

// Orden del menú: la alacena es la pantalla principal
export const SECCIONES_APP = [
  { ruta: "/alacena", icono: "alacena", texto: "Mi alacena", corto: "Alacena" },
  { ruta: "/lista", icono: "lista", texto: "Lista del súper", corto: "Súper" },
  { ruta: "/recetas", icono: "recetas", texto: "Recetas con IA", corto: "Recetas" },
  { ruta: "/preferencias", icono: "preferencias", texto: "Preferencias", corto: "Gustos" },
  { ruta: "/hogares", icono: "hogares", texto: "Hogares", corto: "Hogares" },
];

/** Menú de la barra lateral (computadora) */
export function MenuLateral() {
  const ruta = usePathname();
  return (
    <nav>
      {SECCIONES_APP.map((s) => (
        <Link key={s.ruta} href={s.ruta} className={ruta.startsWith(s.ruta) ? "on" : ""} aria-current={ruta.startsWith(s.ruta) ? "page" : undefined}>
          <Icono nombre={s.icono} />
          <span>{s.texto}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Barra de navegación de abajo (celular) */
export function NavInferior() {
  const ruta = usePathname();
  return (
    <nav className="bnav">
      {SECCIONES_APP.map((s) => (
        <Link key={s.ruta} href={s.ruta} className={ruta.startsWith(s.ruta) ? "on" : ""}>
          <Icono nombre={s.icono} />
          <span>{s.corto}</span>
        </Link>
      ))}
    </nav>
  );
}
