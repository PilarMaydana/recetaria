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
| IA | [Claude](https://www.anthropic.com) de Anthropic (opcional) | Genera las recetas |

## Cómo está organizado el código

```
recetaria/
├── supabase/
│   └── migrations/0001_esquema_inicial.sql   ← tablas, permisos y funciones de la base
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
4. Andá a **Authentication → Sign In / Providers → Email** y, para probar más rápido, apagá **Confirm email** (si lo dejás prendido, cada cuenta nueva tiene que confirmar desde su email).
5. Andá a **Authentication → URL Configuration** y en **Site URL** poné `http://localhost:3000` (cuando la publiques, la cambiás por la dirección real).

### 4. Cargá las claves

1. Copiá el archivo `.env.example` y renombrá la copia a `.env.local`.
2. En Supabase, tocá **Connect** (arriba) o andá a **Project Settings → API Keys**, y copiá:
   - la **Project URL** → en `NEXT_PUBLIC_SUPABASE_URL`
   - la **Publishable key** (empieza con `sb_publishable_`; si tu proyecto muestra la *anon key*, sirve igual) → en `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. *(Opcional, para recetas con IA de verdad)* creá una clave en [console.anthropic.com](https://console.anthropic.com) → **API Keys** y pegala en `ANTHROPIC_API_KEY`. Es un servicio pago por uso (cada pedido de recetas cuesta centavos de dólar). Sin esta clave la app funciona igual, con un recetario básico incluido.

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

La forma más simple es [Vercel](https://vercel.com) (gratis para proyectos personales): *Add New → Project*, elegís el repo `recetaria`, cargás las mismas 3 variables de `.env.local` y listo. Después, en Supabase, poné la dirección que te da Vercel en **Authentication → URL Configuration → Site URL**.

## Cómo funciona por dentro (resumen)

- **Seguridad:** cada tabla tiene reglas (*Row Level Security*) para que solo los miembros de un hogar vean y editen sus datos.
- **Reabastecer al tildar:** la función `tildar_compra` de la base suma el producto a la alacena (convierte g↔kg y ml↔L) y guarda qué cambió para poder deshacerlo al destildar.
- **Invitar:** cada hogar tiene un código (ej. `DEPTO-4821`). Quien lo use después de crear su cuenta entra al hogar.
- **Recetas:** `src/app/api/recetas/route.ts` junta la alacena y las preferencias de quienes comen y se las pasa a la IA (`src/lib/recetas/ia.ts`). Si no hay clave o la IA falla, usa `motor-local.ts`.
