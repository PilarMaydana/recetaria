// Tipos de datos que usa toda la app (reflejan las tablas de Supabase)

export type Perfil = { id: string; nombre: string; color: string };

export type Hogar = {
  id: string;
  nombre: string;
  codigo: string;
  umbral_bajo: number; // % por debajo del cual un producto tiene "poco stock"
  admin_id: string | null;
};

export type Seccion = { id: string; hogar_id: string; nombre: string; orden: number };

export type Item = {
  id: string;
  hogar_id: string;
  seccion_id: string;
  nombre: string;
  cantidad: number;
  cantidad_max: number;
  unidad: string;
  vence: string | null; // "AAAA-MM-DD"
  sugerencia_descartada?: boolean;
};

export type ItemLista = {
  id: string;
  hogar_id: string;
  nombre: string;
  cantidad: number;
  unidad: string;
  seccion_destino_id: string | null;
  sugerido: boolean;
  agregado_por: string | null;
  comprado: boolean;
  creado_en: string;
};

export type Preferencias = {
  usuario_id: string;
  dietas: string[];
  alergias: string[];
  objetivos: string[];
  evitar: string[];
  kcal_diarias: number;
};

export type Actividad = {
  id: number;
  usuario_id: string | null;
  texto: string;
  creado_en: string;
};

/** Hogar con sus miembros, para la pantalla Hogares y el selector */
export type HogarConMiembros = Hogar & { miembros: Perfil[] };

/** Receta sugerida (ya sea por la IA o por el motor local) */
export type Receta = {
  nombre: string;
  descripcion: string;
  motivo: string; // por qué se la sugerimos
  minutos: number;
  dificultad: "Fácil" | "Media" | "Difícil";
  kcal: number; // por porción
  ingredientes: { nombre: string; cantidad: number; unidad: string }[];
  pasos: string[];
};

/** Quién generó las recetas: Gemini, Claude o el recetario básico incluido */
export type Fuente = "gemini" | "claude" | "local";
export type RespuestaRecetas = { recetas: Receta[]; fuente: Fuente; aviso?: string };
