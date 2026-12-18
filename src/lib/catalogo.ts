import { normalizar } from "./utilidades";

/** Categorías del súper para agrupar la lista de compras */
export const CATEGORIAS: Record<string, string[]> = {
  Verdulería: ["palta", "banana", "tomate", "tomate cherry", "limon", "cebolla", "ajo", "papa", "zanahoria", "albahaca", "pepino", "perejil", "espinaca", "zapallito", "morron", "lechuga", "manzana", "naranja", "batata", "zapallo", "brocoli", "acelga"],
  "Lácteos y huevos": ["leche", "leche de almendras", "queso rallado", "queso cremoso", "queso", "manteca", "yogur", "huevos", "crema"],
  Carnicería: ["pechuga de pollo", "pollo", "carne picada", "carne", "milanesas", "cerdo", "pescado"],
  Panadería: ["pan", "pan integral", "pan rallado", "pan de hamburguesa", "tostadas"],
  Especias: ["sal", "pimienta", "oregano", "pimenton", "comino", "canela", "nuez moscada", "aji molido"],
  Limpieza: ["detergente", "lavandina", "esponjas", "papel de cocina", "papel higienico", "jabon"],
};

export const ORDEN_CATEGORIAS = ["Verdulería", "Lácteos y huevos", "Carnicería", "Panadería", "Almacén", "Especias", "Limpieza"];

export const ICONO_CATEGORIA: Record<string, string> = {
  Verdulería: "hoja",
  "Lácteos y huevos": "gota",
  Carnicería: "frio",
  Panadería: "alacena",
  Especias: "frasco",
  Limpieza: "gota",
  Almacén: "alacena",
};

export function categoriaDe(nombre: string) {
  const k = normalizar(nombre);
  for (const c in CATEGORIAS) if (CATEGORIAS[c].includes(k)) return c;
  return "Almacén";
}

/** Elige a qué sección del hogar conviene mandar un producto nuevo */
export function seccionSugerida(nombre: string, secciones: { id: string; nombre: string }[]) {
  const c = categoriaDe(nombre);
  const buscar = (re: RegExp) => secciones.find((s) => re.test(normalizar(s.nombre)));
  const s =
    c === "Verdulería" ? buscar(/verdu|frut/) ?? buscar(/helad/)
    : c === "Lácteos y huevos" || c === "Carnicería" ? buscar(/helad/)
    : c === "Especias" ? buscar(/especi/)
    : c === "Limpieza" ? buscar(/limp/)
    : buscar(/alacen|despens/);
  return (s ?? secciones[0])?.id ?? null;
}

// Para filtrar recetas según el tipo de alimentación
export const CARNES = ["pechuga de pollo", "pollo", "carne picada", "carne", "atun", "cerdo", "pescado", "jamon"];
export const LACTEOS = ["leche", "queso rallado", "queso cremoso", "queso", "manteca", "yogur", "crema"];
export const ANIMALES = [...CARNES, ...LACTEOS, "huevos", "miel"];
export const CON_GLUTEN = ["fideos", "pan", "pan integral", "pan rallado", "avena", "harina", "pan de hamburguesa", "salsa de soja"];

export const OPCIONES = {
  dietas: ["Vegetariana", "Vegana", "Sin TACC", "Sin lactosa", "Baja en sodio"],
  objetivos: ["Más proteína", "Más fibra", "Bajar calorías", "Comer más verduras"],
};
