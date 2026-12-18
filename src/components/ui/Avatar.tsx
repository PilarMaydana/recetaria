import type { Perfil } from "@/lib/tipos";

export function Avatar({ perfil, mini = false }: { perfil: Pick<Perfil, "nombre" | "color">; mini?: boolean }) {
  return (
    <span className={mini ? "mini" : "av"} style={{ background: perfil.color }} title={perfil.nombre}>
      {perfil.nombre[0]?.toUpperCase()}
    </span>
  );
}
