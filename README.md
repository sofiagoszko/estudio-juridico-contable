# Estudio Integral — Sitio jurídico-contable

[![CI](https://github.com/sofiagoszko/estudio-juridico-contable/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/sofiagoszko/estudio-juridico-contable/actions/workflows/ci.yml)

Sitio de un estudio con dos áreas, jurídica y contable e impositiva, y un panel para que las profesionales editen el contenido.

## Qué hace

**El sitio público:**

- Presenta los servicios de cada área, a las dos profesionales y los datos de contacto.
- Recibe consultas por un formulario, que llegan por mail a la profesional del área elegida.
- Abre WhatsApp con un mensaje ya escrito para cada servicio.
- Publica la política de privacidad y el aviso legal.

**El panel (`/admin`):**

- Edita los textos, los servicios, las fotos y los datos para buscadores.
- Guarda cada sección por separado. El cambio se publica solo, sin volver a desplegar.
- Se entra con un código que llega por mail o con una llave de acceso (passkey), sin contraseñas.

## Arquitectura

Un único Cloudflare Worker sirve el sitio, el panel y la API. No hay servidores aparte ni base de datos externa.

```mermaid
flowchart LR
    visitante([Visitante])
    profesional([Profesional])
    access[Cloudflare Access]

    subgraph worker [Cloudflare Worker]
        sitio[Sitio y panel en React]
        api[API con Hono]
    end

    kv[(KV: contenido y versiones)]
    media[(R2: imágenes)]
    respaldos[(R2: respaldo diario)]
    turnstile[Turnstile]
    gmail[API de Gmail]

    visitante --> sitio
    visitante -- formulario --> api
    profesional -- "/admin" --> access
    access -- sesión firmada --> sitio
    access -- sesión firmada --> api
    api --> kv
    api --> media
    api -- una vez por día --> respaldos
    api -- antispam --> turnstile
    api -- consulta --> gmail
```

| Componente | Para qué |
|---|---|
| React, Vite, TypeScript y Tailwind CSS | El sitio y el panel |
| Cloudflare Worker con Hono | Sirve los archivos, la API y los datos para buscadores |
| Zod (`shared/`) | Las mismas reglas de validación en el navegador y en el Worker |
| Cloudflare KV | El contenido, una clave por sección, con sus últimas 5 versiones |
| Cloudflare R2 | Las imágenes y el respaldo diario, en buckets separados |
| Cloudflare Access | El login del panel. El Worker verifica cada sesión |
| Turnstile y la API de Gmail | El antispam y el envío del formulario |

## Correrlo en local

Requiere Node 24.15 o posterior y npm 11.10 o posterior. No hace falta una cuenta de Cloudflare.

1. Instalar las dependencias, con `npm ci` y no con `npm install`:

   ```bash
   npm ci
   ```

2. Copiar `.dev.vars.example` como `.dev.vars` y completar estas líneas. Así se entra al panel sin login y el formulario funciona sin mandar mails:

   ```text
   TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
   ADMIN_NAMES={"desarrollo@example.com":"Desarrollo"}
   CONTACT_EMAILS={"juridica":"prueba1@example.com","contable":"prueba2@example.com"}
   DEV_AUTH_BYPASS=true
   DEV_FAKE_EMAIL=true
   ```

3. Cargar las imágenes de ejemplo. Solo la primera vez:

   ```bash
   npm run media:local
   ```

4. Arrancar:

   ```bash
   npm run dev
   ```

El sitio queda en `http://localhost:5173` y el panel, en `http://localhost:5173/admin`.

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm test` | Tests del frontend y del Worker |
| `npm run test:e2e` | Flujos críticos en un navegador real. La primera vez, correr antes `npx playwright install chromium` |
| `npm run lint` y `npm run typecheck` | Controles del código |
| `npm run format` | Formatea el código |
| `npm run build` y `npm run preview` | Compila y sirve la versión de producción |
| `npm run deploy` | Publica en Cloudflare. Antes, seguir [docs/implementacion.md](docs/implementacion.md) |

La lista completa: [docs/tecnica.md](docs/tecnica.md#scripts).

## Ramas

- **`main`:** lo que está en producción. Recibe cambios solo desde `dev`, al publicar una versión.
- **`dev`:** el desarrollo integrado.
- **`feat/…`, `fix/…` y `chore/…`:** una por issue. Salen de `dev` y vuelven a `dev` por pull request.

Los detalles, con las reglas de los commits: [CONTRIBUTING.md](CONTRIBUTING.md).

## Documentación

| Documento | Para qué |
|---|---|
| [docs/producto.md](docs/producto.md) | Guía del panel para las profesionales. Es también la página de Ayuda |
| [docs/implementacion.md](docs/implementacion.md) | Publicar el sitio, configurar los servicios, respaldos y restauración |
| [docs/tecnica.md](docs/tecnica.md) | Cómo está hecho y cómo sumar un campo o una sección |
| [docs/seguridad.md](docs/seguridad.md) | Amenazas, controles, datos personales y dependencias |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Ramas, commits y pull requests |
| [docs/AGENTS.md](docs/AGENTS.md) | Reglas para asistentes de IA |
