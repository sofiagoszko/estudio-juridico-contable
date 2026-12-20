# Documentación técnica

## Correrlo en local

Requiere Node 24.15 o posterior y npm 11.10 o posterior.

```bash
npm ci
npm run dev
```

Usar `npm ci` y no `npm install`: instala exactamente lo que dice el lockfile. Para sumar una librería, ver [seguridad.md](seguridad.md).

El sitio y la API corren juntos en `http://localhost:5173`. KV y R2 se simulan en la computadora, sin cuenta de Cloudflare, y guardan sus datos en `.wrangler/`.

La primera vez, y cada vez que se borre `.wrangler/state/`, cargar las imágenes de ejemplo en el R2 local:

```bash
npm run media:local
```

### Secretos locales

Copiar `.dev.vars.example` como `.dev.vars` y completar los valores ahí. Git ignora `.dev.vars`. Mientras falten, Wrangler muestra una advertencia, pero el proyecto arranca igual.

Para usar la API del panel en local, poner `DEV_AUTH_BYPASS=true` y reiniciar `npm run dev`. Simula la sesión de `desarrollo@example.com`, porque Cloudflare Access no existe en local. Sin eso, `/api/admin/*` responde 401.

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo: sitio y Worker |
| `npm run build` | Verifica los tipos y compila en `dist/` con la configuración de producción |
| `npm run preview` | Sirve `dist/` para probar el build |
| `npm run deploy` | Compila y publica en Cloudflare. No usarlo antes del #34 |
| `npm test` | Corre todos los tests una vez |
| `npm run test:watch` | Corre los tests al guardar |
| `npm run test:worker` | Corre solo los tests del Worker |
| `npm run lint` | ESLint, sin tolerar advertencias |
| `npm run typecheck` | Verifica los tipos |
| `npm run types:worker` | Regenera `worker-configuration.d.ts`. Correrlo después de cambiar `wrangler.jsonc` |
| `npm run media:local` | Sube las imágenes de `shared/content/media/` al R2 local |
| `npm run format` | Formatea con Prettier (no toca los `.md`) |

## Estructura

```text
├── docs/              Documentación y reglas de trabajo
├── public/            Archivos que se publican sin procesar (íconos y logo)
├── shared/            Código común al frontend y al Worker
│   └── content/       Esquema del contenido del sitio y JSON de ejemplo
│       └── media/     Imágenes del contenido de ejemplo, para el R2 local
├── src/               Frontend
│   ├── index.css      Tokens de diseño y estilos globales
│   ├── config.ts      Valores fijos: tiempos, distancias y opciones de los formularios
│   ├── app/           Arranque de la aplicación y composición de las pantallas
│   ├── features/      Una carpeta por funcionalidad del sitio o del panel
│   ├── components/    Componentes de interfaz reutilizables, sin lógica de negocio
│   ├── lib/           Integraciones y clientes, como el de la API
│   ├── hooks/         Hooks de React reutilizables
│   ├── utils/         Funciones puras
│   └── test/          Configuración común de los tests
└── worker/            API
    ├── index.ts       Arma la aplicación y monta las rutas
    ├── app-env.ts     Tipos del contexto de Hono: bindings y variables de la petición
    ├── config.ts      Valores fijos: límites y usuario simulado de local
    ├── routes/        Rutas y los middlewares que lleva cada una
    ├── controllers/   Pasan de la petición al service y del resultado a la respuesta
    ├── services/      Reglas de negocio
    ├── repositories/  Lectura y escritura en KV y R2
    ├── models/        Tipos y errores del dominio
    ├── middlewares/   Lo que se repite entre rutas: autenticación, validación, errores
    └── test/          Datos y claves de prueba que comparten los tests
```

Las capas van en este orden:

- Frontend: `app → features → components → lib → hooks → utils`.
- Worker: `routes → controllers → services → repositories → models`.

Las carpetas sin código tienen un `.gitkeep` porque git no guarda carpetas vacías. Se borra al sumar el primer archivo.

## Sistema de diseño

Los tokens están en `src/index.css`, dentro de `@theme`, y salen de la hoja de estilos de la maqueta. Tailwind genera una clase por cada uno: `--color-night-900` da `bg-night-900` y `--text-h2` da `text-h2`.

- **Móvil y escritorio:** los tamaños de texto y los espaciados `gutter`, `section`, `section-gap` y `header` cambian solos a partir de 721 px. Se usa `text-h2` o `py-section`, sin repetir la clase con `md:`.
- **Cortes:** `md` es 721 px y `lg`, 981 px, como en la maqueta. No son los de Tailwind.
- **Foco:** el anillo es global, no hay que agregarlo en cada componente. Sobre un fondo azul o una foto, el contenedor lleva la clase `on-night` y el anillo pasa a blanco; `on-light` lo vuelve a azul, como en el panel blanco del menú móvil. En las filas de ese menú va por dentro, porque ocupan todo el ancho y por fuera se cortaría.
- **Movimiento:** solo se animan los colores, en 150 ms. La excepción es el [esqueleto de carga](#carga-del-contenido), que late en 1,6 s, también solo con color. Con `prefers-reduced-motion` no se anima nada y el scroll es inmediato.

### Componentes

Están en `src/components/` y no aceptan `className`: lo que cambia se elige con propiedades, para que todo se vea igual.

| Componente | Uso |
|---|---|
| `Button` | Acciones. `sending` lo deshabilita y muestra "Enviando…" |
| `ButtonLink` | Un enlace con aspecto de botón |
| `Link` | Enlaces: en texto (`text`), de navegación (`nav`), acciones de tarjeta (`action`), datos de contacto (`contact`) y pie (`footer`). Todos miden 44 px de alto, salvo `text` |
| `Card` | Tarjeta de servicio. `actions` queda siempre abajo si la tarjeta se estira |
| `SectionLabel` | Rótulo corto arriba de un título. En la maqueta se llama *eyebrow* |
| `CopyButton` | Copia `value`. `description` completa el nombre para lectores de pantalla: "Copiar teléfono del área jurídica" |
| `Section` | Sección con ancla, título y descripción. Ya descuenta el alto del encabezado |
| `RichText` | Muestra un [texto con formato](#texto-con-formato) del contenido |
| `Container` | Ancho máximo de 1200 px y margen lateral |
| `icons.tsx` | Íconos de la maqueta en SVG |

`Button` y `ButtonLink` tienen cuatro variantes: `primary` y `secondary`, y para usar sobre una foto, `light` y `ghost`. El tamaño `small` mide 44 px de alto.

## Páginas

`src/app/App.tsx` elige qué mostrar según la dirección:

| Dirección | Página |
|---|---|
| `/privacidad`, con o sin barra final | `src/features/privacy/PrivacyPage.tsx` |
| Cualquier otra | Inicio |

Pasar de una a otra es una carga normal del navegador. No hace falta una librería de ruteo: son dos páginas, y así funcionan solos el botón Atrás, las anclas y abrir en otra pestaña.

### Carga del contenido

Las páginas se dibujan con el contenido de `GET /api/content`. Lo pide `fetchContent`, de `src/lib/content-api.ts`, y lo valida con el esquema compartido: una respuesta que no valida cuenta como error, igual que un error de red o de la API.

`useContent`, de `src/hooks/`, tiene tres estados:

| Estado | Qué se ve |
|---|---|
| Cargando | Un esqueleto (`src/features/content-status/LoadingScreen.tsx`) |
| Error | `ContentErrorScreen`: un mensaje, el botón "Reintentar" y un mail de contacto |
| Listo | La página |

- **Siempre esqueleto, nunca un spinner.** Ocupa lo mismo que la página para que nada salte al aparecer el contenido: la portada y su esqueleto comparten las medidas en `HERO_FRAME`, de `Hero.tsx`. Las barras laten con un cambio de color (`skeleton` y `skeleton-on-night`, en `src/index.css`) y quedan quietas con `prefers-reduced-motion`. Los lectores de pantalla escuchan "Cargando…".
- **"Reintentar"** vuelve a pedir el contenido. No hay reintentos automáticos ni un límite.
- **El mail de la pantalla de error** está en `FALLBACK_CONTACT_EMAIL`, en `src/config.ts`, y no sale de la API: si la API falla, es lo único que tiene quien quería consultar. **Es provisorio**: hay que cambiarlo por el real antes de publicar.
- **`App` recibe la función de carga** (`loadContent`). En la página usa `fetchContent`; los tests le pasan una propia.

**Para sumar una página**, como `/admin`: agregar su dirección en `navigation.ts` y su caso en `App.tsx`. El Worker no cambia, porque ya responde con `index.html`.

## Encabezado y navegación

Está en `src/features/layout/`. `navigation.ts` define las direcciones, las anclas y los grupos de servicios que comparten el menú de escritorio y el móvil.

- **Enlaces a una sección:** los del encabezado, el menú y el pie se arman con `sectionHref()`. Las secciones están solo en el inicio, así que desde otra página el enlace es `/#contacto` y no `#contacto`.
- **Encabezado:** transparente arriba de todo. Pasa a azul al bajar 24 px o al abrir el menú móvil. En una página sin portada va siempre azul, con `solidHeader` en `SiteLayout`, porque sus letras blancas no se leerían sobre un fondo claro.
- **Desplegables:** se abren con clic, teclado o mouse, y nunca hay dos abiertos. Se cierran con Escape, al hacer clic afuera, al elegir un servicio y cuando el foco o el mouse salen. Si el foco está en uno de los enlaces, el mouse no los cierra.
- **Clic después de abrir con el mouse:** se ignora durante 700 ms. Si no, quien pasa el mouse y hace clic enseguida lo abriría y lo cerraría.
- **Menú móvil:** mientras está abierto, el resto de la página queda con `inert` y sin scroll, y Tab circula entre el botón y el panel. Escape devuelve el foco al botón; al elegir un enlace, el foco sigue al destino.
- **Entrar directo a un ancla** (`/#s-laboral`): el navegador la busca antes de que React dibuje la página y no la encuentra. Lo resuelve `useScrollToInitialAnchor`, que tiene que ejecutarse cuando el contenido ya está en pantalla.

## Página de inicio

`src/features/home/HomePage.tsx` arma las secciones en orden, con el contenido que trae la API.

### Datos de contacto

Teléfonos, mails y WhatsApp salen siempre de la ficha de cada profesional, en `profesionales`. Se muestran en Sobre nosotras, en la columna lateral de Contacto, en el pie y en el menú móvil. Un test comprueba que, al cambiar un teléfono o un mail, no quede el anterior en ningún lado.

- **Enlaces para llamar:** se arman con `telHref()`, de `src/utils/phone.ts`, que quita espacios, guiones y paréntesis. No agrega el código de país: el teléfono se carga completo, como "+54 9 221 555-0101".
- **Nombres de las áreas en Contacto y en el pie:** están en `CONTACT_AREAS`, en `src/config.ts`.

### "Dejar un mensaje"

El enlace de cada tarjeta baja a Contacto, elige el área y empieza el mensaje con "Consulta sobre \<servicio\>: ". `HomePage` guarda ese borrador, porque lo comparten las tarjetas y Contacto, y `src/features/contact/contact-draft.ts` decide cómo cambia:

- **Mensaje vacío o precargado sin tocar:** se reemplaza por el del servicio nuevo.
- **Mensaje ya escrito:** se conserva, y la consulta nueva se suma debajo.
- **Mismo servicio otra vez:** no se repite.

El formulario tiene solo el área y el mensaje, sin botón de envío. Lo completa el #30. La columna lateral ya está, porque el #16 pide que los datos de contacto cambien también ahí.

La política de privacidad se abre en una pestaña nueva, para no perder lo escrito. El #30 pasa ese enlace a la casilla de consentimiento.

## Worker

Un único Worker sirve el sitio y la API: es el backend del proyecto. Se configura en `wrangler.jsonc`, el archivo de Wrangler, la herramienta de Cloudflare para correrlo y publicarlo.

Todas las peticiones pasan primero por el Worker (`run_worker_first`), para que todas las respuestas lleven las [cabeceras de seguridad](seguridad.md#cabeceras-de-seguridad).

| Petición | Qué se responde |
|---|---|
| `/api/*` | La ruta de la API. Si no existe, 404 en JSON, nunca el `index.html` |
| `/media/<clave>` | Una imagen de R2. Ver [Imágenes](#imágenes) |
| `/robots.txt` | Según el entorno. Ver [SEO e indexación](#seo-e-indexación) |
| Un archivo del build | Ese archivo, que el Worker pide al binding `ASSETS` |
| `/` y `/privacidad` | `index.html` con los datos para buscadores y vistas previas |
| Cualquier otra, como `/admin` | `index.html` con `noindex`, y React decide qué mostrar |

### Orden en `worker/index.ts`

1. Middlewares de toda petición: id, log, cabeceras de seguridad y `X-Robots-Tag`.
2. Control de origen en `/api/*`.
3. Rutas de la API. **Las nuevas van acá**: después del 404 nunca se ejecutarían.
4. 404 de `/api/*`.
5. `/media` y `/robots.txt`.
6. Archivos del sitio.

### SEO e indexación

Google y la vista previa de WhatsApp leen el HTML sin ejecutar JavaScript, así que los datos tienen que estar en el `index.html` que llega. `worker/controllers/page-controller.ts` los agrega con HTMLRewriter, a partir de `seo` del contenido:

| Etiqueta | Valor |
|---|---|
| `<title>`, `og:title`, `twitter:title` | `seo.titulo`. En `/privacidad`: "Política de privacidad – \<título\>" |
| `description`, `og:description`, `twitter:description` | `seo.descripcion` |
| `og:image`, `twitter:image` | `<origen>/media/<seo.imagen>` |
| `og:url`, `canonical` | `<origen>/` o `<origen>/privacidad` |
| `og:type`, `og:locale`, `twitter:card` | `website`, `es_AR` y `summary_large_image` |

- **Origen:** `ALLOWED_ORIGIN`, el mismo de la API del panel. Hasta el #35 está vacío en producción, así que en `npm run preview` las direcciones salen sin dominio.
- **Si KV falla o el SEO guardado no valida**, se usa el de `ejemplo.json`. El visitante nunca ve un error por esto.
- **Sin `ETag` en esas dos páginas:** el de `index.html` no cambia cuando se edita el SEO, y con un 304 el navegador o un buscador se quedarían con los datos viejos. Por eso el Worker pide el archivo sin condiciones y responde siempre completo.
- **El resto del HTML** (`/admin` y direcciones que no existen, que muestran el inicio) lleva `<meta name="robots" content="noindex, nofollow">` y ningún dato de SEO.

**Indexación por entorno:**

| | Producción | Cualquier otro entorno |
|---|---|---|
| `X-Robots-Tag: noindex, nofollow` | Solo `/admin` | Todas las respuestas |
| `robots.txt` | Todo, salvo `/admin` y `/api` | Nada |

Se compara `ENVIRONMENT` con `production` exacto: vacío o mal escrito también bloquea. No hay `robots.txt` ni `_headers` en `public/`: los de la maqueta bloqueaban todo, siempre.

Las rutas del panel van en `worker/routes/admin.ts`, que ya exige la sesión de Access y JSON en todas.

### API de contenido

| Ruta | Quién | Respuesta | Caché |
|---|---|---|---|
| `GET /api/content` | Cualquiera | El contenido publicado | 30 segundos |
| `GET /api/admin/content` | Panel | `{ versionId, content }` | Nunca |
| `PUT /api/admin/content` | Panel | `{ versionId }` de la versión nueva | Nunca |
| `GET /api/admin/versions` | Panel | `{ versions: [{ versionId, updatedAt, updatedBy }] }`, hasta 20, de más nueva a más vieja | Nunca |

El PUT recibe `{ versionId, content }`: el documento completo y la versión sobre la que se editó, tal como la devolvió el GET. `versionId` es `null` mientras nadie haya guardado.

Controles del PUT, en orden:

| Control | Si falla |
|---|---|
| `Origin` igual a `ALLOWED_ORIGIN` | 403 |
| Sesión de Access | 401 |
| `Content-Type: application/json` | 415 |
| Cuerpo de hasta 256 KB | 413 |
| Contenido válido según el esquema | 400, con el detalle por campo |
| `versionId` igual al publicado | 409 |

**En el 413, guiarse por el estado y no por el cuerpo:** el Worker rechaza sin leer todo el envío y, en local, la conexión a veces se corta antes de que llegue el mensaje.

### Errores

Para cortar una petición se lanza un `AppError` desde cualquier capa, con las funciones de `worker/models/app-error.ts`:

```ts
throw conflict('Otra persona guardó cambios. Recargá la página.');
```

El manejador de errores lo convierte en la respuesta, siempre con el mismo formato:

```json
{ "error": { "code": "conflict", "message": "Otra persona guardó cambios. Recargá la página." } }
```

| Función | Estado | Código |
|---|---|---|
| `badRequest` | 400 | `bad_request` |
| `unauthorized` | 401 | `unauthorized` |
| `forbidden` | 403 | `forbidden` |
| `notFound` | 404 | `not_found` |
| `conflict` | 409 | `conflict` |
| `payloadTooLarge` | 413 | `payload_too_large` |
| `unsupportedMediaType` | 415 | `unsupported_media_type` |
| `tooManyRequests` | 429 | `too_many_requests` |
| `badGateway` | 502 | `bad_gateway` |
| Cualquier otro error | 500 | `internal_error` |

El mensaje lo ve la persona que usa el sitio: sin detalles internos ni datos personales.

Cuando los datos no pasan la validación, el error suma `fields`, para que el formulario marque cada campo. Es opcional: el resto de los errores no lo lleva.

```json
{
  "error": {
    "code": "bad_request",
    "message": "Hay datos que corregir. Revisá los campos marcados.",
    "fields": [{ "path": "content.portada.titulo", "message": "Completá el título de la portada." }]
  }
}
```

`path` parte del cuerpo enviado, por eso empieza con `content`.

### Logs

Una línea JSON por petición:

```json
{ "requestId": "d8bc644c-…", "method": "GET", "path": "/api/inexistente", "status": 404, "durationMs": 2, "errorCode": "not_found" }
```

- `requestId` es el mismo que llega en la cabecera `X-Request-Id`. Sirve para encontrar en el log una petición que falló.
- `errorCode` aparece solo si hubo un error.
- `durationMs` puede dar 0 en Cloudflare: ahí el reloj avanza solo cuando el Worker espera algo externo, como KV.
- En `npm run dev` también aparecen los archivos internos de Vite, porque todo pasa por el Worker.

Qué no se registra y por qué: [seguridad.md](seguridad.md#errores-y-logs).

### Cuota

Cada archivo que pide el navegador cuenta como una petición. El [plan gratuito](https://developers.cloudflare.com/workers/platform/pricing/) incluye 100.000 por día: unas 8.000 visitas, estimando 12 archivos por visita. Si se supera, el sitio da error hasta el día siguiente (00:00 UTC).

Si el sitio crece, en este orden:

1. **Gratis:** cambiar `run_worker_first` por `["/*", "!/assets/*"]`. JavaScript, CSS y tipografías dejan de gastar cuota, pero también de llevar las cabeceras del Worker: hay que darles `X-Content-Type-Options: nosniff` con un archivo `public/_headers`.
2. **Plan pago:** desde USD 5 por mes, con 10 millones de peticiones mensuales incluidas y sin tope diario.

### Entornos

| Entorno | Dónde se define | Cuándo se usa |
|---|---|---|
| Local | Nivel superior de `wrangler.jsonc` | `npm run dev` y los tests |
| Producción | `env.production` | `npm run build`, `npm run preview` y `npm run deploy` |

El entorno se elige al compilar, en `vite.config.ts`. Pasarle `--env` a `wrangler deploy` no lo cambia.

Wrangler no hereda variables, secretos, KV ni R2 entre entornos: lo que se agrega va en los dos.

### Variables y recursos

| Nombre | Tipo | Para qué |
|---|---|---|
| `CONTENT` | KV | Contenido del sitio |
| `MEDIA` | R2 | Imágenes. En local, el bucket se llama `estudio-integral-media` |
| `ASSETS` | Archivos estáticos | Archivos del build. No existe en los tests: se pasa uno falso |
| `ENVIRONMENT` | Variable | `local` o `production` |
| `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` | Variable | Verificar el JWT de Cloudflare Access |
| `ALLOWED_ORIGIN` | Variable | Origen aceptado por la API del panel |
| `TURNSTILE_SECRET_KEY` | Secreto | Antispam del formulario |
| `EMAIL_API_KEY` | Secreto | Envío de las consultas |
| `DEV_AUTH_BYPASS` | Secreto, solo local | Simular una sesión de Access |

Los ids de KV y R2 y los valores vacíos de producción se completan en el #34 y el #35.

## Contenido

Todo el contenido del sitio es un único JSON. `shared/content/schema.ts` define su forma con Zod y es la fuente de verdad para el Worker y el panel: los tipos (`Content`, `Area`, `Servicio`, `Profesional`) salen de ahí y los mensajes de error ya están escritos para mostrarse en el panel.

`shared/content/ejemplo.json` tiene los textos de la maqueta. Los nombres, teléfonos y mails son de ejemplo.

### Reglas que no se ven en los tipos

- **Textos:** se guardan sin espacios en los extremos. Uno con solo espacios cuenta como vacío.
- **`id` de servicio:** es el ancla `#s-<id>`, así que no se repite ni siquiera entre áreas. Es un texto legible, como `laboral`, y no un UUID, porque se ve en los enlaces que se comparten. No cambia aunque se edite el título.
- **`mensajeWhatsapp`:** puede faltar o estar vacío. En los dos casos se usa el mensaje por defecto.
- **Profesionales:** exactamente dos, una por área.
- **Servicios:** entre 1 y 20 por área.
- **Campos desconocidos:** se descartan sin dar error. Así, una versión vieja sigue siendo legible si después se quita un campo.
- **Largos:** Zod cuenta un emoji como un carácter y `.length` como dos. Los contadores del panel tienen que usar `[...texto].length` para coincidir.

### Cómo se guarda

KV es el almacenamiento de Cloudflare: guarda pares clave → valor. No es una base de datos, así que no tiene tablas ni transacciones.

| Clave | Qué guarda |
|---|---|
| `content:current` | Lo publicado: contenido, `versionId`, fecha y mail de quien guardó |
| `content:v:<fecha ISO>:<versionId>` | Una copia igual por cada guardado. La fecha en la clave las ordena, y sus metadatos permiten listarlas sin leer el contenido |

Al guardar, en este orden:

1. Se valida otra vez con Zod.
2. Se compara el `versionId` recibido con el publicado. Si no coinciden, 409.
3. Se escribe la versión nueva en el historial.
4. Se reemplaza `content:current`. **Recién acá se publica.**
5. Se borran las versiones que pasan de 20.

Qué pasa si algo falla:

- **Antes del paso 4:** el sitio sigue mostrando lo anterior. La versión del paso 3 puede quedar en el historial sin haberse publicado, y así no se pierde lo editado.
- **En el paso 5:** el guardado vale. El siguiente completa la limpieza.
- **Se pierde la respuesta y se reintenta:** si el contenido es idéntico al publicado, se devuelve esa versión, sin duplicarla ni dar conflicto.

Si todavía no se guardó nada, se sirve `ejemplo.json`.

**Demora:** KV tiene consistencia eventual. Un cambio puede tardar alrededor de un minuto en verse en todas las ubicaciones de Cloudflare, más los 30 segundos de caché del navegador.

**El control de versiones no es estricto:** por esa misma demora, dos guardados casi simultáneos pueden ver los dos la versión anterior, y queda publicado el último. Se acepta porque son dos editoras que guardan pocas veces, y porque las dos versiones quedan en el historial. Un control estricto necesitaría otro servicio, que la especificación no incluye.

**Al agregar un campo obligatorio al esquema o cambiar su formato:** lo que ya está guardado queda con la forma anterior, y no se valida al leer. Hay que agregarlo como opcional o actualizar antes lo guardado.

**Si guardaste contenido en local antes del #17**, quedó sin `portada.imagenMovil` y con la privacidad como texto plano. Para volver al contenido de ejemplo, detener `npm run dev` y borrar la carpeta `.wrangler/state/`. Se pierde todo lo guardado en el KV y el R2 locales: después, correr `npm run media:local`. En producción todavía no hay nada guardado.

### Texto con formato

`privacidad.texto` no es un texto plano: es el JSON que produce Tiptap, el editor que va a usar el panel (#23). Lo define `shared/content/rich-text.ts` y lo muestra `RichText`.

| Admite | No admite |
|---|---|
| Títulos de nivel 2 y 3 | Título principal: lo pone la página |
| Párrafos y saltos de línea | Imágenes, tablas, citas y código |
| Listas con viñetas o numeradas | Listas dentro de listas |
| Negrita, cursiva y enlaces `https:` o `mailto:` | Subrayado, colores y cualquier otro enlace |

- **Algo fuera de la lista:** no valida. No se descarta en silencio, porque se perdería parte del texto sin aviso.
- **Atributos de más**, como el `target` que Tiptap agrega a los enlaces: se descartan.
- **Largo:** hasta 30.000 caracteres, contando solo el texto.
- **Para admitir algo nuevo:** sumarlo en el esquema y en `RichText`. Si falta en `RichText`, TypeScript avisa.

El texto de `ejemplo.json` es provisorio. El definitivo lo escribe la abogada del estudio.

**Por qué Tiptap.** Los tres editores evaluados son de código libre (diciembre de 2026):

| | Licencia | A favor | En contra |
|---|---|---|---|
| **Tiptap** (elegido) | MIT. Solo es paga su nube, que no se usa | Guarda JSON con una lista cerrada de elementos, trae integración con React y se actualiza seguido | Tuvo dos fallas de seguridad, ya corregidas |
| Lexical | MIT | Lo mantiene Meta, sin fallas publicadas | Sigue en versión 0.x y hay que armar más a mano |
| Quill | BSD-3 | El más simple de poner en marcha | Última versión de noviembre de 2024, con una falla de XSS sin corregir |

### Imágenes

El contenido guarda la clave del archivo, no la dirección. El sitio la pide en `/media/<clave>`, y el Worker la lee de R2, la única fuente de imágenes.

| Caso | Respuesta |
|---|---|
| Existe | 200, con el tipo según la extensión y `Cache-Control: public, max-age=31536000, immutable` |
| No existe | 404 |
| Clave inválida | 400, sin consultar R2 |

- **Clave válida:** la misma regla que usa el esquema (`CLAVE_IMAGEN`), así que toda clave que se puede guardar se puede servir. Ver [seguridad.md](seguridad.md#imágenes).
- **Caché de un año:** se puede porque cada imagen subida recibe una clave nueva (#27). Una clave nunca cambia de contenido.

Las usuarias solo pueden elegir archivos **JPG o PNG**; el panel bloquea el resto (#27). El navegador los convierte a WebP antes de subirlos, por eso el esquema acepta claves `.webp` además de `.jpg` y `.png`.

**La portada tiene dos fotos:** `imagen`, de 1920 px de ancho, e `imagenMovil`, de 960 px, que se usa hasta 720 px de pantalla. Son dos campos, y no un nombre deducido del otro, para que el esquema controle que estén las dos. El panel las genera a partir de un solo archivo (#27).

Las imágenes de ejemplo están en `shared/content/media/` y se cargan en el R2 local con `npm run media:local`. No van en `public/`, para que no se publiquen con el sitio. `seo.imagen` sigue en JPG, porque algunas aplicaciones no muestran WebP en la vista previa de un enlace.

### Enlaces de WhatsApp

Todos los enlaces se arman con `shared/whatsapp.ts`, nunca a mano en un componente.

| Dónde | Función |
|---|---|
| Tarjeta de servicio | `whatsappDeServicio(profesionales, area, servicio)` |
| Sobre nosotras | `whatsappDeProfesional(profesional)` |
| Menú móvil | `whatsappDeProfesional(profesionalDeArea(profesionales, area))` |
| Sugerencia del campo en el panel | `mensajePorDefecto(profesional, servicio)` |

- **Área sin profesional:** lanza un error en lugar de armar un enlace roto. Con contenido validado no pasa.
- **Nombre de pila:** se deduce de `nombre`, porque el contenido no lo guarda aparte. Se quitan los tratamientos del principio ("Dra.", "Cdora.") y se toma la primera palabra: "María Laura Fernández" da "María".
- **Título en minúscula:** se pasa entero, como en la maqueta, así que una sigla también cambia ("IVA" da "iva"). Si queda mal, se carga un mensaje propio en ese servicio.
- **Mensaje propio opcional:** si fuera obligatorio, habría que mantener uno por servicio y quedarían viejos al cambiar un título o una profesional.

Sobre el spam a esos números, ver [seguridad.md](seguridad.md#whatsapp-y-spam).

## Alias

| Alias | Carpeta | Disponible en |
|---|---|---|
| `@/` | `src/` | Frontend |
| `@shared/` | `shared/` | Frontend y Worker |

Se definen en `vite.config.ts` (build y tests) y en `tsconfig.app.json` o `tsconfig.worker.json` (tipos). Si se agrega uno, va en los dos lados.

## Tests

Cada test va al lado del archivo que prueba: `App.tsx` y `App.test.tsx`.

`vitest.config.ts` define dos proyectos: `frontend`, que corre en jsdom, y `worker`, que corre en `workerd`, el mismo motor que usa Cloudflare.

**En Windows**, si los tests del frontend fallan con `Vitest failed to find the current suite`, la terminal está en `c:\` en minúscula. Se resuelve entrando a la carpeta con `C:\` en mayúscula.

## CI

`.github/workflows/ci.yml` corre en cada PR hacia `dev` o `main` y después de cada merge a esas ramas. Ejecuta `npm ci`, `lint`, `typecheck`, `test` y `build`, en ese orden, y se detiene en el primero que falla.

- **Versión de Node:** la define `.nvmrc`. Al cambiarla, verificar que traiga npm 11.10 o posterior, porque una versión anterior ignora `min-release-age`.
- **Nombre del check:** las reglas de `dev` y `main` lo exigen como `Lint, tipos, tests y build`. Si se cambia el `name` del job, hay que actualizarlo también en las reglas; si no, los PR quedan esperando un check que nunca llega.

## Decisiones

- **Tokens de diseño en `src/index.css`**, dentro de `@theme`. Es la forma nativa de Tailwind 4 y reemplaza a `tailwind.config`.
- **Tipografías:** vienen de `@fontsource` y se publican con el sitio, nunca desde Google Fonts. Source Sans 3 usa la versión variable: un archivo de 29 KB cubre todos los pesos, en lugar de cuatro que suman 62 KB. Es la única que se precarga, porque la portada no usa otra.
- **El título principal (H1) va en Source Sans 3**, sin serifas y con caracteres fáciles de distinguir. WCAG no exige ninguna tipografía. Coincide con las pantallas de la maqueta, que lo muestran así a 68 px, y no con su hoja de estilos.
- **La bajada de la portada mide 19 px también en escritorio**, por el mismo motivo: así está en las pantallas de la maqueta. Su hoja de estilos dice 22 px.
- **Las fotos de las profesionales van en 4:5**, como pide la especificación. La maqueta las muestra cuadradas. Una foto con otra proporción se recorta al centro.
- **En escritorio, la foto de cada profesional mide hasta 360 px de ancho.** En la maqueta ocupa todo el ancho de la tarjeta, pero en 4:5 no entraba en la pantalla. En el celular sí va a todo el ancho, como pide la especificación.
- **En escritorio, la portada ocupa el 95 % del alto de la pantalla**, con un máximo de 780 px, y crece solo si el texto no entra. La maqueta la fija en 780 px, que en una notebook deja los botones afuera. En el celular mide 640 px, o el alto de la pantalla si es menor.
- **El logo es `public/logo.webp`**, hecho a partir de `apple-touch-icon.png`, que sigue en PNG porque iOS lo necesita así. Es la versión para fondos oscuros: sin fondo y con los trazos azules pasados a blanco, porque no se verían sobre el encabezado ni el pie. Mide 137 × 121 px; para mostrarlo más grande hace falta el original del logo, idealmente en SVG.
- **Fondo azul detrás del rebote en el celular:** `html` es `night-900` y `body`, crema, con al menos el alto de la pantalla. Al tirar más allá del principio o del final, iPhone muestra el fondo de `html`: así asoma azul, como la portada y el pie, y no una franja crema. El rebote es el del sistema, no hay código que lo produzca. Si el panel (#22) necesita otro color, se cambia ahí.
- **Los enlaces del pie y de Contacto están más separados que en la maqueta**, porque cada uno ocupa 44 px de alto para poder tocarlo bien.
- **Nombre accesible de los botones de WhatsApp del menú:** "Comunicate con el área legal por WhatsApp", en lugar del ejemplo del #14 ("Escribir por WhatsApp al área legal"). WCAG 2.5.3 pide que contenga el texto visible, para que funcione el control por voz.
- **Sin página interna de componentes:** el #12 la pedía y la desarrolladora la descartó. La referencia visual es la maqueta.
- **Íconos propios en SVG y no una librería:** son siete, ya están dibujados en la maqueta y evitan una dependencia. Conviene revisarlo si el panel necesita muchos más.
- **Comparar con la maqueta:** usar los archivos 01 a 07. En escritorio, `spa/index.html` aplica `zoom: 0.85` y se ve más chico.
- **`@cloudflare/vite-plugin`** corre el Worker dentro del servidor de Vite: un solo proceso, un solo origen y recarga en caliente.
- **`@cloudflare/vitest-plugin`** es el nombre nuevo de `@cloudflare/vitest-pool-workers`, que quedó obsoleto.
- **`worker-configuration.d.ts` se versiona** aunque sea generado: sin él, `typecheck` falla en una copia recién clonada.
- **Versiones que no son la última:**

| Paquete | Versión | Motivo |
|---|---|---|
| `typescript` | 6.0 | `typescript-eslint` todavía no admite la 7 |
| `vitest` | 4.1 | Pasar a la 5 es una actualización aparte, junto con `jest-dom` |
| `@testing-library/jest-dom` | 7.0 | La 8 exige Vitest 5 |
| `@cloudflare/vite-plugin` | 1.72 | La 2 no lee `wrangler.jsonc` ni se publica con `wrangler deploy` |
| `wrangler`, `@cloudflare/vitest-plugin` y `@cloudflare/workers-types` | 4.171, 1.10 y 5.20261201 | Coinciden con las que usa `@cloudflare/vite-plugin`, para no instalar `workerd` repetido. Se actualizan las cuatro juntas |
