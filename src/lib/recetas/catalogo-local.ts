import type { Receta } from "../tipos";

/**
 * Recetas de respaldo. Se usan cuando no hay clave de IA configurada
 * (ANTHROPIC_API_KEY) o si la IA no responde. Podés sumar las tuyas.
 */
type RecetaLocal = Omit<Receta, "motivo"> & { etiquetas: string[] };

const i = (nombre: string, cantidad: number, unidad: string) => ({ nombre, cantidad, unidad });

export const RECETAS_LOCALES: RecetaLocal[] = [
  { nombre: "Ensalada de quinoa con hierbas", descripcion: "Fresca, rápida y llena de proteína vegetal.", minutos: 15, dificultad: "Fácil", kcal: 420, etiquetas: ["fibra", "proteína"],
    ingredientes: [i("Quinoa", 150, "g"), i("Tomate cherry", 150, "g"), i("Pepino", 1, "u"), i("Limón", 1, "u"), i("Aceite de oliva", 20, "ml"), i("Perejil", 0, "atado")],
    pasos: ["Lavá la quinoa y hervila 12 minutos en el doble de agua.", "Cortá los tomates a la mitad y el pepino en cubos.", "Mezclá todo con perejil picado, jugo de limón y aceite.", "Salpimentá y serví tibia o fría."] },
  { nombre: "Pasta al pesto casera", descripcion: "Un clásico reconfortante con albahaca fresca.", minutos: 25, dificultad: "Media", kcal: 610, etiquetas: [],
    ingredientes: [i("Fideos", 1, "paq."), i("Albahaca", 1, "atado"), i("Ajo", 0, "cabeza"), i("Queso rallado", 40, "g"), i("Aceite de oliva", 40, "ml"), i("Nueces", 30, "g")],
    pasos: ["Hervé los fideos en abundante agua con sal.", "Procesá albahaca, ajo, nueces, queso y aceite hasta lograr una pasta.", "Escurrí los fideos y mezclalos con el pesto fuera del fuego."] },
  { nombre: "Tostadas de palta y huevo", descripcion: "Desayuno o almuerzo liviano en 10 minutos.", minutos: 10, dificultad: "Fácil", kcal: 380, etiquetas: ["desayuno", "proteína"],
    ingredientes: [i("Pan integral", 2, "u"), i("Palta", 1, "u"), i("Huevos", 2, "u"), i("Limón", 0, "u"), i("Sal", 0, "g")],
    pasos: ["Tostá el pan.", "Pisá la palta con limón y sal.", "Cociná los huevos a la plancha o pochados.", "Armá las tostadas con palta y huevo encima."] },
  { nombre: "Licuado verde", descripcion: "Espinaca, banana y avena para arrancar el día.", minutos: 5, dificultad: "Fácil", kcal: 290, etiquetas: ["desayuno", "fibra"],
    ingredientes: [i("Espinaca", 1, "atado"), i("Banana", 1, "u"), i("Leche", 250, "ml"), i("Avena", 30, "g")],
    pasos: ["Poné todo en la licuadora.", "Licuá hasta que quede cremoso y serví frío."] },
  { nombre: "Pollo al limón con arroz integral", descripcion: "Jugoso, cítrico y alto en proteína.", minutos: 35, dificultad: "Media", kcal: 560, etiquetas: ["proteína", "horno"],
    ingredientes: [i("Pechuga de pollo", 400, "g"), i("Arroz integral", 150, "g"), i("Limón", 1, "u"), i("Ajo", 0, "cabeza"), i("Aceite de oliva", 20, "ml"), i("Orégano", 0, "g")],
    pasos: ["Marinamos el pollo con limón, ajo, orégano y aceite 10 minutos.", "Hervé el arroz integral 25 minutos.", "Dorá el pollo en sartén o al horno 20 minutos.", "Serví con el arroz y más limón."] },
  { nombre: "Tortilla de papas", descripcion: "La de siempre, jugosa por dentro.", minutos: 40, dificultad: "Media", kcal: 450, etiquetas: ["proteína"],
    ingredientes: [i("Papa", 600, "g"), i("Huevos", 4, "u"), i("Cebolla", 1, "u"), i("Aceite de oliva", 60, "ml"), i("Sal", 0, "g")],
    pasos: ["Cortá papas y cebolla finas y cocinalas a fuego bajo en aceite.", "Batí los huevos con sal y mezclá con las papas.", "Cociná de un lado, dala vuelta con un plato y terminá del otro."] },
  { nombre: "Guiso de lentejas", descripcion: "Rendidor, vegano y perfecto para el frío.", minutos: 45, dificultad: "Media", kcal: 480, etiquetas: ["fibra", "proteína"],
    ingredientes: [i("Lentejas", 250, "g"), i("Zanahoria", 2, "u"), i("Cebolla", 1, "u"), i("Pimentón", 0, "g"), i("Comino", 0, "g"), i("Tomate triturado", 1, "u")],
    pasos: ["Rehogá cebolla y zanahoria picadas.", "Sumá pimentón, comino y el tomate.", "Agregá las lentejas y agua; cociná 30 minutos hasta que espese."] },
  { nombre: "Omelette de espinaca y queso", descripcion: "Proteico y listo en minutos.", minutos: 10, dificultad: "Fácil", kcal: 340, etiquetas: ["proteína", "desayuno"],
    ingredientes: [i("Huevos", 3, "u"), i("Espinaca", 1, "atado"), i("Queso cremoso", 50, "g"), i("Manteca", 10, "g")],
    pasos: ["Saltá la espinaca en manteca.", "Volcá los huevos batidos y cociná a fuego medio.", "Sumá el queso, doblá y serví."] },
  { nombre: "Bowl de arroz, atún y palta", descripcion: "Fresco y completo, ideal si te sobró arroz.", minutos: 15, dificultad: "Fácil", kcal: 520, etiquetas: ["proteína"],
    ingredientes: [i("Arroz integral", 120, "g"), i("Atún", 1, "lata"), i("Palta", 1, "u"), i("Tomate cherry", 100, "g"), i("Limón", 0, "u")],
    pasos: ["Cociná el arroz o usá el que te sobró.", "Armá el bowl con atún, palta en láminas y tomates.", "Terminá con limón y una pizca de sal."] },
  { nombre: "Milanesas de pollo con puré", descripcion: "Al horno, crocantes, con puré casero.", minutos: 50, dificultad: "Media", kcal: 690, etiquetas: ["proteína", "horno"],
    ingredientes: [i("Pechuga de pollo", 500, "g"), i("Pan rallado", 150, "g"), i("Huevos", 2, "u"), i("Papa", 600, "g"), i("Leche", 100, "ml"), i("Manteca", 20, "g")],
    pasos: ["Fileteá el pollo, pasalo por huevo y pan rallado.", "Horneá 25 minutos dándolas vuelta a la mitad.", "Hervé las papas y pisalas con leche y manteca."] },
  { nombre: "Avena con banana y canela", descripcion: "Un desayuno tibio que rinde hasta el mediodía.", minutos: 8, dificultad: "Fácil", kcal: 320, etiquetas: ["desayuno", "fibra"],
    ingredientes: [i("Avena", 60, "g"), i("Leche", 250, "ml"), i("Banana", 1, "u"), i("Canela", 0, "g")],
    pasos: ["Cociná la avena en la leche 5 minutos.", "Sumá banana en rodajas y canela."] },
  { nombre: "Fideos con salsa de tomate", descripcion: "Simple y rico, con lo que siempre hay.", minutos: 20, dificultad: "Fácil", kcal: 520, etiquetas: [],
    ingredientes: [i("Fideos", 1, "paq."), i("Tomate triturado", 1, "u"), i("Cebolla", 1, "u"), i("Ajo", 0, "cabeza"), i("Orégano", 0, "g"), i("Aceite de oliva", 20, "ml")],
    pasos: ["Rehogá cebolla y ajo en aceite.", "Sumá el tomate y el orégano, cociná 10 minutos.", "Mezclá con los fideos recién hervidos."] },
  { nombre: "Hamburguesas caseras", descripcion: "Jugosas, con pan y lo que te guste encima.", minutos: 30, dificultad: "Media", kcal: 640, etiquetas: ["proteína"],
    ingredientes: [i("Carne picada", 500, "g"), i("Huevos", 1, "u"), i("Cebolla", 1, "u"), i("Pan rallado", 50, "g"), i("Pan de hamburguesa", 4, "u")],
    pasos: ["Mezclá carne, huevo, cebolla rallada y pan rallado.", "Formá 4 medallones.", "Cocinalos 4 minutos por lado y armá las hamburguesas."] },
  { nombre: "Wok de verduras con arroz", descripcion: "Colorido, rápido y vegano.", minutos: 25, dificultad: "Fácil", kcal: 430, etiquetas: ["fibra"],
    ingredientes: [i("Arroz integral", 150, "g"), i("Zanahoria", 2, "u"), i("Zapallito", 1, "u"), i("Cebolla", 1, "u"), i("Ajo", 0, "cabeza"), i("Salsa de soja", 20, "ml")],
    pasos: ["Cortá las verduras en tiras.", "Saltealas a fuego fuerte en el wok.", "Sumá el arroz cocido y la salsa de soja."] },
];
