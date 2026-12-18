import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CrearHogar, UnirseHogar } from "@/components/hogares/FormulariosHogar";
import { cerrarSesion } from "@/app/acciones";
import { obtenerContexto } from "@/lib/datos";

export const metadata: Metadata = { title: "Bienvenida" };

/** Primera vez: la persona todavía no pertenece a ningún hogar */
export default async function PaginaBienvenida() {
  const { perfil, hogares } = await obtenerContexto();
  if (hogares.length) redirect("/alacena");

  return (
    <div className="portada">
      <div className="box">
        <h1 className="hello" style={{ fontSize: 30 }}>¡Hola, {perfil.nombre}!</h1>
        <p className="sub" style={{ marginTop: -8 }}>Para empezar, creá tu hogar o sumate al de alguien con su código de invitación.</p>
        <div className="panel"><h3>Crear un hogar nuevo</h3><CrearHogar /></div>
        <div className="panel"><h3>Unirme con un código</h3><UnirseHogar /></div>
        <form action={cerrarSesion}><button className="link" style={{ color: "var(--mute)" }}>Cerrar sesión</button></form>
      </div>
    </div>
  );
}
