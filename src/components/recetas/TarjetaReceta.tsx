import { Icono } from "@/components/ui/Icono";
import type { Receta } from "@/lib/tipos";
import { Plato } from "./Plato";

export function TarjetaReceta({ receta, porcentaje, alAbrir }: { receta: Receta; porcentaje: number; alAbrir: () => void }) {
  const alto = porcentaje >= 80;
  return (
    <article className="rc">
      <div className="pic">
        <Plato nombre={receta.nombre} />
        <span className={`match ${alto ? "" : "m"}`}><Icono nombre={alto ? "check" : "info"} />{porcentaje}% coincidencia</span>
      </div>
      <div className="bd">
        <h3>{receta.nombre}</h3>
        <p>{receta.descripcion}</p>
        <p className="why">{receta.motivo}</p>
        <div className="meta">
          <span><Icono nombre="clock" />{receta.minutos} min</span>
          <span><Icono nombre="bars" />{receta.dificultad}</span>
          <span>{receta.kcal} kcal</span>
        </div>
        <button className={`btn ${alto ? "" : "o"}`} onClick={alAbrir}>{alto ? "Ver receta" : "Ver qué falta"}</button>
      </div>
    </article>
  );
}
