import { Icono } from "@/components/ui/Icono";
import type { Item, Seccion } from "@/lib/tipos";
import { estadoStock, formatearCantidad, iconoSeccion, textoVencimiento } from "@/lib/utilidades";

export function TarjetaItem({
  item,
  seccion,
  umbral,
  alSumar,
  alRestar,
  alEditar,
}: {
  item: Item;
  seccion?: Seccion;
  umbral: number;
  alSumar: () => void;
  alRestar: () => void;
  alEditar: () => void;
}) {
  const e = estadoStock(item, umbral);
  const v = textoVencimiento(item);
  const icono = iconoSeccion(seccion?.nombre ?? "");
  return (
    <article className="item">
      <div className="ihead">
        <span className="ico"><Icono nombre={icono} /></span>
        <span className={`badge ${e.clase}`}>{e.clase === "b-low" ? "⚠ " : ""}{e.texto}</span>
      </div>
      <h3><button className="nm" onClick={alEditar}>{item.nombre}</button></h3>
      <p className="where"><Icono nombre={icono} />{seccion?.nombre ?? "Sin sección"}</p>
      <div className="bar"><i style={{ width: `${Math.min(e.ratio * 100, 100)}%`, background: e.color }} /></div>
      <div className="ifoot"><span className={v.urgente ? "r" : ""}>{v.texto}</span></div>
      <div className="qty">
        <button className="ib" onClick={alRestar} aria-label={`Restar ${item.nombre}`}><Icono nombre="minus" /></button>
        <span>{formatearCantidad(item.cantidad, item.unidad)}</span>
        <button className="ib" onClick={alSumar} aria-label={`Sumar ${item.nombre}`}><Icono nombre="plus" /></button>
        <button className="ib ed" onClick={alEditar} aria-label={`Editar ${item.nombre}`}><Icono nombre="pen" /></button>
      </div>
    </article>
  );
}
