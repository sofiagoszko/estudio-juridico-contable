# Documentación técnica

## Correrlo en local

Requiere Node 24.15 o posterior y npm 11.10 o posterior.

```bash
npm ci
npm run dev
```

Usar `npm ci` y no `npm install`: instala exactamente lo que dice el lockfile. Para sumar una librería, ver [seguridad.md](seguridad.md).

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Verifica los tipos y compila en `dist/` |
| `npm run preview` | Sirve `dist/` para probar el build |
| `npm test` | Corre los tests una vez |
| `npm run test:watch` | Corre los tests al guardar |
| `npm run lint` | ESLint, sin tolerar advertencias |
| `npm run typecheck` | Verifica los tipos |
| `npm run format` | Formatea con Prettier (no toca los `.md`) |

## Estructura

```text
├── docs/              Documentación y reglas de trabajo
├── public/            Archivos que se publican sin procesar (íconos)
├── shared/            Código común al frontend y al Worker
└── src/               Frontend
    ├── app/           Arranque de la aplicación y composición de las pantallas
    ├── features/      Una carpeta por funcionalidad del sitio o del panel
    ├── components/    Componentes de interfaz reutilizables, sin lógica de negocio
    ├── lib/           Integraciones y clientes, como el de la API
    ├── hooks/         Hooks de React reutilizables
    ├── utils/         Funciones puras
    └── test/          Configuración común de los tests
```

Las capas del frontend van en este orden: `app → features → components → lib → hooks → utils`.

Las carpetas sin código tienen un `.gitkeep` porque git no guarda carpetas vacías. Se borra al sumar el primer archivo.

## Alias

| Alias | Carpeta |
|---|---|
| `@/` | `src/` |
| `@shared/` | `shared/` |

Se definen en `vite.config.ts` (build y tests) y en `tsconfig.app.json` (tipos). Si se agrega uno, va en los dos.

## Tests

Cada test va al lado del archivo que prueba: `App.tsx` y `App.test.tsx`.

## Decisiones

- **Tokens de diseño en `src/index.css`**, dentro de `@theme`. Es la forma nativa de Tailwind 4 y reemplaza a `tailwind.config`. Por ahora están los colores y las familias tipográficas; el resto llega con el sistema de diseño (#12).
- **Tipografías:** hasta el #12 se ven las alternativas (Georgia y la del sistema). Nunca se cargan desde Google Fonts.
- **Versiones que no son la última:**

| Paquete | Versión | Motivo |
|---|---|---|
| `typescript` | 6.0 | `typescript-eslint` todavía no admite la 7 |
| `vitest` | 4.1 | `@cloudflare/vitest-pool-workers`, que se usa en el #3, no admite la 5 |
| `@testing-library/jest-dom` | 7.0 | La 8 exige Vitest 5 |
