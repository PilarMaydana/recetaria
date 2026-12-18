import { Encabezado, type AvisoStock } from "@/components/layout/Encabezado";
import { EnVivo } from "@/components/layout/EnVivo";
import { MenuLateral, NavInferior } from "@/components/layout/Navegacion";
import { SelectorHogar } from "@/components/layout/SelectorHogar";
import { ProveedorAvisos } from "@/components/ui/Avisos";
import { Icono } from "@/components/ui/Icono";
import { cerrarSesion } from "@/app/acciones";
import { obtenerContextoConHogar } from "@/lib/datos";
import type { Item } from "@/lib/tipos";
import { porVencer, stockBajo, textoVencimiento, vencidos } from "@/lib/utilidades";

/** Estructura común de todas las pantallas: barra lateral, encabezado y menú de abajo */
export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const { supabase, perfil, hogares, hogar } = await obtenerContextoConHogar();

  const { data } = await supabase.from("items").select("*").eq("hogar_id", hogar.id);
  const items = (data ?? []) as Item[];
  const avisos: AvisoStock[] = [
    ...vencidos(items).map((i) => ({ nombre: i.nombre, detalle: textoVencimiento(i).texto.toLowerCase(), tipo: "vencido" as const })),
    ...porVencer(items).map((i) => ({ nombre: i.nombre, detalle: textoVencimiento(i).texto.toLowerCase(), tipo: "vence" as const })),
    ...stockBajo(items, hogar.umbral_bajo)
      .filter((i) => !vencidos(items).includes(i))
      .map((i) => ({ nombre: i.nombre, detalle: i.cantidad > 0 ? "queda poco" : "agotado", tipo: "bajo" as const })),
  ];

  return (
    <ProveedorAvisos>
      <div className="app">
        <aside className="lateral">
          <div className="logo">
            <b><Icono nombre="cubiertos" /></b>
            <div><strong>RecetarIA</strong><small>Tu cocina inteligente</small></div>
          </div>
          <MenuLateral />
          <SelectorHogar hogares={hogares} activo={hogar.id} />
          <div className="sp" />
          <div className="foot">
            <form action={cerrarSesion}>
              <button><Icono nombre="salir" />Cerrar sesión</button>
            </form>
          </div>
        </aside>
        <div>
          <Encabezado hogar={hogar} yo={perfil} avisos={avisos} />
          <main>{children}</main>
        </div>
      </div>
      <NavInferior />
      <EnVivo hogarId={hogar.id} />
    </ProveedorAvisos>
  );
}
