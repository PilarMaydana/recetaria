# RecetarIA 🍳

Tu cocina inteligente: cargá la alacena de tu casa, armá la lista del súper y pedile recetas a la IA con lo que tenés.

- **Mi alacena (pantalla principal):** el stock de la casa en hasta 5 secciones con el nombre que quieras (Heladera, Alacena, Especias y 2 más).
- **Lista del súper:** al tildar un producto, se suma solo a la alacena. Si lo destildás, se descuenta.
- **Recetas con IA:** un módulo aparte. El Chef IA sugiere recetas con lo que hay, priorizando lo que vence pronto y respetando las preferencias de cada persona.
- **Preferencias:** dietas, alergias, cosas que no te gustan, objetivos de salud y meta de calorías.
- **Hogares:** varias personas por hogar, todas pueden editar todo. Una persona puede estar en varios hogares y cambiar entre ellos.
- Funciona en la compu y en el navegador del celular, y los cambios de los demás aparecen en vivo.

---

## Con qué está hecha

| Parte | Herramienta | Para qué |
|---|---|---|
| Web | [Next.js 16](https://nextjs.org) + React + TypeScript | Las pantallas y el servidor |
| Base de datos y login | [Supabase](https://supabase.com) (plan gratis) | Guarda todo, maneja las cuentas con email y contraseña |
| IA | [Gemini](https://aistudio.google.com) de Google y [Claude](https://www.anthropic.com) de Anthropic (las dos opcionales) | Generan las recetas |

## Cómo está organizado el código

```
recetaria/
├── supabase/
│   └── migrations/
│       ├── 0001_esquema_inicial.sql      ← tablas, permisos y funciones de la base
│       └── 0002_reglas_de_negocio.sql    ← administrador, avisos de stock, vencidos, límite de IA
├── src/
│   ├── app/                      ← cada carpeta es una pantalla (una URL)
│   │   ├── (app)/                ← pantallas con menú (requieren sesión)
│   │   │   ├── layout.tsx        ← barra lateral, encabezado y menú del celular
│   │   │   ├── alacena/          ← /alacena  (pantalla principal)
│   │   │   ├── lista/            ← /lista
│   │   │   ├── recetas/          ← /recetas
│   │   │   ├── preferencias/     ← /preferencias
│   │   │   └── hogares/          ← /hogares
│   │   ├── ingresar/             ← login y registro
│   │   ├── bienvenida/           ← primera vez: crear o unirse a un hogar
│   │   ├── auth/confirmar/       ← link del email de confirmación
│   │   ├── api/recetas/          ← el servidor le pide recetas a la IA
│   │   ├── acciones.ts           ← cambiar de hogar, cerrar sesión
│   │   └── globals.css           ← todos los estilos (colores, responsive)
│   ├── components/               ← piezas de cada pantalla
│   │   ├── alacena/  lista/  recetas/  preferencias/  hogares/
│   │   ├── layout/               ← menú, encabezado, selector de hogar
│   │   └── ui/                   ← íconos, diálogos, avisos, avatares
│   ├── lib/
│   │   ├── supabase/             ← conexión a la base (navegador y servidor)
│   │   ├── recetas/              ← IA (ia.ts) y recetario de respaldo (motor-local.ts)
│   │   ├── datos.ts              ← carga usuario, hogares y hogar activo
│   │   ├── tipos.ts              ← forma de los datos
│   │   ├── catalogo.ts           ← categorías del súper, dietas, objetivos
│   │   └── utilidades.ts         ← fechas, cantidades, estado del stock
│   └── proxy.ts                  ← manda a /ingresar a quien no inició sesión
└── .env.example                  ← plantilla de las claves
```

---

## Ponerla en marcha en tu compu (paso a paso)

### 1. Instalá lo necesario (una sola vez)

- **Node.js 20 o más nuevo:** bajalo de [nodejs.org](https://nodejs.org) (versión LTS).
- **Git:** [git-scm.com](https://git-scm.com).
- **Antigravity** (o cualquier editor, como VS Code).

### 2. Abrí el proyecto en Antigravity

1. En Antigravity, abrí la paleta de comandos y elegí **Git: Clone** (o desde la pantalla de inicio, *Clone repository*).
2. Pegá `https://github.com/PilarMaydana/recetaria` y elegí una carpeta.
3. Abrí la terminal integrada (menú **Terminal → New Terminal**) y corré:

```bash
npm install
```

### 3. Creá la base de datos en Supabase (gratis)

1. Entrá a [supabase.com](https://supabase.com), creá una cuenta y un proyecto nuevo (anotá la contraseña de la base, aunque no la vas a necesitar acá).
2. En el panel del proyecto, andá a **SQL Editor → New query**.
3. Abrí el archivo `supabase/migrations/0001_esquema_inicial.sql`, copiá todo su contenido, pegalo y tocá **Run**. Tiene que decir *Success*.
4. Hacé lo mismo con `supabase/migrations/0002_reglas_de_negocio.sql` (en una consulta nueva). Siempre en orden: primero 0001, después 0002. Si ya tenías la base creada con la 0001, corré solo la 0002.
5. Andá a **Authentication → Sign In / Providers → Email** y, para probar más rápido, apagá **Confirm email** (si lo dejás prendido, cada cuenta nueva tiene que confirmar desde su email).
6. Andá a **Authentication → URL Configuration** y en **Site URL** poné `http://localhost:3000` (cuando la publiques, la cambiás por la dirección real).

### 4. Cargá las claves

1. Copiá el archivo `.env.example` y renombrá la copia a `.env.local`.
2. En Supabase, tocá **Connect** (arriba) o andá a **Project Settings → API Keys**, y copiá:
   - la **Project URL** → en `NEXT_PUBLIC_SUPABASE_URL`
   - la **Publishable key** (empieza con `sb_publishable_`; si tu proyecto muestra la *anon key*, sirve igual) → en `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. *(Opcional, recomendado)* **Gemini**, la IA principal para recetas: entrá a [aistudio.google.com](https://aistudio.google.com) con tu cuenta de Google → **Get API key → Create API key** y pegala en `GEMINI_API_KEY`. Tiene un nivel gratuito. Ojo: la suscripción a Gemini Pro (la app de Gemini) **no** trae una clave de API; la clave sale siempre de AI Studio.
4. *(Opcional)* **Claude**, la IA de respaldo: creá una clave en [console.anthropic.com](https://console.anthropic.com) → **API Keys** y pegala en `ANTHROPIC_API_KEY`. Es pago por uso (centavos de dólar por pedido). Se usa solo si Gemini no está o falla, y como máximo **5 veces por día por hogar** (lo cambiás con `LIMITE_DIARIO_CLAUDE`).

Sin ninguna de las dos claves la app funciona igual, con un recetario básico incluido. El orden es: Gemini → Claude (hasta el límite del día) → recetario básico.

> ⚠️ `.env.local` tiene tus claves: **nunca** lo subas a GitHub (ya está excluido en `.gitignore`).

### 5. Arrancá la app

```bash
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000), creá tu cuenta y tu hogar. Cada vez que guardes un archivo, la página se actualiza sola.

**Para probarla en el celular:** con la compu y el celu en el mismo wifi, abrí en el celu la dirección *Network* que muestra la terminal (algo como `http://192.168.0.10:3000`).

---

## Comandos útiles

| Comando | Qué hace |
|---|---|
| `npm run dev` | Arranca la app en modo desarrollo |
| `npm run build` | Arma la versión final (sirve para chequear que no haya errores) |
| `npm run lint` | Revisa el código buscando problemas |

## Subir cambios a GitHub desde Antigravity

1. En el panel **Source Control** (ícono de ramitas) vas a ver los archivos que cambiaste.
2. Escribí un mensaje (ej.: "Cambio colores de la alacena") y tocá **Commit**.
3. Tocá **Sync / Push** para subirlo.

Conviene trabajar en una rama nueva para cada cambio y abrir un *Pull Request* en GitHub para revisarlo antes de juntarlo con `main`.

## Publicarla en internet (cuando quieras)

La forma más simple es [Vercel](https://vercel.com) (gratis para proyectos personales): *Add New → Project*, elegís el repo `recetaria`, cargás las mismas variables de `.env.local` y listo. Después, en Supabase, poné la dirección que te da Vercel en **Authentication → URL Configuration → Site URL**.

## Cómo funciona por dentro (resumen)

- **Seguridad:** cada tabla tiene reglas (*Row Level Security*) para que solo los miembros de un hogar vean y editen sus datos.
- **Reabastecer al tildar:** la función `tildar_compra` de la base suma el producto a la alacena (convierte g↔kg y ml↔L) y guarda qué cambió para poder deshacerlo al destildar.
- **Invitar:** cada hogar tiene un código (ej. `DEPTO-4821`). Quien lo use después de crear su cuenta entra al hogar.
- **Recetas:** `src/app/api/recetas/route.ts` junta la alacena (sin lo vencido) y las preferencias de quienes comen, y prueba en orden Gemini (`src/lib/recetas/gemini.ts`), Claude (`src/lib/recetas/ia.ts`) y el recetario básico (`motor-local.ts`). La base cuenta los pedidos por hogar y por día en la tabla `uso_ia`.
- **Poco stock:** un producto está *Bajo* cuando queda menos del 30% de su máximo. El administrador del hogar puede cambiar ese porcentaje en **Hogares → Administrar**.
- **Lista automática:** cuando un producto pasa a *Bajo* o *Agotado*, se agrega solo a la lista como sugerido. Si alguien lo quita, no vuelve a aparecer hasta que el producto se reponga y vuelva a bajar.
- **Vencidos:** lo vencido no cuenta como stock ni se usa en recetas. En la alacena aparece un aviso con **Lo tiré** (queda en 0) o **Sigue bien** (le cambiás la fecha o le sacás el vencimiento).
- **Administrador:** quien crea el hogar lo administra. Solo esa persona puede sacar miembros, generar un código nuevo, cambiar el porcentaje de poco stock, borrar el hogar y pasarle la administración a otra persona. Todo lo demás lo edita cualquiera. Si se va, la administración pasa al miembro más antiguo.
- **Preferencias:** cada persona edita solo las suyas; las de los demás se ven pero no se tocan.
