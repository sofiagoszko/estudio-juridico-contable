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

Para que el panel salude con un nombre, poner `ADMIN_NAMES={"desarrollo@example.com":"Desarrollo"}`. Vacío, el saludo es solo "Hola". Si ya tenías un `.dev.vars` de antes del #61, agregale la línea `ADMIN_NAMES=`, aunque sea vacía, para que Wrangler no muestre la advertencia.

Para el formulario de contacto, hay dos formas:

- **Con mails reales:** completar `TURNSTILE_SECRET_KEY`, los `GMAIL_*` y `CONTACT_EMAILS` siguiendo [implementacion.md](implementacion.md). Las consultas llegan a las casillas de `CONTACT_EMAILS`.
- **Sin configurar Google:** `DEV_FAKE_EMAIL=true` y, en `TURNSTILE_SECRET_KEY`, la clave de prueba que figura en `.dev.vars.example`. No sale ningún mail: la terminal muestra `contact_email_fake` con el área.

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
| `npm run test:e2e` | Corre los flujos críticos en un navegador real. Ver [Tests E2E](#tests-e2e) |
| `npm run lint` | ESLint, sin tolerar advertencias |
| `npm run typecheck` | Verifica los tipos |
| `npm run types:worker` | Regenera `worker-configuration.d.ts`. Correrlo después de cambiar `wrangler.jsonc` |
| `npm run media:local` | Sube las imágenes de `shared/content/media/` al R2 local |
| `npm run format` | Formatea con Prettier (no toca los `.md`) |
| `npm run format:check` | Verifica el formato sin cambiar nada. Lo corre la CI |

## Estructura

```text
├── docs/              Documentación y reglas de trabajo
├── e2e/               Tests E2E y la configuración de su servidor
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
    ├── index.ts       Arma la aplicación, monta las rutas y conecta el respaldo diario
    ├── app-env.ts     Tipos del contexto de Hono: bindings y variables de la petición
    ├── config.ts      Valores fijos: límites y usuario simulado de local
    ├── routes/        Rutas y los middlewares que lleva cada una
    ├── controllers/   Pasan de la petición al service y del resultado a la respuesta
    ├── services/      Reglas de negocio
    ├── repositories/  Lectura y escritura en KV y R2, y servicios externos: Turnstile y Gmail
    ├── models/        Tipos y errores del dominio
    ├── middlewares/   Lo que se repite entre rutas: autenticación, validación, errores
    └── test/          Datos y claves de prueba que comparten los tests
```

Las capas van en este orden:

- Frontend: `app → features → components → lib → hooks → utils`.
- Worker: `routes → controllers → services → repositories → models`.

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
| `Button` | Acciones. `sending` lo deshabilita y muestra "Enviando…", o el texto de `sendingLabel` |
| `ButtonLink` | Un enlace con aspecto de botón |
| `Link` | Enlaces: en texto (`text`), de navegación (`nav`), acciones de tarjeta (`action`), datos de contacto (`contact`) y footer (`footer`). Todos miden 44 px de alto, salvo `text` |
| `Card` | Tarjeta de servicio. `actions` queda siempre abajo si la tarjeta se estira |
| `SectionLabel` | Rótulo corto arriba de un título |
| `Section` | Sección con ancla, título y descripción. Ya descuenta el alto del encabezado |
| `RichText` | Muestra un [texto con formato](#texto-con-formato) del contenido |
| `Container` | Ancho máximo de 1200 px y margen lateral |
| `Markdown` | Muestra un texto en Markdown simple: títulos, párrafos, listas y negrita. Lo usa la Ayuda del panel. Nunca interpreta HTML |
| `TextField` y `TextAreaField` | Campo con etiqueta visible, ayuda, contador de caracteres y error, como en `06-estados-formulario.html`. El error lleva ícono, texto y borde más grueso, no solo color, y queda asociado al campo con `aria-describedby`. Con `required`, la etiqueta suma un `*` oculto para lectores de pantalla, que ya anuncian el campo como obligatorio. El texto de ejemplo (`placeholder`) va en `ink-600`: el gris por defecto de Tailwind no llega al contraste AA |
| `RadioGroupField` | Grupo de opciones con `fieldset` y `legend`. `aria-invalid` y `aria-required` van en el grupo, porque el rol `radio` no los admite |
| `CheckboxField` | Casilla con una etiqueta que puede llevar enlaces, como la del consentimiento |
| `FieldError` | El error debajo de un campo: ícono y texto, con la clase `field-error` |
| `Dialog` | Diálogo propio (`role="dialog"`). Mientras está abierto, el resto de la página queda con `inert`, Tab no sale del diálogo y Escape lo cierra. Al cerrarse, devuelve el foco a donde estaba |
| `icons.tsx` | Íconos de la maqueta en SVG |

`Button` y `ButtonLink` tienen cuatro variantes: `primary` y `secondary`, y para usar sobre una foto, `light` y `ghost`. El tamaño `small` mide 44 px de alto.

**Errores de los formularios:** todos usan `field-error`, definida en `src/index.css`: 15 px, peso medio y `error-700`, un poco más chicos que el texto del campo (16 px) para no competir con lo que escribe la persona. La usan el sitio y el panel. Un error nuevo se muestra con `FieldError`, no con clases sueltas.

## Páginas

`src/app/App.tsx` elige qué mostrar según la dirección:

| Dirección | Página |
|---|---|
| `/admin` y todo lo que empieza con `/admin/` | El [panel](#panel-de-administración) |
| `/` | Inicio |
| `/privacidad` y `/aviso-legal`, con o sin barra final | `src/features/legal/LegalPage.tsx`, con el título y el texto de cada una |
| Cualquier otra | Página 404 |

En el sitio público, pasar de una página a otra es una carga normal del navegador. No hace falta una librería de ruteo: son tres páginas, y así funcionan solos el botón Atrás, las anclas y abrir en otra pestaña. El panel sí usa React Router (ver [Panel de administración](#panel-de-administración)).

### Carga del contenido

**Si algo falla al dibujar,** `ErrorBoundary` (`src/app/`) muestra un aviso con el botón "Recargar" en lugar de una pantalla en blanco. Cubre también el caso de que no cargue el archivo del panel, que se baja aparte.

Las páginas se dibujan con el contenido de `GET /api/content`. Lo pide `fetchContent`, de `src/lib/content-api.ts`, y lo valida con el esquema compartido: una respuesta que no valida cuenta como error, igual que un error de red o de la API.

`useContent`, de `src/hooks/`, tiene tres estados:

| Estado | Qué se ve |
|---|---|
| Cargando | Un esqueleto (`src/features/content-status/LoadingScreen.tsx`) |
| Error | `ContentErrorScreen`: un mensaje, el botón "Reintentar" y un mail de contacto |
| Listo | La página |

- **Siempre esqueleto, nunca un spinner.** Ocupa lo mismo que la página para que nada salte al aparecer el contenido: la portada y su esqueleto comparten las medidas en `HERO_FRAME`, de `Hero.tsx`. Las barras laten con un cambio de color (`skeleton` y `skeleton-on-night`, en `src/index.css`) y quedan quietas con `prefers-reduced-motion`. Los lectores de pantalla escuchan "Cargando…".
- **Sin respuesta en 15 segundos,** cuenta como error y aparece "Reintentar". Ver [Tiempos de espera](#tiempos-de-espera).
- **"Reintentar"** vuelve a pedir el contenido. No hay reintentos automáticos ni un límite.
- **El mail de la pantalla de error** está en `FALLBACK_CONTACT_EMAIL`, en `src/config.ts`, y no sale de la API: si la API falla, es lo único que tiene quien quería consultar. **Es provisorio**: hay que cambiarlo por el real antes de publicar.
- **`App` recibe la función de carga** (`loadContent`). En la página usa `fetchContent`; los tests le pasan una propia.

### Tiempos de espera

Con mala conexión, un pedido puede quedar abierto varios minutos sin responder. `apiRequest` (`src/lib/api.ts`) corta cada uno a un tiempo fijo, incluida la lectura de la respuesta, y lo trata como un error de red. Los valores están en `REQUEST_TIMEOUTS_MS`, en `src/config.ts`:

| Pedido | Tiempo |
|---|---|
| Lecturas | 15 s |
| Guardar una sección | 30 s |
| Enviar una consulta | 45 s. Tiene que superar lo que tarda el Worker en hablar con Turnstile y con Gmail |
| Subir una foto | 60 s |

Se usa `withTimeout`, de `src/lib/timeout.ts`, y no `AbortSignal.any`: esa función no existe en los iPhone con iOS anterior a 17.4, y ahí no cargaría el sitio.

**Para sumar una página al sitio público:** agregar su dirección en `navigation.ts`, su caso en `src/app/PublicSite.tsx` y su ruta en `INDEXABLE_PATHS` (`worker/config.ts`).

## Encabezado y navegación

Está en `src/features/layout/`. `navigation.ts` define las direcciones, las anclas y los grupos de servicios que comparten el menú de escritorio y el móvil.

- **Enlaces a una sección:** los del encabezado, el menú y el footer se arman con `sectionHref()`. Las secciones están solo en el inicio, así que desde otra página el enlace es `/#contacto` y no `#contacto`.
- **Encabezado:** transparente arriba de todo. Pasa a azul al bajar 24 px o al abrir el menú móvil. En una página sin portada va siempre azul, con `solidHeader` en `SiteLayout`, porque sus letras blancas no se leerían sobre un fondo claro.
- **Desplegables:** se abren con clic, teclado o mouse, y nunca hay dos abiertos. Se cierran con Escape, al hacer clic afuera, al elegir un servicio y cuando el foco o el mouse salen. Si el foco está en uno de los enlaces, el mouse no los cierra.
- **Clic después de abrir con el mouse:** se ignora durante 700 ms. Si no, quien pasa el mouse y hace clic enseguida lo abriría y lo cerraría.
- **Menú móvil:** mientras está abierto, el resto de la página queda con `inert` y sin scroll, y Tab circula entre el botón y el panel. Escape devuelve el foco al botón; al elegir un enlace, el foco sigue al destino.
- **Entrar directo a un ancla** (`/#s-juridica-laboral`): el navegador la busca antes de que React dibuje la página y no la encuentra. Lo resuelve `useScrollToInitialAnchor`, que tiene que ejecutarse cuando el contenido ya está en pantalla.

## Página de inicio

`src/features/home/HomePage.tsx` arma las secciones en orden, con el contenido que trae la API.

### Datos de contacto

Los mails y los WhatsApp salen siempre de la ficha de cada profesional, en `profesionales.juridica` y `profesionales.contable`. Los mails se muestran en Sobre nosotras, en la columna lateral de Contacto y en el footer. Un test comprueba que, al cambiar un mail, no quede el anterior en ningún lado, y otro, que no aparezca ningún número.

- **El teléfono no se muestra en ninguna página:** publicarlo como texto podía traerles llamadas molestas a las profesionales. Es un cambio respecto de la especificación, que lo pedía en la pantalla de consulta enviada. El campo `telefono` sigue en el panel, pero `GET /api/content` no lo entrega: el sitio recibe `PublicContent`, sin ese campo, y `toPublicContent`, en `worker/models/content-sections.ts`, elige uno por uno los datos que se publican. No se usa para WhatsApp, que tiene el suyo.
- **Nombres de las áreas en Contacto y en el footer:** están en `CONTACT_AREAS`, en `src/config.ts`.

### "Dejar un mensaje"

El enlace de cada tarjeta baja a Contacto, elige el área y empieza el mensaje con "Consulta sobre \<servicio\>: ". `HomePage` se lo pide al formulario con `applyService(area, servicio)`, a través de una ref (`ContactFormHandle`): los valores viven en el formulario, y así no hay dos copias que sincronizar. `src/features/contact/contact-draft.ts` decide cómo cambia el mensaje:

- **Mensaje vacío o precargado sin tocar:** se reemplaza por el del servicio nuevo.
- **Mensaje ya escrito:** se conserva, y la consulta nueva se suma debajo.
- **Mismo servicio otra vez:** no se repite.

Si se estaba mostrando la confirmación de una consulta enviada, vuelve al formulario vacío y aplica el servicio.

### Formulario de contacto

Está en `src/features/contact/ContactForm.tsx` y sigue `06-estados-formulario.html`. Usa react-hook-form con el mismo esquema que valida el Worker, `contactSchema`, de `shared/contact.ts`, así que los mensajes de error son los mismos en los dos lados.

| Campo | Regla |
|---|---|
| Nombre y apellido | Obligatorio, hasta 100 caracteres, sin saltos de línea |
| Email | Obligatorio, válido, hasta 254 caracteres |
| Teléfono | Opcional. Números, espacios, `+`, `()` y `-`, con 8 a 15 dígitos |
| Área de consulta | Jurídica o Contable |
| Mensaje | De 10 a 2000 caracteres |
| Consentimiento | Obligatorio. Enlaza a la política de privacidad, que se abre en otra pestaña para no perder lo escrito |
| Aviso legal | Obligatorio, en su propia casilla: aceptar el uso de los datos y aceptar el aviso legal son dos cosas distintas. El enlace también se abre en otra pestaña |
| Verificación antispam | Turnstile. El token llega solo cuando el widget termina |

- **Cuándo valida:** al enviar. Después, cada campo se vuelve a validar mientras se corrige, y el error desaparece en cuanto está bien. El foco va al primer campo con error.
- **Mientras envía:** el botón dice "Enviando…" y queda deshabilitado. Además, un segundo envío se descarta aunque llegue antes de que el botón se deshabilite.
- **400 del Worker:** marca cada campo de `fields` y lleva el foco al primero. Si el campo es `turnstileToken`, el error sale debajo del widget.
- **429, 502 o sin conexión:** un aviso arriba del botón con el mensaje del Worker y un enlace para escribir por WhatsApp a la profesional del área elegida. Lo escrito se conserva.
- **Si se corta la conexión,** el aviso dice que no se pudo confirmar si la consulta llegó: el navegador no puede saber si se perdió el envío o solo la respuesta.
- **Después de cualquier intento**, el widget de Turnstile se reinicia, porque cada token sirve una sola vez.
- **Enviada:** `ContactSuccess` reemplaza al formulario, con el foco en "Recibimos tu consulta", el nombre y el email de la persona, y un enlace de WhatsApp por área para los temas urgentes. "Enviar otra consulta" vacía todo y deja el foco en el nombre.

**Turnstile:** `src/lib/turnstile.ts` carga el script de Cloudflare una sola vez, en modo explícito, y `TurnstileField` dibuja el widget en español. Se carga recién [al acercarse al formulario](#velocidad-de-carga), y su alto queda reservado para que el botón no salte. La clave de sitio está en `src/config.ts` y depende del entorno: con `npm run dev` es la de prueba de Cloudflare, que siempre aprueba, y en el build es `TURNSTILE_PRODUCTION_SITE_KEY`. **Todavía está vacía**, hasta que exista el widget real (ver [implementacion.md](implementacion.md#1-turnstile-antispam)). Así, el sitio nunca se publica sin antispam por un olvido: sin clave, el formulario muestra "No pudimos cargar la verificación" y no se envía. Lo mismo pasa en `npm run preview`.

Si el script no carga, o no llega en 15 segundos, aparece un aviso con "Reintentar", que lo vuelve a pedir sin tocar lo escrito en el formulario.

**Para los tests,** `ContactForm` recibe `send` y `loadTurnstile`. Los tests pasan un Turnstile falso que entrega el token al dibujarse, y nunca llaman a Cloudflare.

La columna lateral, con los datos de cada profesional, es `ContactDetails`.

## Panel de administración

Está en `src/features/admin/` y se abre en `/admin`. Cloudflare Access pide el login antes de que llegue el HTML; en local, ver [Secretos locales](#secretos-locales).

### Pantallas

| Dirección | Pantalla |
|---|---|
| `/admin` | Inicio: "Hola, \<nombre\>" y la lista de secciones con su última modificación |
| `/admin/<sección>` | Una por sección, con el nombre de `SECCIONES`: `/admin/portada`, `/admin/servicios-juridicos`… |
| `/admin/servicios-juridicos/<id>` y `/admin/servicios-contables/<id>` | Alta o edición de un servicio. Ver [Servicios](#servicios) |
| `/admin/ayuda` | La guía de `docs/producto.md` y el contacto de soporte |
| Cualquier otra dentro de `/admin` | "Página no encontrada" |

Todas las secciones tienen su pantalla. `sectionRoute`, en `admin-routes.tsx`, elige la de cada sección: el `switch` cubre todas, así que una sección nueva sin pantalla no compila. Las direcciones y los nombres están en `ADMIN_SECTIONS`, en `src/config.ts`.

### Estructura

- **`AdminLayout`:** barra lateral, encabezado y el contenido de cada pantalla. Pide `/api/admin/me` y `/api/admin/resumen` una sola vez y los pasa a las pantallas con el contexto de React Router (`useAdminContext`).
- **Barra lateral:** solo texto, sin íconos. El #21 pedía "ícono + texto"; la desarrolladora prefirió menos íconos. La sección actual se marca con fondo blanco y letra más gruesa, no solo con color.
- **Plegar la barra:** el botón del encabezado la oculta del todo y la vuelve a mostrar. La preferencia se guarda en `localStorage` (`panel:barra-plegada`). Si el navegador no deja guardar, funciona igual hasta recargar.
- **Celular** (menos de 981 px): la barra se reemplaza por el botón **Menú**. Mientras está abierto, el contenido queda con `inert`, Tab no sale del menú y Escape lo cierra y devuelve el foco al botón. Elegir una sección lo cierra.
- **Al cambiar de pantalla**, el foco pasa al título (`h1`) y la pestaña del navegador toma su nombre, para que los lectores de pantalla anuncien el cambio. Una pantalla puede elegir otro destino marcándolo con `data-page-focus`. Si la navegación lleva el estado `KEEP_FOCUS` (de `navigation.ts`), el foco no se mueve.
- **La barra lateral** marca la sección también en sus páginas internas, como `/admin/servicios-juridicos/<id>`.
- **Ayuda:** importa `docs/producto.md` al compilar (`?raw`), así que la guía y la documentación son el mismo archivo. Al final muestra el contacto de `SUPPORT_CONTACT`, que pide a `GET /api/admin/soporte`.

### Por qué React Router solo en el panel

El panel necesita frenar la navegación cuando hay cambios sin guardar, incluido el botón Atrás del navegador (#22). `useBlocker` de React Router lo resuelve, y solo funciona con su "router de datos" (`createBrowserRouter`). Lo decidió la desarrolladora.

El sitio público sigue sin router: tiene tres páginas y funciona con cargas normales. `App.tsx` elige entre las dos aplicaciones por la dirección, y el panel se carga aparte (`React.lazy`): quien visita el sitio no descarga React Router. Pasar el sitio público a React Router sería un issue aparte.

En los tests se usa `createMemoryRouter` con las mismas rutas (`admin-routes.tsx`).

### Pedidos a la API

- **`src/lib/api.ts`** manda y recibe JSON, y convierte cada error en un `ApiError` con su tipo: `validation` (400, con `fields`), `session` (401), `forbidden` (403), `not-found` (404), `conflict` (409), `too-large` (413), `network` o `server`. **El mensaje es siempre el del Worker.** El panel tiene textos propios solo para cuando el Worker no llega a responder: sin conexión, sesión vencida y una respuesta sin cuerpo legible.
- **`src/lib/admin-api.ts`** tiene una función por endpoint del panel y valida con Zod la forma de cada respuesta.
- **`useResource`**, de `src/features/admin/`, guarda el estado de un pedido: cargando (esqueleto), error (mensaje y "Reintentar") o listo. `reload()` vuelve a pedir mostrando el esqueleto; `refresh()` lo hace sin esqueleto, para que el resumen del inicio no parpadee.

**Sesión vencida.** Cuando vence la sesión, Access no deja pasar el pedido al Worker: responde con una redirección a su login. Con `redirect: 'manual'`, el navegador no la sigue y el cliente la reconoce como sesión vencida; si la siguiera, el pedido fallaría como un error de red. El aviso ofrece **Volver a entrar en otra pestaña**: así, lo que se estaba editando no se pierde, y al volver se puede guardar con la sesión nueva.

### Guardado por sección

Cada sección se edita con `SectionEditor`, de `src/features/admin/sections/`. La pantalla de cada sección le pasa la sección, su esquema y sus campos:

```tsx
<SectionEditor seccion="seo" schema={seccionSchemas.seo} title="SEO">
  <SeoFields />
</SectionEditor>
```

- **Carga:** al entrar, pide `GET /api/admin/content/:seccion`, que devuelve `data` y `hash`. Mientras tanto muestra un esqueleto; si falla, el mensaje y "Reintentar".
- **Formulario:** react-hook-form, validado con el esquema Zod de esa sección, el mismo que usa el Worker. Los campos lo leen con `useFormContext`. El formulario se valida al guardar, y después de un error, a medida que se corrige.
- **Guardar** (`useSectionSave`): manda `PUT /api/admin/content/:seccion` con `{ hash, data }`, solo de esa sección. Si sale bien, guarda el `hash` nuevo para el próximo guardado, toma lo guardado como punto de partida y actualiza el resumen del inicio.
- **Cambios durante el guardado:** los campos no se bloquean. Si algo cambió mientras el pedido estaba en curso (un texto o una foto que terminó de subir), se conserva y queda como cambio sin guardar, sin mover el foco. Si en ese momento se tocó **Cancelar**, al terminar se muestra lo publicado.
- **Botones al final del formulario:** **Cancelar** y **Guardar**, sin una franja fija. Al lado se ve "Guardando…", "Listo, ya está publicado…" o el error, solo cuando hay algo que decir. Que haya cambios sin guardar ya lo indica el punto de la barra lateral. Lo decidió la desarrolladora.
  - **Guardar** se deshabilita sin cambios y mientras guarda, y en ese momento dice "Guardando…". Si la sección nunca se guardó (según el resumen), está activo aunque no haya cambios: así se puede publicar el texto inicial tal como está. No pide confirmación: es lo que más se hace, y si se pidiera siempre, se terminaría aceptando sin leer. Lo decidió la desarrolladora.
  - **Cancelar** está siempre disponible. Vuelve el formulario a lo último publicado (`form.reset()`) y borra el aviso del último guardado. Si la sección tiene `scope` y se está en una página interna, vuelve a la ruta base; si no, el foco va al `h1`. No pide confirmación.
  - Un botón deshabilitado muestra el cursor de bloqueo (`not-allowed`). El de espera (`progress`) queda solo para el que está enviando (`aria-busy`), porque en un botón deshabilitado daba la impresión de que la página se había colgado.
- **Errores:** el mensaje es el del Worker.
  - **400:** cada `fields[].path` con el prefijo `data.` marca su campo. Los que no son un campo (por ejemplo, `hash`) se listan debajo del mensaje. El foco va al primer campo marcado.
  - **409:** el Worker pide recargar la sección. El botón **Recargar sección** vuelve a pedirla y reemplaza lo que había en el formulario.
  - **Sesión vencida:** ofrece **Volver a entrar** en otra pestaña, sin perder lo escrito.
  - **Resultado de guardar:** el foco va al mensaje, para que el lector de pantalla lo lea. El botón queda deshabilitado y, si no, el foco se perdería.
- **Punto en la barra lateral:** la sección avisa al layout si tiene cambios (`markDirty`). Mientras los tenga, el navegador también avisa antes de cerrar o recargar la pestaña (`beforeunload`).
- **Salir con cambios:** `useBlocker` frena cualquier navegación dentro del panel (la barra lateral, el inicio, Ayuda o Atrás) y abre el diálogo con **Seguir editando** (el foco empieza ahí), **Descartar** y **Guardar**. Si guardar falla, el diálogo se cierra, la sección no cambia y el foco va al error.
  - **`scope`** (opcional): la ruta base de una sección con páginas internas. Ir a esa ruta o a una que empiece con `scope/` no se frena, porque el formulario está en la ruta padre y sigue montado: no se pierde nada. Sin `scope`, se frena cualquier cambio de dirección, como antes.
- **Resultado del guardado para las páginas internas:** `SectionForm` publica el `SaveStatus` en un contexto (`useSaveStatus()`, en `useSectionSave.ts`). Cada intento crea un objeto nuevo, así que una página puede reaccionar a cada resultado. Se eligió en lugar de un callback `onSaved` porque ese callback lo definiría la ruta padre, que no sabe qué servicio está abierto.
- **Preparar los datos** (`prepare`, opcional): transforma lo que llega del Worker antes de cargarlo en el formulario. Servicios lo usa para completar con `''` los mensajes de WhatsApp que no existen. Si no, escribir algo y borrarlo dejaría `''` donde antes no había nada, y el panel lo tomaría como un cambio.

### Servicios

Están en `src/features/admin/services/`. Las mismas pantallas sirven para `/admin/servicios-juridicos` y `/admin/servicios-contables`; solo cambia el área, y en contables suma la nota sobre el abono. Cada área se guarda por separado, con su propio hash.

| Archivo | Ruta | Qué hace |
|---|---|---|
| `ServicesPage` | `/admin/servicios-<área>` (padre) | Carga el área con `SectionEditor` (con `scope` en la ruta base) y las profesionales, y muestra la lista o un servicio con `<Outlet>` |
| `ServiceList` | Índice | Título y descripción del área, nota de abono, tabla de servicios, **Agregar +** y el diálogo de eliminar |
| `ServiceForm` | `:servicioId` | Alta o edición de un servicio |
| `service-form.ts` | | Límites, `emptyService` y el contexto que `ServicesPage` les pasa a las dos (`useServicesContext`). Los contadores (`counter` y `maxOf`) están en `sections/field-limits.ts`, compartidos con Portada |

**Un solo formulario para las dos páginas.** La lista y la página de un servicio son rutas hijas de `ServicesPage`, que tiene el formulario. Ir y volver entre ellas no pierde nada ni abre el diálogo de salir con cambios (ver `scope` en [Guardado por sección](#guardado-por-sección)). Guardar o Cancelar en cualquiera de las dos afecta a toda el área.

**Lista:**

- **Tabla:** `<table>` con `<caption>` oculto, `<th scope="col">` (Servicio, Enlace, Acciones) y `<th scope="row">` con el nombre. El enlace es `/#s-<id>`, con el id actual del formulario.
- **Celular (menos de 640 px):** las filas se apilan (nombre, enlace y botones), con `display: block`. Los encabezados de columna quedan solo para lectores de pantalla. Como Safari pierde la semántica de tabla cuando cambia el `display`, se repiten los roles (`table`, `rowgroup`, `row`…). Por eso `ServiceList.tsx` desactiva dos reglas de jsx-a11y que los marcan como redundantes.
- **Acciones:** solo ícono, con `IconButton` e `IconTooltip` de `src/components/IconButton.tsx`. Miden 44 × 44 px. El nombre accesible suma el servicio ("Eliminar Laboral"), oculto a la vista, para que un lector de pantalla no lea diez "Eliminar" iguales. **Editar** es un enlace, porque navega; Subir, Bajar y Eliminar son botones.
- **Tooltip:** muestra la acción ("Editar", "Subir"…) solo al pasar el mouse, y Escape lo cierra. No aparece con el foco: lo decidió la desarrolladora, porque al quedar a la vista después de un clic parecía trabado. Con teclado, la acción la dice el nombre accesible. Es `aria-hidden` para no leerse dos veces.
- **Agregar +:** arriba a la derecha de la tabla, con aspecto de enlace. Suma un servicio vacío al final y abre su página. Se deshabilita al llegar a 20 (`MAX_SERVICIOS_POR_AREA`), con la explicación debajo de la tabla.
- **Eliminar:** pide confirmación en un diálogo. Después, el foco pasa al botón Eliminar de la fila que ocupó su lugar, o a su Editar si quedó un solo servicio. Si queda uno solo, no se puede eliminar.
- **Subir y Bajar:** botones en lugar de arrastrar, para poder usarlos con teclado. El foco acompaña al servicio movido; si el botón quedó deshabilitado porque el servicio llegó a un extremo, pasa al otro.
- **Anuncios:** eliminar y mover se anuncian en una región `role="status"` oculta: "«Laboral» quedó en la posición 2 de 4."
- **Errores:** la fila de un servicio con errores muestra el ícono y "Tiene datos que corregir", no solo color. Si se guarda desde la lista con errores, el foco va al primer campo del área con error o, si no hay, al Editar del primer servicio con errores.
- **Foco al volver:** el enlace "Volver a la lista de servicios" lleva la posición del servicio en el estado de la navegación, y el foco va a su Editar. Con Atrás del navegador, va al `h1`.

**Página de un servicio:**

- **Dirección:** usa el id del servicio. Al entrar, se busca ese id en los valores actuales del formulario, una sola vez, y después se trabaja con esa posición. `ServiceForm` monta la página con `key={servicioId}`, así que pasar de un servicio a otro vuelve a buscar.
- **No encontramos ese servicio:** si el id no existe. Pasa con un enlace viejo, un servicio renombrado sin guardar o uno nuevo, si se recarga la página antes de guardar.
- **La dirección no cambia mientras se edita**, aunque el id siga al título. Después de un guardado exitoso (`useSaveStatus`), si el id cambió, se reemplaza la dirección con `navigate(..., { replace: true, state: KEEP_FOCUS })`: no suma una entrada al historial, no abre el diálogo porque queda dentro del `scope`, y el foco sigue en "Listo, ya está publicado…". Así, la dirección siempre corresponde a lo guardado.
- **Foco al entrar:** al título "Editar «Laboral»" (`data-page-focus`).
- **Errores en otro lado:** si al guardar hay errores en otros servicios o en los campos del área, un aviso `role="alert"` los nombra con un enlace para ir a corregirlos ("Corregir «Siniestros»"). El foco va al primer campo con error de este servicio o, si no tiene, al aviso.
- **Contadores:** los máximos salen del esquema Zod (`maxLength`), no están escritos a mano. Cuentan con `[...texto].length`, igual que Zod: un emoji simple ocupa 1, y con `.length` ocuparía 2. Si contaran distinto, el contador diría que sobra texto que el guardado acepta. Hay un test que los compara.
- **Id y enlace:** al cambiar el título se vuelve a armar el id, con `serviceId` (ver [Reglas que no se ven en los tipos](#reglas-que-no-se-ven-en-los-tipos)). El enlace resultante, `/#s-<id>`, va en la ayuda del campo Título, en la misma línea que el contador, y el lector de pantalla lo lee al entrar al campo. Un error del id se muestra como error del título.
- **Mensaje de WhatsApp:** el mensaje por defecto se muestra como sugerencia dentro del campo y también en la ayuda, porque la sugerencia desaparece al escribir. **Probar enlace** usa `whatsappDeServicio`, la misma función del sitio, con lo que hay en el formulario aunque no esté guardado. El mensaje por defecto necesita el nombre de la profesional, así que `ServicesPage` también lee `profesionales`. Si esa lectura falla, se puede editar igual, pero no se muestra el mensaje por defecto ni se puede probar el enlace.
- **Enlaces:** sin subrayado (`LINK_STYLES.action`). Los que llevan a otra pantalla tienen una flecha hacia donde van: "Volver a la lista de servicios" hacia la izquierda, "Corregir «…»" hacia la derecha.

### Portada

`src/features/admin/portada/PortadaPage.tsx`: rótulo, título y subtítulo, con contadores que salen del esquema, y la foto de fondo con `ImageField`. Se hizo en el #27 para poder probar la foto de punta a punta.

**Vista previa real:** es el mismo `Hero` del sitio, con lo que se está escribiendo, en dos pantallas: computadora (1440 × 900) y celular (390 × 844), de `PREVIEW_VIEWPORTS`. Cada una se dibuja en un `<iframe>` de ese ancho con `ViewportPreview` y se achica para entrar en el panel. Hace falta el iframe porque los estilos del `Hero` dependen del ancho de la pantalla, no del lugar que ocupa.

- El iframe no tiene `src`: es un documento vacío del mismo origen, al que se le copian las hojas de estilo del panel, y React dibuja adentro con un portal. Si el navegador reemplaza ese documento al cargarlo (Firefox), se prepara de nuevo en el evento `load`.
- No se pide nada a la red, así que no lo frena `frame-src` de la CSP. Las imágenes y los estilos que carga adentro son del mismo sitio.
- Es `inert` y `aria-hidden`: no recibe foco ni clics. Para arrastrar la foto, encima va una capa transparente (`DragSurface`).
- No muestra el encabezado del sitio, que en el celular tapa la parte de arriba de la portada.
- `Hero` recibe `background` opcional: mientras se recorta, la foto es un `<canvas>` con el recorte en lugar del `<picture>`.

El campo de la base es `subtitulo` (antes `bajada`). El cambio de nombre no migra lo guardado: una portada guardada con `bajada` hay que volver a guardarla desde el panel. El sitio todavía no estaba publicado, así que solo afecta datos locales.

### Sobre nosotras y Contacto y footer

Pantallas de texto, con el mismo patrón que Portada: `TextField` o `TextAreaField`, ayuda debajo de cada campo y contadores que salen del esquema (`counter` y `maxOf`).

- **Sobre nosotras** (`nosotras/NosotrasPage.tsx`): rótulo, título y texto.
- **Contacto y footer** (`contacto-footer/ContactoFooterPage.tsx`): dos grupos con su `h2`, Contacto (texto y horario) y Footer (descripción). Son una sola sección, como en la especificación, así que se guardan juntos con un único PUT.

### SEO

`seo/SeoPage.tsx`: título (60), descripción (160) y la imagen de vista previa, con `ImageField` y el uso `seo` (1200 × 630, JPG).

**Vista previa al compartir:** una `ImageView` propia dibuja una tarjeta como la de WhatsApp, con la imagen (o el recorte mientras se elige), el dominio y el título y la descripción que se están escribiendo.

### Privacidad y aviso legal

`legal/LegalTextPage.tsx` edita el [texto con formato](#texto-con-formato) de las dos secciones con Tiptap. Solo cambian la sección y los títulos, que llegan por props desde `admin-routes.tsx`.

| Archivo | Qué hace |
|---|---|
| `rich-text-extensions.ts` | Qué admite el editor: lo mismo que el esquema y nada más |
| `RichTextEditor.tsx` | Conecta el editor con el formulario |
| `RichTextToolbar.tsx` | La barra de botones |
| `LinkDialog.tsx` | El diálogo para agregar o cambiar un enlace |
| `LinkPreview.tsx` | El globo con la dirección del enlace |

**Configuración** (`rich-text-extensions.ts`):

- `StarterKit` sin citas, código, línea horizontal, tachado ni subrayado, y con títulos solo de nivel 2 y 3 (`NIVELES_DE_TITULO`).
- Los ítems de lista solo admiten párrafos (`FlatListItem`), porque el esquema no admite listas dentro de listas. Por eso, al pasar un título a lista, queda como párrafo.
- Enlaces con `openOnClick: false` y `autolink: false`, y con `isAllowedUri` que usa la misma regla del esquema (`ENLACE_PERMITIDO`): solo `https:` y `mailto:`.
- `injectCSS: false`, porque la CSP no admite estilos en línea. Los estilos del editor están en `src/index.css` (`.rich-text-editor`) y repiten los de `RichText`.

**Conexión con el formulario** (`useController`):

- Cada cambio pasa por `normalizarTexto`, de `shared/content/rich-text.ts`, que descarta lo que agrega Tiptap y el sitio no usa, como el `target` de los enlaces. Así, deshacer un cambio deja la sección sin cambios.
- Si el texto tiene algo que el esquema no admite, el campo muestra `FORMATO_NO_ADMITIDO` y no cambia el formulario.
- Cancelar o Recargar sección cambian el valor desde afuera, y el editor se actualiza.
- Un error al guardar lleva el foco al editor.
- El contador usa `largoDeTexto`, que cuenta igual que la validación.

**Barra:** íconos con nombre accesible y `title`, de 44 × 44 px y con `aria-pressed` en los formatos. Están Negrita, Cursiva, Título, Subtítulo, Lista numerada, Lista, Enlace, Quitar enlace, Borrar formato, Deshacer y Rehacer. Los formatos y su orden están en `RICH_TEXT_FORMATS`, en `src/config.ts`. No tiene Subrayado ni Tachado porque el sitio no los admite.

**Enlaces:**

- **Agregar:** el diálogo acepta una dirección que empiece con `https://` o un mail, que se convierte en `mailto:` (`linkHref`, en `src/utils/link-href.ts`). `www.…` se completa con `https://`. Cualquier otra cosa, como `javascript:`, se rechaza con un mensaje.
- **Ver a dónde lleva:** dentro del editor, un clic en un enlace ubica el cursor y no lo abre. Por eso, al pasar el mouse por un enlace, o con el cursor dentro de uno, aparece debajo un globo con la dirección que se abre en otra pestaña. Con el mouse, el globo se ubica en el renglón donde está el mouse, porque un enlace puede ocupar dos. Con teclado o un clic, debajo del cursor. El globo sigue visible un momento después de sacar el mouse (`LINK_PREVIEW_CLOSE_DELAY_MS`), para poder llegar a él.

**Foco:** el anillo rodea todo el recuadro, barra incluida, y no solo el área de escritura. Así queda igual al de los otros campos.

### Profesionales

`profesionales/ProfesionalesPage.tsx`: una pestaña por área, **Área jurídica** y **Área contable**, con una profesional cada una. El área se ve en la pestaña y no tiene campo: no se puede cambiar.

- **Pestañas** (`AreaTabs.tsx`): `tablist` accesible, con flechas, Inicio y Fin. Solo se ocupan de mostrar una u otra ficha, sin saber nada del formulario. Los dos paneles están siempre montados, así que cambiar de pestaña no pierde lo escrito.
- **Errores en la otra pestaña:** la pestaña con datos para corregir muestra el ícono de error y lo dice a los lectores de pantalla. Si al guardar hay un error, `ProfesionalesPage` pasa a la pestaña que lo tiene y lleva el foco a ese campo. Para eso escucha `useSaveStatus`, igual que la lista de servicios.
- **Campos:** foto (`ImageField`, uso `profesional`, 800 × 1000 en WebP), nombre, título, matrícula o trayectoria, descripción, teléfono, WhatsApp y email.
- **WhatsApp:** se valida mientras se escribe. Cuando es válido, muestra cómo queda el enlace (`wa.me/549…`) y **Probar enlace**, armado con `whatsappDeProfesional` y lo que hay en el formulario.
- **Email:** se valida al guardar, y después a medida que se corrige.
- Pestañas y no las dos fichas una debajo de la otra, para que la contadora no tenga que bajar hasta el final. Lo decidió la desarrolladora.

### Subir una imagen

`ImageField`, en `src/features/admin/media/`, es el componente de todas las fotos del panel. Recibe la clave actual, los usos que genera (por ejemplo `['portada', 'portada-movil']`) y qué hacer con las claves nuevas. No sabe de qué sección es.

1. **Elegir:** "Cambiar foto" abre el selector de archivos, que solo ofrece JPG y PNG. Se rechazan sin subir nada: otro tipo de archivo, uno que el navegador no puede leer, uno de más de 30 MB (`MAX_SOURCE_IMAGE_MB`) y una foto más chica que el mínimo del uso.
2. **Recortar y ver cómo queda:** el recorte tiene la proporción del uso y toma toda la foto a lo ancho o a lo alto. Se elige qué parte se ve arrastrando sobre la vista previa, o con las flechas del teclado (5 % por tecla, `CROP_KEY_STEP`). No hay zoom: con fotos desde el mínimo, acercar las dejaría borrosas. Si la foto ya tiene la proporción del uso, no hay nada que mover y no se muestra la ayuda.
3. **Subir:** "Usar esta foto" genera cada uso y lo sube con `POST /api/admin/media`. Las claves se ponen en el formulario solo si subieron todas: una portada no queda con la foto nueva en escritorio y la vieja en el celular.
4. **Publicar:** la sección queda con cambios sin guardar (punto en la barra lateral y diálogo al salir). La foto se publica con el Guardar de la sección, como cualquier otro cambio. Hasta entonces, el campo dice "Foto lista. Se publica cuando toques Guardar."

Cancelar es siempre posible, también mientras sube: corta la subida y no cambia nada.

**Procesamiento en el navegador** (`src/lib/image-processing.ts` y `src/utils/image-crop.ts`):

- `createImageBitmap` lee la foto respetando la orientación de la cámara (EXIF).
- La misma función, `drawCrop`, dibuja la vista previa y la imagen final, así que lo que se ve es lo que se sube.
- Cada uso se dibuja en un canvas de su medida exacta y se exporta en WebP (JPG en SEO), con calidad 0,85. Si pesa más de 2 MB, se baja a 0,75 y 0,6.
- **Safari no genera WebP desde un canvas:** devuelve PNG. En ese caso se usa JPG con las mismas medidas, que el Worker también acepta.
- **La vista previa es un `<canvas>` y no una imagen `blob:`**, para no tener que sumar `blob:` a la CSP (`img-src 'self'`).

## Worker

Un único Worker sirve el sitio y la API: es el backend del proyecto. Se configura en `wrangler.jsonc`, el archivo de Wrangler, la herramienta de Cloudflare para correrlo y publicarlo.

Todas las peticiones pasan primero por el Worker (`run_worker_first`), para que todas las respuestas lleven las [cabeceras de seguridad](seguridad.md#cabeceras-de-seguridad).

| Petición | Qué se responde |
|---|---|
| `/api/*` | La ruta de la API. Si no existe, 404 en JSON, nunca el `index.html` |
| `/media/<clave>` | Una imagen de R2. Ver [Imágenes](#imágenes) |
| `/robots.txt` y `/sitemap.xml` | Según el entorno. Ver [SEO e indexación](#seo-e-indexación) |
| `/`, `/privacidad` y `/aviso-legal` | `index.html` con los datos para buscadores y vistas previas |
| `/admin` y lo que cuelga de ahí | `index.html` con `noindex`, y React decide qué mostrar |
| Un archivo del build | Ese archivo, que el Worker pide al binding `ASSETS` |
| Un archivo de `/assets/` que no existe | 404 en JSON, nunca HTML |
| Cualquier otra dirección | 404 con `index.html`, `noindex` y el título "Página no encontrada". React dibuja la página 404 |
| Todo lo que no sea `GET` o `HEAD` fuera de `/api` | 404 en JSON |

**Por qué `not_found_handling` es `none`:** con `single-page-application`, Cloudflare respondía cualquier dirección con el inicio y un 200. Los enlaces rotos no se notaban, y una pestaña abierta antes de publicar recibía HTML cuando pedía un archivo de JavaScript viejo. Ahora lo decide `worker/controllers/page-controller.ts`.

**Si se suma una página pública,** hay que agregarla en `worker/config.ts` y en `src/app/PublicSite.tsx`. Si falta en el primero, responde 404. Una página con título y texto propios va en `LEGAL_PAGES`: de esa lista salen la dirección, el `<title>` y la fecha del sitemap.

### Orden en `worker/index.ts`

1. Middlewares de toda petición: id, log, cabeceras de seguridad y `X-Robots-Tag`.
2. Control de origen en `/api/*`.
3. Rutas de la API. **Las nuevas van acá**: después del 404 nunca se ejecutarían.
4. 404 de `/api/*`.
5. `/media`, `/robots.txt` y `/sitemap.xml`.
6. Archivos del sitio.

### SEO e indexación

Google y la vista previa de WhatsApp leen el HTML sin ejecutar JavaScript, así que los datos tienen que estar en el `index.html` que llega. `worker/controllers/page-controller.ts` los agrega con HTMLRewriter, a partir de la sección `seo`.

| Etiqueta | Valor |
|---|---|
| `<title>`, `og:title`, `twitter:title` | `seo.titulo`. En `/privacidad`: "Política de privacidad – \<título\>". En `/aviso-legal`: "Aviso legal – \<título\>" |
| `description`, `og:description`, `twitter:description` | `seo.descripcion` |
| `og:image`, `twitter:image` | `<origen>/media/<seo.imagen>` |
| `og:url`, `canonical` | `<origen>/`, `<origen>/privacidad` o `<origen>/aviso-legal` |
| `og:type`, `og:locale`, `twitter:card` | `website`, `es_AR` y `summary_large_image` |

- **Origen:** `ALLOWED_ORIGIN`, el mismo de la API del panel. Hasta el #35 está vacío en producción, así que en `npm run preview` las direcciones salen sin dominio.
- **Si KV falla, o el SEO no se guardó o no valida**, se usa el de `ejemplo.json`, también en producción: solo tiene el nombre del estudio y una descripción general. El visitante nunca ve un error por esto.
- **HTML sin `ETag`:** el de `index.html` no cambia cuando se edita el SEO, y con un 304 el navegador o un buscador se quedarían con los datos viejos. Por eso el Worker pide el archivo sin las cabeceras del visitante y responde siempre completo.
- **El resto del HTML** (`/admin` y la página 404) lleva `<meta name="robots" content="noindex, nofollow">` y ningún dato de SEO.
- **Datos estructurados:** `/` lleva además un JSON-LD de tipo `ProfessionalService`, con el nombre del estudio, la descripción, la dirección del sitio y la imagen del SEO. No tiene domicilio ni teléfonos: el estudio no publica un domicilio, y los teléfonos están en otra sección, que costaría una lectura más de KV por visita.
- **`/sitemap.xml`:** las tres páginas, cada una con la fecha del último guardado de sus secciones. Existe solo en producción y con `ALLOWED_ORIGIN` cargado.

**Indexación por entorno:**

| | Producción | Cualquier otro entorno |
|---|---|---|
| `X-Robots-Tag: noindex, nofollow` | `/admin` y `/api` | Todas las respuestas |
| `robots.txt` | Todo, salvo `/admin` y `/api`, con `/api/content` permitido | Nada |

**Por qué `robots.txt` permite `/api/content`:** Google ejecuta el JavaScript de la página, pero no pide lo que `robots.txt` le bloquea. Sin ese permiso vería "No pudimos cargar el sitio" en lugar del contenido. El JSON no aparece en los resultados porque lleva `noindex`.

Se compara `ENVIRONMENT` con `production` exacto: vacío o mal escrito también bloquea. No hay `robots.txt` ni `_headers` en `public/`: los de la maqueta bloqueaban todo, siempre.

Las rutas del panel van en `worker/routes/admin.ts`, que exige la sesión de Access en todas. Cada ruta que escribe exige además su tipo de cuerpo: JSON en `PUT /content/:seccion` e `image/*` en `POST /media`.

### API de contenido

| Ruta | Quién | Respuesta | Caché |
|---|---|---|---|
| `GET /api/content` | Cualquiera | El documento armado con las 9 secciones, sin el teléfono de las profesionales | 30 segundos en el navegador y, en producción, otros 30 en Cloudflare ([Caché del contenido](#caché-del-contenido)) |
| `GET /api/admin/me` | Panel | `{ email, nombre }`. `nombre` sale de `ADMIN_NAMES`, o es `null` | Nunca |
| `GET /api/admin/soporte` | Panel | `{ soporte: { whatsapp, email } }`, de `SUPPORT_CONTACT`, o `{ soporte: null }` si no valida | Nunca |
| `GET /api/admin/content` | Panel | `{ secciones: [{ seccion, data, hash }] }`, las 9 en orden | Nunca |
| `GET /api/admin/content/:seccion` | Panel | `{ seccion, data, hash }` de esa sección. Una sección que no existe da 404 | Nunca |
| `GET /api/admin/resumen` | Panel | `{ secciones: [{ seccion, updatedAt, updatedBy }] }`. Los dos datos son `null` si la sección nunca se guardó | Nunca |
| `PUT /api/admin/content/:seccion` | Panel | `{ hash }` de lo guardado | Nunca |
| `GET /api/admin/versions` | Panel | `{ versions: [{ versionId, seccion, updatedAt, updatedBy }] }`, de más nueva a más vieja | Nunca |
| `POST /api/admin/media?uso=<uso>` | Panel | `201 { clave }` de la imagen guardada en R2. Ver [Subida de imágenes](#subida-de-imágenes) | Nunca |

- **Secciones:** `portada`, `servicios-juridicos`, `servicios-contables`, `nosotras`, `profesionales`, `contacto-footer`, `seo`, `privacidad` y `aviso-legal`. Ver [Cómo se guarda](#cómo-se-guarda).
- **`updatedBy`:** el nombre de `ADMIN_NAMES` si la persona está ahí; si no, su mail.
- **`versions`:** con `?seccion=portada`, las de esa sección, hasta 5. Sin el parámetro, las de todas las secciones juntas, hasta 45. Una sección que no existe da 400.

El PUT recibe `{ hash, data }`: los datos de la sección y el `hash` que devolvió `GET /api/admin/content`, que indica sobre qué versión se editó. Una sección que nunca se guardó también tiene `hash`: el de su parte del contenido de ejemplo.

Controles del PUT, en orden:

| Control | Si falla |
|---|---|
| `Origin` igual a `ALLOWED_ORIGIN` | 403 |
| Sesión de Access | 401 |
| `Content-Type: application/json` | 415 |
| Cuerpo de hasta 256 KB | 413 |
| La sección existe | 404 |
| `hash` con formato SHA-256 y `data` válida según el esquema de la sección | 400, con el detalle por campo |
| `hash` igual al de la sección guardada | 409 |

**En el 413, guiarse por el estado y no por el cuerpo:** el Worker rechaza sin leer todo el envío y, en local, la conexión a veces se corta antes de que llegue el mensaje.

### API de contacto

`POST /api/contact` recibe el formulario del sitio y manda la consulta por mail a la profesional del área elegida. Es pública: no pide sesión. Responde `200 { "ok": true }`, sin caché. No guarda nada: ni en KV ni en los logs.

Controles, en orden:

| Control | Si falla |
|---|---|
| `Origin` igual a `ALLOWED_ORIGIN` | 403 |
| `Content-Type: application/json` | 415 |
| Cuerpo de hasta 16 KB | 413 |
| Hasta 5 intentos por minuto por IP (`CONTACT_RATE_LIMITER`) | 429, con un mensaje que sugiere WhatsApp |
| Datos válidos según `contactSchema` (en el middleware y otra vez en el service) | 400, con el detalle por campo |
| Token de Turnstile válido, verificado con Cloudflare | 400 en `turnstileToken` |
| Envío del mail | 502, con un mensaje que sugiere WhatsApp |

- **El límite va antes de validar,** para que un envío inválido también cuente como intento. La clave es la IP (`CF-Connecting-IP`), que no se registra. Cloudflare cuenta por ubicación y en periodos de 60 s: es un freno, no un conteo exacto.
- **La misma petición no manda dos mails:** el token de Turnstile sirve una sola vez, así que repetirla da 400. **Un reintento a mano sí puede duplicar:** después de cada intento el widget entrega un token nuevo, y si lo que se perdió fue la respuesta, el primer mail ya había salido. Se acepta: es mejor recibir una consulta dos veces que perderla.
- **Capas:** la ruta (`worker/routes/contact.ts`) suma los middlewares; el controller arma el service con lo que hay en `c.env`; el service (`contact-service.ts`) valida, verifica Turnstile y envía; `turnstile-verifier.ts` y `email-sender.ts` hablan con Cloudflare y con Google; `contact-email.ts` y `mime.ts` arman el mail, sin efectos.
- **El mail:** asunto "Consulta web – Área jurídica" o "Consulta web – Área contable", con los datos de la persona en texto plano y en HTML. En el HTML se escapa todo lo que escribió. `Reply-To` es el email de la persona, así que "Responder" le contesta directo.
- **Constancia de aceptación:** el mail termina con la fecha y la hora en que la persona aceptó, puestas por el Worker, y la versión publicada de la política de privacidad y del aviso legal (`acceptance.ts`). La versión es la fecha del último guardado de cada sección, leída de KV después de verificar Turnstile. Si KV falla, el mail sale igual y aclara que no se pudo consultar la versión: es peor perder la consulta. Si un texto cambió mientras la persona tenía la página abierta, figura la versión publicada al enviar, no la que leyó.
- **Encabezados:** los acentos van codificados (RFC 2047) y cualquier salto de línea en un encabezado se rechaza antes de armar el mail. El esquema ya rechaza el nombre con saltos de línea; el control del MIME es una segunda barrera.
- **`EmailSender`:** el tipo que usa el service. Hay dos: `createGmailSender`, el real, y `createFakeSender`, que no manda nada y registra solo el área. El falso se usa en los tests y en local con `DEV_FAKE_EMAIL=true`; con cualquier otro `ENVIRONMENT`, esa variable no tiene efecto.

**Tiempo máximo:** cada llamada a Turnstile, al token de Google y a Gmail se corta a los 10 s (`EXTERNAL_TIMEOUT_MS`) y da el mismo 502. Las tres suman 30 s como máximo, menos que los 45 s que espera el navegador, así la persona recibe la respuesta del Worker. Si lo que se cortó fue el envío, Gmail pudo haberlo aceptado igual: es el mismo caso del reintento a mano.

Cuando el envío falla, además de la línea de la petición se registra una con el id, la ruta y uno de estos códigos, nunca con datos de la consulta:

| `errorCode` | Qué pasó | Qué revisar |
|---|---|---|
| `turnstile_config_failed` | Falta `TURNSTILE_SECRET_KEY` o Cloudflare la rechazó | El secreto, y que sea del mismo widget que la clave pública |
| `turnstile_unreachable` | Turnstile no respondió a tiempo o respondió con un error. Lleva el `status` si hubo respuesta | Si se repite, el estado de Cloudflare |
| `email_config_failed` | Falta alguno de los `GMAIL_*` | Los secretos del entorno |
| `email_token_failed` | Google rechazó el token de actualización o no respondió. Lleva el `status` si hubo respuesta | Que la contraseña del Gmail remitente no haya cambiado y que la app de Google Cloud siga en Producción. Si no, generar otro token ([implementacion.md](implementacion.md)) |
| `email_send_failed` | Gmail rechazó el mail o no respondió. Lleva el `status` si hubo respuesta | El tope diario de Gmail o una caída de Google |
| `email_header_rejected` | Un encabezado traía un salto de línea | Nada: el esquema ya debería haberlo frenado |
| `contact_failed` | Un error no previsto al verificar o al enviar | El código: no debería pasar |
| `invalid_contact_emails` | `CONTACT_EMAILS` no es un JSON con un mail válido en `juridica` y en `contable` | El secreto |

### Envío de las consultas

**Decisión del #28:** cada consulta llega al Gmail de la profesional del área y se responde desde ahí. La envía el Worker con la API de Gmail, desde un Gmail dedicado al formulario, con OAuth y solo el permiso `gmail.send`.

Por qué así:

- **El estudio no tiene dominio propio,** y las profesionales usan sus Gmail personales. Sin dominio no se puede usar el envío de mails de Cloudflare, y mandar "desde" un dominio inventado no pasa SPF, DKIM ni DMARC: termina en spam y es suplantación.
- **Las clientas quieren empezar sin costo.** Un servicio de email transaccional (Brevo y similares) era la opción de la especificación, pero lo descartaron.
- **No SMTP con contraseña de aplicación:** esa contraseña abre toda la casilla, y en Workers habría que escribir el SMTP a mano sobre sockets. Con OAuth la credencial solo puede enviar, y son dos `fetch`: pedir el token y mandar el mail.
- **Un Gmail dedicado y no el de una profesional:** si la credencial se filtra, no expone la casilla de nadie, y cambiar de profesional no obliga a generar otra.

Límites y mantenimiento:

- **Gmail admite unos 500 envíos por día.** Para un estudio que recién empieza alcanza de sobra.
- **El token deja de funcionar** si se cambia la contraseña del Gmail remitente, si se revoca el acceso o si pasan 6 meses sin usarse. Se nota porque el formulario da 502 y el log muestra `email_token_failed`. Se genera otro con [implementacion.md](implementacion.md).
- **Para cambiar los destinos** (por ejemplo, de las casillas de prueba a las de las profesionales) se actualiza `CONTACT_EMAILS`: no cambia el código.
- **Si el estudio crece,** el paso natural es Google Workspace con dominio propio. El Worker no cambia: se cargan otras credenciales y otro remitente.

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
| `incompleteContent` | 500 | `content_incomplete`: falta guardar alguna sección (ver [Cómo se guarda](#cómo-se-guarda)) |
| Cualquier otro error | 500 | `internal_error` |

El mensaje lo ve la persona que usa el sitio: sin detalles internos ni datos personales.

Cuando los datos no pasan la validación, el error suma `fields`, para que el formulario marque cada campo. Es opcional: el resto de los errores no lo lleva.

```json
{
  "error": {
    "code": "bad_request",
    "message": "Hay datos que corregir. Revisá los campos marcados.",
    "fields": [{ "path": "data.titulo", "message": "Completá el título de la portada." }]
  }
}
```

`path` parte del cuerpo enviado, por eso empieza con `data`.

### Logs

Una línea JSON por petición:

```json
{ "requestId": "d8bc644c-…", "method": "GET", "path": "/api/inexistente", "status": 404, "durationMs": 2, "errorCode": "not_found" }
```

- `requestId` es el mismo que llega en la cabecera `X-Request-Id`. Sirve para encontrar en el log una petición que falló.
- `errorCode` aparece solo si hubo un error.
- `durationMs` puede dar 0 en Cloudflare: ahí el reloj avanza solo cuando el Worker espera algo externo, como KV.
- En `npm run dev` también aparecen los archivos internos de Vite, porque todo pasa por el Worker.

**Dónde se ven:** en producción se guardan en Cloudflare (`observability` en `wrangler.jsonc`), en el panel del Worker, sección Observability. El plan gratuito los conserva pocos días y **no avisa a nadie**: si el formulario falla, hay que entrar a mirar. Alcanza con buscar por `errorCode`.

Qué no se registra y por qué: [seguridad.md](seguridad.md#errores-y-logs).

### Caché del contenido

En producción, `GET /api/content` pasa por `worker/middlewares/edge-cache.ts`, que guarda la respuesta 30 s con la [Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/) de Cloudflare. Así, muchas visitas seguidas cuestan una sola lectura de KV.

- **La query no cuenta:** la clave es la dirección sin query. Agregar `?x=1` no esquiva la caché.
- **Solo se guardan respuestas correctas.** Un error no queda pegado.
- **Si la caché falla,** se lee de KV como siempre.
- **Cada respuesta lleva su propio `X-Request-Id`** y las cabeceras de seguridad, aunque el contenido salga de la caché.
- **Es por ubicación:** cada centro de datos de Cloudflare tiene la suya.
- **Necesita dominio propio:** en una dirección `workers.dev` la Cache API no guarda nada, y el sitio funciona igual, sin caché.
- **El panel no la usa:** siempre lee lo último de KV.

### Velocidad de carga

- **Archivos del build (`/assets/`):** se guardan un año en el navegador (`immutable`). Su nombre cambia cuando cambia su contenido, así que nunca queda uno viejo. Los de `public/`, que conservan el nombre, se revalidan en cada visita.
- **Foto de la portada:** el Worker agrega al HTML de `/` un `preload` para cada tamaño (`worker/controllers/preload-html.ts`), y el navegador baja solo el que le corresponde. Sin eso, la foto recién se pide después de bajar el JavaScript y el contenido. Cuesta una lectura más de KV por visita. Si esa lectura falla, la página sale igual, sin precarga.
- **El corte entre celular y escritorio** es `PORTADA_MOVIL_MEDIA`, en `shared/media.ts`: lo usan la precarga y `Hero.tsx`. Si fueran distintos, se bajarían las dos fotos.
- **El `<img>` de la portada no lleva `src`, a propósito:** las dos fotos van en `<source>`. React crea el `<img>` antes de ponerlo en el `<picture>`, y con `src` Safari bajaba también la foto de escritorio en el celular.
- **El contenido no se precarga.** Se probó: no mejoraba los tiempos, y WebKit, el motor de Safari, pedía `/api/content` dos veces en las pruebas.
- **Turnstile se carga al acercarse al formulario** (`useNearScreen`, a 1000 px). Es más de la mitad de lo que bajaba cada visita: 328 KB de 571.

Medido con Lighthouse en modo celular, sobre `npm run preview` con compresión (diciembre de 2026):

| | Antes | Después |
|---|---|---|
| Rendimiento | 94 a 99 | 99 a 100 |
| Aparece la foto de portada (LCP) | 2,2 a 2,7 s | 1,7 a 1,9 s |
| Descarga inicial | 571 KB | 243 KB |

### Respaldo diario

Una tarea programada ([Cron Trigger](https://developers.cloudflare.com/workers/configuration/cron-triggers/)) corre en el mismo Worker todos los días a las 06:00 UTC, las 3 de la mañana en Argentina. Está solo en `env.production`. Entra por `scheduled` en `worker/index.ts` y sigue las capas de siempre: `backup-controller.ts`, `backup-service.ts` y los repositorios.

**No está en la especificación.** Se agregó porque las 5 versiones por sección viven en el mismo KV que el contenido: si se borra ese KV, se pierden juntas.

Qué guarda en el bucket `BACKUPS`, separado del de las imágenes:

- **`contenido/<fecha>.json`:** las secciones guardadas, una entrada por clave de KV. Es el formato de `wrangler kv bulk put`, así que se restaura con un comando, sin un script. Una sección que nunca se guardó no aparece.
- **`media/<clave>`:** las imágenes. Se copian solo las que faltan, y nunca se borran.

Qué garantiza:

1. **Primero el contenido, después las imágenes y al final la limpieza.** Si falla un paso, los siguientes no corren. Un fallo nunca borra respaldos.
2. **Con KV vacío no escribe nada:** es una señal de que algo se borró, y se registra como error.
3. **Conserva los 30 más nuevos** (`MAX_BACKUPS`), por cantidad y no por antigüedad: si la tarea deja de correr, los que hay no se vencen.
4. **Se puede repetir:** dos veces el mismo día actualizan el mismo archivo.

**Límites:** si se pierden algunas secciones y no todas, el respaldo de ese día sale incompleto; los de los días anteriores siguen enteros. Y como el bucket está en la misma cuenta de Cloudflare, no protege si se pierde la cuenta: para eso, cada tanto conviene bajar una copia.

Registra una línea por día: `{"event":"backup","sections":9,"images":0}`, donde `images` son las nuevas, o un `errorCode`. Los códigos y los pasos para restaurar: [implementacion.md](implementacion.md#respaldo-y-restauración).

### Cuota

Cada archivo que pide el navegador cuenta como una petición. El [plan gratuito](https://developers.cloudflare.com/workers/platform/pricing/) incluye 100.000 por día: unas 8.000 visitas, estimando 12 archivos por visita. Si se supera, el sitio da error hasta el día siguiente (00:00 UTC).

KV también tiene su cuota en el [plan gratuito](https://developers.cloudflare.com/kv/platform/pricing/): 100.000 lecturas y 1.000 escrituras por día.

- **Las lecturas las gastan los visitantes del sitio**, no el panel: sin la [caché](#caché-del-contenido), cada visita hace 11, dos del HTML (`seo` y `portada`) y 9 de `GET /api/content`, una por sección.
- **El techo, sin contar la caché, es de unas 9.000 visitas por día.** No es lo que se espera recibir, sino el máximo antes de que KV empiece a fallar. Como el límite de peticiones llega antes, en 8.000, no es lo primero que se agota.
- **El panel casi no gasta:** guardar una sección son dos escrituras, más los borrados de versiones viejas.

Si el sitio crece, en este orden:

1. **Gratis:** cambiar `run_worker_first` por `["/*", "!/assets/*"]`. JavaScript, CSS y tipografías dejan de gastar cuota, pero también de llevar las cabeceras del Worker: hay que darles `X-Content-Type-Options: nosniff` con un archivo `public/_headers`.
2. **Plan pago:** desde USD 5 por mes, con 10 millones de peticiones mensuales incluidas y sin tope diario.

### Entornos

| Entorno | Dónde se define | Cuándo se usa |
|---|---|---|
| Local | Nivel superior de `wrangler.jsonc` | `npm run dev` y los tests |
| Producción | `env.production` | `npm run build`, `npm run preview` y `npm run deploy` |

El entorno se elige al compilar, en `vite.config.ts`. Pasarle `--env` a `wrangler deploy` no lo cambia.

**`npm run preview` se comporta como producción:** muestra el sitio solo si las 9 secciones están guardadas. Se guardan desde el panel con `npm run dev`, porque los dos usan el mismo KV local mientras el de producción no tenga `id`. Cuando lo tenga, hay que cargarle un respaldo: `npx wrangler kv bulk put <archivo> --binding CONTENT --env production --local`.

Wrangler no hereda variables, secretos, KV ni R2 entre entornos: lo que se agrega va en los dos.

### Variables y recursos

| Nombre | Tipo | Para qué |
|---|---|---|
| `CONTENT` | KV | Contenido del sitio |
| `MEDIA` | R2 | Imágenes. El bucket se llama `estudio-integral-media`, también en `env.production`: con otro nombre, `npm run preview` no encuentra las fotos guardadas en local |
| `BACKUPS` | R2 | [Respaldo diario](#respaldo-diario). En local, el bucket se llama `estudio-integral-respaldos` |
| `ASSETS` | Archivos estáticos | Archivos del build. No existe en los tests: se pasa uno falso |
| `ENVIRONMENT` | Variable | `local` o `production` |
| `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` | Variable | Verificar el JWT de Cloudflare Access |
| `ALLOWED_ORIGIN` | Variable | Origen aceptado por la API del panel |
| `SUPPORT_CONTACT` | Variable | WhatsApp y mail de la desarrolladora para la Ayuda del panel, en JSON: `{"whatsapp":"549…","email":"…"}`. Lo entrega `GET /api/admin/soporte`. Por ahora tiene valores de ejemplo |
| `CONTACT_RATE_LIMITER` | Rate limiting | 5 intentos por minuto por IP en `POST /api/contact` |
| `TURNSTILE_SECRET_KEY` | Secreto | Antispam del formulario |
| `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` | Secreto | El cliente OAuth del proyecto de Google Cloud |
| `GMAIL_REFRESH_TOKEN` | Secreto | El permiso `gmail.send` que dio el Gmail remitente |
| `GMAIL_SENDER` | Secreto | El Gmail remitente: el mismo que autorizó el token |
| `CONTACT_EMAILS` | Secreto | Adónde llega cada consulta, en JSON: `{"juridica":"…","contable":"…"}`. Es secreto para que los Gmail personales no queden en el repositorio |
| `ADMIN_NAMES` | Secreto | Nombre de cada usuaria del panel por mail, en JSON: `{"mail":"Nombre"}`. Es secreto para que los Gmail personales no queden en el repositorio |
| `DEV_AUTH_BYPASS` | Secreto, solo local | Simular una sesión de Access |
| `DEV_FAKE_EMAIL` | Secreto, solo local | `true` no manda mails: registra solo el área de cada consulta |

Los ids de KV y R2 y los valores vacíos de producción se completan en el #34 y el #35.

## Contenido

El sitio recibe todo su contenido como un único JSON, que el Worker arma con las 9 secciones guardadas por separado (ver [Cómo se guarda](#cómo-se-guarda)). `shared/content/schema.ts` define su forma con Zod y es la fuente de verdad para el Worker y el panel: los tipos (`Content`, `Area`, `Servicio`, `Profesional`) salen de ahí y los mensajes de error ya están escritos para mostrarse en el panel.

`shared/content/ejemplo.json` tiene los textos de la maqueta. Los nombres, teléfonos y mails son de ejemplo.

### Reglas que no se ven en los tipos

- **Textos:** se guardan sin espacios en los extremos. Uno con solo espacios cuenta como vacío.
- **`id` de servicio:** es el ancla `#s-<id>`, así que no se puede repetir. Empieza con el área: `juridica-laboral`, `contable-monotributo`. Así dos áreas nunca tienen el mismo id, y cada una se valida sola, sin mirar la otra. Dentro de un área se controla que no haya dos iguales. Es un texto legible y no un UUID, porque se ve en los enlaces que se comparten. Lo arma el panel a partir del título (`src/utils/service-id.ts`): el área, un guion y el título en minúsculas, sin tildes y con guiones (`juridica-derecho-del-consumidor`), hasta 60 caracteres. Si ya existe en el área, suma `-2`, `-3`, etc. **Sigue al título:** si se edita el título, cambia el id, y con él el enlace. Los enlaces viejos que alguien haya compartido abren la página arriba de todo. Lo decidió la desarrolladora: prefirió que el enlace siempre coincida con el nombre del servicio.
- **Título de servicio:** no se repite dentro de un área, sin distinguir mayúsculas ni tildes ("Laboral" y "laboral" son el mismo). En áreas distintas sí se puede repetir.
- **`mensajeWhatsapp`:** puede faltar o estar vacío. En los dos casos se usa el mensaje por defecto.
- **Profesionales:** una por área. No es una regla aparte: `profesionales` es `{ juridica, contable }`, así que la forma ya lo obliga. Ver [Decisiones](#decisiones).
- **Servicios:** entre 1 y 20 por área.
- **Campos desconocidos:** se descartan sin dar error. Así, una versión vieja sigue siendo legible si después se quita un campo.
- **Largos:** Zod cuenta un emoji como un carácter y `.length` como dos. Los contadores del panel tienen que usar `[...texto].length` para coincidir.

### Cómo se guarda

KV es el almacenamiento de Cloudflare: guarda pares clave → valor. No es una base de datos, así que no tiene tablas ni transacciones.

Cada una de las 9 secciones del contenido tiene sus propias claves, y el panel guarda de a una sección:

| Sección | Parte del contenido |
|---|---|
| `portada` | `portada` |
| `servicios-juridicos` | `areas.juridica` |
| `servicios-contables` | `areas.contable` |
| `nosotras` | `nosotras` |
| `profesionales` | `profesionales` |
| `contacto-footer` | `contacto` y `footer` |
| `seo` | `seo` |
| `privacidad` | `privacidad` |
| `aviso-legal` | `avisoLegal` |

La lista y el esquema de cada sección están en `shared/content/sections.ts`, porque los usan el Worker y el panel. Repartir el documento en secciones y volver a armarlo es trabajo solo del Worker, en `worker/models/content-sections.ts`.

**Por qué una clave por sección:** KV no puede leer un valor, combinarlo con un cambio y guardarlo en un solo paso. Con un único documento, si dos personas guardaban casi a la vez secciones distintas, el segundo guardado partía del documento sin el primer cambio y lo borraba sin aviso. Con una clave por sección, guardar secciones distintas nunca se pisa.

| Clave | Qué guarda |
|---|---|
| `content:<sección>:current` | Lo publicado de esa sección: `data`, `hash`, `versionId`, fecha, mail de quien guardó y la sección |
| `content:<sección>:v:<fecha ISO>:<versionId>` | Una copia igual por cada guardado. La fecha en la clave las ordena, y sus metadatos permiten listarlas sin leer el contenido |

**`hash`:** SHA-256 de los datos de la sección, escritos con las claves ordenadas. El mismo contenido da siempre el mismo hash, aunque llegue con las claves en otro orden.

Al guardar una sección, en este orden:

1. Se valida con el esquema de la sección: en el middleware y otra vez en el service.
2. Si los datos son idénticos a los publicados, se devuelve ese hash sin escribir nada. Si la sección nunca se guardó, se escribe aunque sean iguales al ejemplo: si no, no habría forma de publicarla.
3. Se compara el `hash` recibido con el de la sección guardada. Si no coinciden, 409.
4. Se escribe la versión nueva en el historial.
5. Se reemplaza `content:<sección>:current`. **Recién acá se publica.**
6. Se borran las versiones de esa sección que pasan de 5. Las de las otras secciones no se tocan.

Qué pasa si algo falla:

- **Antes del paso 5:** el sitio sigue mostrando lo anterior. La versión del paso 4 puede quedar en el historial sin haberse publicado, y así no se pierde lo editado.
- **En el paso 6:** el guardado vale. El siguiente guardado de esa sección completa la limpieza.
- **Se pierde la respuesta y se reintenta:** por el paso 2, se devuelve el mismo hash, sin duplicar la versión ni dar conflicto.

**Una sección que todavía no se guardó:**

- **En el panel**, arranca con su parte de `ejemplo.json`, en todos los entornos.
- **En el sitio local**, también se muestra el ejemplo.
- **En el sitio de producción**, `GET /api/content` responde 500 con `content_incomplete` y se ve "No pudimos cargar el sitio", hasta que estén guardadas las 9. Es preferible a publicar profesionales, teléfonos y textos legales de ejemplo. Lo decide `createPublicContentRepository`: solo `ENVIRONMENT=local` habilita el ejemplo.

**Lecturas:** `GET /api/content` lee las 9 claves en paralelo y arma el documento. El HTML de `/privacidad` y el de `/aviso-legal` leen solo `content:seo:current`, y el de `/`, también `content:portada:current`, para [precargar la foto](#velocidad-de-carga).

**Demora:** KV tiene consistencia eventual. Un cambio puede tardar alrededor de un minuto en verse en todas las ubicaciones de Cloudflare, más hasta 30 segundos de la caché de Cloudflare y 30 de la del navegador. Por eso, al guardar, el panel dice "Listo, ya está publicado. Suele verse en segundos, en algunos casos puede tardar hasta dos minutos." Se evaluó pasar a D1 para que se viera al instante, y la desarrolladora decidió seguir con KV: el sitio se lee mucho más de lo que se edita, y KV está pensado para ese uso.

**Caso límite: dos guardados de la misma sección dentro del mismo minuto.** Por esa misma demora, si dos personas guardan **la misma** sección con menos de un minuto de diferencia, las dos pueden ver el hash anterior, y queda publicado el último guardado sin que el primero reciba el 409. Se acepta porque son dos editoras que guardan pocas veces, y porque las dos versiones quedan en el historial. Con secciones distintas esto no pasa. Un control estricto necesitaría otro servicio, que la especificación no incluye.

#### Cambios en el esquema

**Al agregar un campo obligatorio o cambiar su formato:** lo que ya está guardado queda con la forma anterior, y no se valida al leer. Hay que agregarlo como opcional o actualizar antes lo guardado.

**Al agregar una sección con el sitio ya publicado:** hasta que se guarde, el sitio entero responde `content_incomplete`. Antes de desplegar, hay que cargar en KV su clave `content:<sección>:current`, con el mismo formato que las demás y con `wrangler kv bulk put`, como en [una restauración](implementacion.md#restaurar-el-contenido).

**Si guardaste contenido en local antes del #17**, quedó sin `portada.imagenMovil` y con la privacidad como texto plano. Para volver al contenido de ejemplo, detener `npm run dev` y borrar la carpeta `.wrangler/state/`. Se pierde todo lo guardado en el KV y el R2 locales: después, correr `npm run media:local`. En producción todavía no hay nada guardado.

**Si guardaste contenido en local antes del #23 y el #25**, hay dos cambios que no se migran:

- La sección `contacto-pie` pasó a llamarse `contacto-footer`, y su campo `pie`, `footer`. Lo guardado en `content:contacto-pie:*` ya no se lee, y la sección muestra el ejemplo hasta que se vuelva a guardar.
- `profesionales` pasó de una lista a `{ juridica, contable }`. Lo guardado como lista no valida y rompe el sitio local.

Se resuelve igual que arriba: detener `npm run dev`, borrar `.wrangler/state/` y correr `npm run media:local`.

**Si solo guardaste contenido en local antes del #60**, está en `content:current`, una clave única que ya no se lee: cada sección muestra el ejemplo hasta que se guarde.

### Agregar un campo

Por ejemplo, un horario de feriados en Contacto:

1. **Esquema:** sumarlo en su bloque de `shared/content/schema.ts`, con su largo máximo y su mensaje de error. Si el sitio ya está publicado, tiene que ser opcional (ver [Cambios en el esquema](#cambios-en-el-esquema)).
2. **Ejemplo:** darle un valor en `shared/content/ejemplo.json`.
3. **Panel:** sumar un `TextField` o `TextAreaField` en la pantalla de la sección, en `src/features/admin/`, con `register`, su error y su contador (`counter` y `maxOf`, que toman el máximo del esquema).
4. **Sitio:** mostrarlo en el componente que corresponda, en `src/features/`. Si es opcional, contemplar que falte.
5. **Tests y guía:** probar el campo en el test de la pantalla y explicarlo en `docs/producto.md`, que es también la Ayuda del panel.

El Worker no cambia: valida y guarda con el mismo esquema. La excepción es la ficha de cada profesional: para que un campo nuevo llegue al sitio hay que sumarlo en `toPublicProfessional`, en `worker/models/content-sections.ts`. Si el campo es una foto, se usa `ImageField` y hay que sumar su uso y sus medidas en `shared/media.ts` y en `src/config.ts`.

### Agregar una sección

Cada sección tiene su clave en KV, su pantalla y su botón Guardar. En este orden:

1. **`shared/content/schema.ts`:** el bloque nuevo, dentro de `contentSchema`. Y su valor en `ejemplo.json`.
2. **`shared/content/sections.ts`:** el nombre en `SECCIONES` y su esquema en `seccionSchemas`. El nombre es parte de la clave de KV y de la dirección del panel: cambiarlo después deja sin leer lo guardado.
3. **`worker/models/content-sections.ts`:** cómo se separa del documento (`toSections`) y cómo se arma lo que recibe el sitio (`toPublicContent`).
4. **`worker/repositories/content-repository.ts`** (su lectura en `getAll`) **y `worker/services/content-service.ts`** (`sectionData`).
5. **`src/config.ts`:** su nombre visible en `ADMIN_SECTIONS`. Sin esto, no aparece en el menú del panel.
6. **`src/features/admin/`:** su pantalla, con `SectionEditor` (ver [Guardado por sección](#guardado-por-sección)), y su caso en `sectionRoute`, de `admin-routes.tsx`.
7. **El sitio:** el componente que la muestra.
8. **Tests, guía y documentación:** los tests que cuentan 9 secciones, `docs/producto.md` y las tablas de este documento.

Con los pasos 1 y 2 hechos, `npm run typecheck` marca lo que falta en el 3, el 4 y el 6. El 5 no lo detecta.

**Con el sitio ya publicado,** antes de desplegar hay que cargar la sección en KV: si falta una, el sitio entero deja de mostrarse (ver [Cambios en el esquema](#cambios-en-el-esquema)).

### Texto con formato

`privacidad.texto` y `avisoLegal.texto` no son texto plano: son el JSON que produce Tiptap, el editor del panel (ver [Privacidad y aviso legal](#privacidad-y-aviso-legal)). Lo define `shared/content/rich-text.ts` y lo muestra `RichText`.

| Admite | No admite |
|---|---|
| Títulos de nivel 2 y 3 | Título principal: lo pone la página |
| Párrafos y saltos de línea | Imágenes, tablas, citas y código |
| Listas con viñetas o numeradas | Listas dentro de listas |
| Negrita, cursiva y enlaces `https:` o `mailto:` | Subrayado, colores y cualquier otro enlace |

- **Algo fuera de la lista:** no valida. No se descarta en silencio, porque se perdería parte del texto sin aviso.
- **Atributos de más**, como el `target` que Tiptap agrega a los enlaces: se descartan.
- **Largo:** hasta 30.000 caracteres, contando solo el texto.
- **Para admitir algo nuevo:** sumarlo en el esquema, en `RichText` y en el editor del panel (`rich-text-extensions.ts` y `RICH_TEXT_FORMATS`). Si falta en `RichText`, TypeScript avisa.

Los dos textos de `ejemplo.json` son provisorios, y lo dicen. Los definitivos los escribe la abogada del estudio.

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

Las usuarias solo pueden elegir archivos **JPG o PNG**; el panel bloquea el resto. El navegador los convierte a WebP antes de subirlos, por eso el esquema acepta claves `.webp` además de `.jpg` y `.png`.

**La portada tiene dos fotos:** `imagen`, de 1920 px de ancho, e `imagenMovil`, de 960 px, que se usa hasta 720 px de pantalla. Son dos campos, y no un nombre deducido del otro, para que el esquema controle que estén las dos. El panel las genera a partir de un solo archivo y del mismo recorte.

Las imágenes de ejemplo están en `shared/content/media/` y se cargan en el R2 local con `npm run media:local`. No van en `public/`, para que no se publiquen con el sitio.

#### Usos y medidas

Están en `shared/media.ts`, que usan el panel y el Worker:

| Uso | Medida | Formato | Foto mínima | Campo |
|---|---|---|---|---|
| `portada` | 1920 × 800 (2,4:1) | WebP | 1229 × 512 | `portada.imagen` |
| `portada-movil` | 960 × 400 | WebP | (sale del mismo recorte) | `portada.imagenMovil` |
| `profesional` | 800 × 1000 (4:5) | WebP | 533 × 667 | `profesionales.<área>.foto` |
| `seo` | 1200 × 630 | JPG | 800 × 420 | `seo.imagen` |

- **Portada en 2,4:1:** el #27 dice "horizontal amplia" sin proporción. Es la forma de la portada en la computadora (1440 × 640), así se recorta poco. Las imágenes de ejemplo siguen en 1920 × 1120: solo se controla la medida de lo que se sube.
- **Fotos más chicas que la medida final:** se aceptan y el navegador las agranda al dibujarlas. El mínimo es la medida final por `MIN_SOURCE_SCALE`, en `src/config.ts`: 0,64 en la portada (512 px de alto), que va bajo una capa oscura y no deja ver la falta de detalle, y 2/3 en el resto. Lo decidió la desarrolladora: 1920 px de ancho dejaba afuera casi todas las fotos de prueba.
- **SEO en JPG:** algunas aplicaciones no muestran WebP en la vista previa de un enlace. Lo decidió la desarrolladora; el #27 pedía todo en WebP.
- **WebP o JPG según el navegador:** si no puede generar WebP (Safari), sube JPG con la misma medida. Lo decidió la desarrolladora. La clave lleva la extensión real.

#### Subida de imágenes

`POST /api/admin/media?uso=<uso>`, con los bytes de la imagen como cuerpo (no un formulario). Controles, en orden:

| Control | Si falla |
|---|---|
| `Origin` igual a `ALLOWED_ORIGIN` | 403 |
| Sesión de Access | 401 |
| `Content-Type: image/…` | 415 |
| Hasta 2 MB (`MAX_IMAGEN_BYTES`) | 413 |
| `uso` de la lista | 400 |
| Tipo real por los primeros bytes: WebP (`RIFF…WEBP`) o JPEG (`FF D8 FF`) | 400 |
| Ancho y alto del encabezado iguales a los del uso | 400 |

- **La clave la arma el Worker:** `<uso>/<uuid>.<webp|jpg>`. El cliente no puede elegirla: cualquier otro parámetro se ignora.
- **No se confía en el `Content-Type`** para saber el tipo: lo deciden los primeros bytes (`worker/models/image-header.ts`). En R2 se guarda con el tipo detectado, y `/media` lo vuelve a sacar de la extensión.
- **Las medidas se leen del encabezado** sin decodificar la imagen, que no entraría en los límites de CPU del Worker.
- **Subir no publica:** solo escribe un archivo nuevo en R2. La imagen llega al sitio cuando se guarda la sección con su clave, con el mismo cambio de puntero de [Cómo se guarda](#cómo-se-guarda).

#### Imágenes sin usar

Las imágenes que se reemplazan **no se borran** de R2: guardar nunca borra, y una versión anterior de la sección todavía puede usarlas. También quedan sin usar las que se suben y nunca se guardan (por ejemplo, si se descarta el cambio) y las de una subida de portada que falla a la mitad. Con este volumen no tienen costo que importe. Se pueden limpiar más adelante, comparando las claves de R2 con las que usan las versiones guardadas.

### Enlaces de WhatsApp

Todos los enlaces se arman con `shared/whatsapp.ts`, nunca a mano en un componente.

| Dónde | Función |
|---|---|
| Tarjeta de servicio | `whatsappDeServicio(profesionales[area], servicio)` |
| Sobre nosotras | `whatsappDeProfesional(profesional)` |
| Menú móvil | `whatsappDeProfesional(profesionales[area])` |
| Sugerencia del campo en el panel | `mensajePorDefecto(profesional, servicio)` |
| "Probar enlace" en Servicios y en Profesionales del panel | `whatsappDeServicio` y `whatsappDeProfesional`, con lo que hay en el formulario |

- **Una profesional por área, siempre:** `profesionales` es un objeto con una clave por área, así que no hay que buscarla ni puede faltar.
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

**jsdom no mide el texto:** `Range.getClientRects` no existe, y el editor de Privacidad lo necesita para llevar el cursor a la vista. `src/test/setup.ts` lo completa con un rectángulo vacío.

**En Windows**, si los tests del frontend fallan con `Vitest failed to find the current suite`, la terminal está en `c:\` en minúscula. Se resuelve entrando a la carpeta con `C:\` en mayúscula.

### Tests E2E

Prueban en Chromium, con Playwright, solo los flujos que no pueden fallar:

| Archivo | Flujo |
|---|---|
| `e2e/panel.spec.ts` | Editar un servicio y verlo en el sitio; cambiar la foto de la portada y verla; guardar dos secciones seguidas y ver los dos cambios; salir con cambios sin guardar y usar cada opción del diálogo |
| `e2e/contact-form.spec.ts` | Enviar el formulario vacío, corregir los errores, enviarlo una sola vez y ver la confirmación |
| `e2e/mobile-menu.spec.ts` | En el celular, abrir el menú, elegir un servicio y llegar a su tarjeta |

La primera vez, y cada vez que se actualice Playwright, bajar el navegador:

```bash
npx playwright install chromium
```

Después, `npm run test:e2e`. Tarda alrededor de un minuto y medio. Si un test falla, deja en `test-results/` una traza que muestra cada paso; la terminal imprime el comando para abrirla.

**Servidor propio.** Los tests levantan el suyo en el puerto 5174, con `e2e/vite.config.ts` y `e2e/wrangler.jsonc`. Se pueden correr con `npm run dev` abierto.

- **No leen `.dev.vars`:** Wrangler lo busca en la carpeta de su archivo de configuración, y en `e2e/` no hay. Todos los valores están a la vista en `e2e/wrangler.jsonc` y son de prueba: la sesión simulada, el `EmailSender` falso y la clave pública de Turnstile que aprueba siempre. Así, un test nunca manda un mail real. **No crear un `.dev.vars` en `e2e/`.**
- **KV y R2 en memoria** (`persistState: false`): cada corrida empieza con el contenido de ejemplo y no toca el que tengas guardado en local. Las fotos de ejemplo no se cargan, así que en las trazas aparecen rotas.
- **Si se suma un binding o una variable al Worker,** va también en `e2e/wrangler.jsonc`.
- **No editar la configuración mientras corren:** Vite reinicia el servidor y se pierde lo guardado en memoria.

**Al escribir uno nuevo:**

- Los tests corren de a uno porque comparten el KV: en paralelo, dos guardados de la misma sección darían conflicto.
- Los textos que se guardan llevan un sufijo único (`unique`). Con un texto repetido no habría nada que guardar, y un reintento fallaría.
- Playwright busca los nombres por coincidencia parcial: "Descripción" también encuentra "Descripción del área". Si hay dudas, usar `exact: true`.
- Turnstile se carga desde Cloudflare: el test del formulario necesita internet.

## CI

`.github/workflows/ci.yml` corre en cada PR hacia `dev` o `main` y después de cada merge a esas ramas. Ejecuta `npm ci`, `format:check`, `lint`, `typecheck`, `test` y `build`, en ese orden, y se detiene en el primero que falla. `format:check` solo revisa el formato y no cambia nada; si falla, se corrige en local con `npm run format`.

- **Versión de Node:** la define `.nvmrc`. Al cambiarla, verificar que traiga npm 11.10 o posterior, porque una versión anterior ignora `min-release-age`.
- **Nombre del check:** las reglas de `dev` y `main` lo exigen como `Lint, tipos, tests y build`. Si se cambia el `name` del job, hay que actualizarlo también en las reglas; si no, los PR quedan esperando un check que nunca llega.

`.github/workflows/e2e.yml` corre los [tests E2E](#tests-e2e) en los PR hacia `main`. No es obligatorio para mergear, pero conviene mirar que esté en verde antes de publicar. También se puede correr a mano, desde la pestaña **Actions** de GitHub, una vez que el archivo esté en la rama principal. En la CI, un test que falla se reintenta hasta dos veces.

## Accesibilidad y rendimiento

Revisión del #33 (25/12/2026), en Chromium, sobre un build con la CSP de producción:

| Control | Resultado |
|---|---|
| Reglas WCAG 2.2 A y AA de axe-core 4.14, en las páginas del sitio, las pantallas del panel y sus estados (menús, errores, diálogos, recorte de foto) | Sin fallas |
| Contraste de los textos sobre la foto de portada, que axe no puede medir | 5,8:1 en el peor caso, una foto totalmente blanca. AA pide 4,5:1 |
| Teclado: orden, anillo de foco, Escape y foco que no se escapa de los menús ni los diálogos | Correcto |
| Áreas táctiles | 44 px o más |
| Ancho de 320 px | Sin desplazamiento horizontal |
| Errores de CSP en la consola, con Turnstile, el editor de textos y la subida de una foto | Ninguno |
| Imágenes | Las de las profesionales, con `loading="lazy"`. La de portada no lo lleva, a propósito: es lo primero que se ve |

- **El foco dentro de Turnstile** lo dibuja Cloudflare: su recuadro es de otro sitio y no se puede cambiar.
- **Corregido:** el título "Elegí cómo se ve la foto", que aparece al recortar, salteaba un nivel (`h3` sin un `h2` antes). Ahora es un `h2`, con el mismo aspecto.
- **Falta** medir con Lighthouse y probar con un lector de pantalla. Los resultados van en el #33.

**Para repetir la medición de Lighthouse:**

1. Con `npm run dev`, guardar las 9 secciones desde el panel: el build de producción no muestra el contenido de ejemplo.
2. `npm run build` y `npm run preview`.
3. Abrir la dirección que muestra la terminal en una ventana de incógnito de Chrome, para que las extensiones no alteren el resultado. Comprobar que se vean las fotos: sin ellas, el puntaje no sirve.
4. Cerrar los programas que no se usen y dejar esa ventana a la vista hasta que termine. Si queda tapada o minimizada, Lighthouse falla con `NO_FCP`.
5. Herramientas de desarrollo (F12), pestaña **Lighthouse**: modo **Navegación**, dispositivo **Móvil** y las categorías Rendimiento, Accesibilidad, Prácticas recomendadas y SEO.
6. Guardar el reporte en HTML.

Mientras `TURNSTILE_PRODUCTION_SITE_KEY` esté vacía, el formulario muestra un aviso en lugar del widget: conviene volver a medir con el sitio publicado.

## Decisiones

- **Tokens de diseño en `src/index.css`**, dentro de `@theme`. Es la forma nativa de Tailwind 4 y reemplaza a `tailwind.config`.
- **Tipografías:** vienen de `@fontsource` y se publican con el sitio, nunca desde Google Fonts. Source Sans 3 usa la versión variable: un archivo de 29 KB cubre todos los pesos, en lugar de cuatro que suman 62 KB. Es la única que se precarga, porque la portada no usa otra.
- **El título principal (H1) va en Source Sans 3**, sin serifas y con caracteres fáciles de distinguir. WCAG no exige ninguna tipografía. Coincide con las pantallas de la maqueta, que lo muestran así a 68 px, y no con su hoja de estilos.
- **El subtítulo de la portada mide 19 px también en escritorio**, por el mismo motivo: así está en las pantallas de la maqueta. Su hoja de estilos dice 22 px.
- **Las fotos de las profesionales van en 4:5**, como pide la especificación. La maqueta las muestra cuadradas. Una foto con otra proporción se recorta al centro.
- **En escritorio, la foto de cada profesional mide hasta 360 px de ancho.** En la maqueta ocupa todo el ancho de la tarjeta, pero en 4:5 no entraba en la pantalla. En el celular sí va a todo el ancho, como pide la especificación.
- **En escritorio, la portada ocupa el 80 % del alto de la pantalla**, con un máximo de 640 px, y crece solo si el texto no entra. La maqueta la fija en 780 px; la desarrolladora la bajó porque era demasiado alta. En el celular mide 560 px, o el alto de la pantalla si es menor.
- **El logo es `public/logo.webp`**, hecho a partir de `apple-touch-icon.png`, que sigue en PNG porque iOS lo necesita así. Es la versión para fondos oscuros: sin fondo y con los trazos azules pasados a blanco, porque no se verían sobre el encabezado ni el footer. Mide 137 × 121 px; para mostrarlo más grande hace falta el original del logo, idealmente en SVG.
- **Íconos para Android:** `icon-192.webp`, `icon-512.webp` e `icon-maskable-512.webp`, hechos a partir del logo original de 1254 px, que no está en el repositorio. El *maskable* tiene más margen porque Android lo recorta en círculo. Los declara `public/manifest.webmanifest`, con `display: browser`: el acceso directo abre el sitio en el navegador, no como una aplicación.
- **`theme-color` es `night-900`:** la barra del navegador en el celular toma el color de la portada.
- **Fondo azul detrás del rebote en el celular:** `html` es `night-900` y `body`, crema, con al menos el alto de la pantalla. Al tirar más allá del principio o del final, iPhone muestra el fondo de `html`: así asoma azul, como la portada y el footer, y no una franja crema. El rebote es el del sistema, no hay código que lo produzca. Si el panel (#22) necesita otro color, se cambia ahí.
- **Los enlaces del footer y de Contacto están más separados que en la maqueta**, porque cada uno ocupa 44 px de alto para poder tocarlo bien.
- **Nombre accesible de los botones de WhatsApp del menú:** "Comunicate con el área legal por WhatsApp", en lugar del ejemplo del #14 ("Escribir por WhatsApp al área legal"). WCAG 2.5.3 pide que contenga el texto visible, para que funcione el control por voz.
- **Sin página interna de componentes:** el #12 la pedía y la desarrolladora la descartó. La referencia visual es la maqueta.
- **Íconos propios en SVG y no una librería:** ya están dibujados en la maqueta y evitan una dependencia. El panel usa íconos únicamente donde cumplen una función: plegar la barra, error, las acciones de la tabla de servicios (editar, subir, bajar y eliminar), el "+" de Agregar, las flechas de los enlaces que llevan a otra pantalla y la barra del editor de Privacidad, donde son los que se conocen de cualquier procesador de texto.
- **`useFocusTrap` saltea lo oculto:** antes contaba como último elemento un enlace dentro de un bloque `hidden` (por ejemplo, un desplegable cerrado del menú móvil), y Tab se escapaba del menú. Se encontró con los tests del panel (#21) y se corrigió para el sitio y el panel.
- **Comparar con la maqueta:** usar los archivos 01 a 07. En escritorio, `spa/index.html` aplica `zoom: 0.85` y se ve más chico.
- **`@cloudflare/vite-plugin`** corre el Worker dentro del servidor de Vite: un solo proceso, un solo origen y recarga en caliente.
- **`@cloudflare/vitest-plugin`** es el nombre nuevo de `@cloudflare/vitest-pool-workers`, que quedó obsoleto.
- **`worker-configuration.d.ts` se versiona** aunque sea generado: sin él, `typecheck` falla en una copia recién clonada.
- **Secciones: lo compartido en `shared/` y el armado en `worker/`.** El #60 pedía todo en `shared/`. Se siguió la convención del proyecto, que en `shared/` pone solo lo que usan el sitio o el panel y también el Worker: la lista y los esquemas de cada sección. `toSections` y `toContent` las usa solo el Worker, así que quedaron en `worker/models/content-sections.ts`.
- **Ids de servicio con el prefijo del área**, en lugar de controlar al guardar que no se repitan entre áreas. Ese control obligaba a leer la otra sección, y la especificación pide que cada sección se valide sola. Con el prefijo, un id repetido entre áreas es imposible.
- **5 versiones por sección,** y no 20 como decía el #60. Lo decidió la desarrolladora: 20 era excesivo.
- **Pantalla Portada en el #27:** la pedía el #23, pero el #27 exige ver en el sitio la foto cambiada desde el panel. Lo decidió la desarrolladora.
- **Recorte propio, sin librería:** son unas pocas cuentas (`image-crop.ts`) y un canvas. Una librería de recorte sumaba una dependencia para algo chico.
- **Esqueleto de carga compartido:** `Skeleton` y `SkeletonBlock`, en `src/components/Skeleton.tsx`, para no repetir el "Cargando…" oculto y los bloques con pulso. Lo usan las secciones y el contacto de soporte.
- **Sin pantalla de versiones en el panel:** las clientas no la quieren, así que el #26 no se hace. Las versiones se siguen guardando. `GET /api/admin/versions`, que es anterior, queda en el Worker: sacarla es una decisión aparte.
- **Dependencias del panel:** `react-router`, para las pantallas y para frenar la salida con cambios sin guardar; `react-hook-form` y `@hookform/resolvers`, para los formularios de cada sección, validados con los mismos esquemas Zod del Worker; y Tiptap (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit` y `@tiptap/extension-list`), para el editor de Privacidad. Van solo en el bundle del panel. La revisión de seguridad está en `docs/seguridad.md`.
- **"Footer" y no "pie":** la sección es `contacto-footer` y el campo, `footer`, también en el panel ("Contacto y footer"). Lo decidió la desarrolladora.
- **Profesionales por área en todo el modelo:** `profesionales` es `{ juridica, contable }` en el documento, en la sección y en `ejemplo.json`, y no una lista con `area` e `id`. Antes, "una por área" eran dos `refine` y había que buscar la profesional de cada área (`profesionalDeArea`), con un error si faltaba. Con la forma nueva, la regla no se puede romper, cada campo del formulario tiene un nombre fijo (`contable.email`) y un 400 en `data.contable.email` marca ese campo sin adaptar nada. Lo decidió la desarrolladora.
- **Consultas por la API de Gmail y no por un servicio transaccional:** cambio respecto de la especificación, decidido con las clientas. Ver [Envío de las consultas](#envío-de-las-consultas).
- **Destinos en `CONTACT_EMAILS` y no en el mail de la ficha de cada profesional:** el mail de la ficha se muestra en el sitio y se edita desde el panel. Si el destino saliera de ahí, quien entrara al panel podría desviar las consultas, y un error de tipeo haría que se perdieran sin aviso. Además, permite probar con casillas propias sin tocar el contenido.
- **react-hook-form también en el sitio público:** ya era una dependencia del panel, valida con el mismo esquema Zod que el Worker y resuelve el foco en el primer error. Antes iba solo en el bundle del panel, que se carga aparte (`lazy`); ahora también en el del sitio.
- **Errores de los formularios a 15 px,** con `field-error`. Lo pidió la desarrolladora: al tamaño del texto normal competían con el campo. Se aplicó en el sitio y en el panel.
- **Cambios respecto de la maqueta en el formulario:** la verificación antispam (Turnstile) va antes del botón, porque la pide la especificación y la maqueta no la tiene; y el enlace a la política de privacidad se abre en otra pestaña, porque ahora es una página aparte y así no se pierde lo escrito.
- **`area` y `consentimiento` aceptan cualquier texto y cualquier booleano en la entrada,** y recién después exigen el área válida y el `true`: así el formulario puede empezar sin área elegida y con la casilla sin marcar, con tipos que coinciden con los de react-hook-form.
- **Sin texto de ayuda dentro del editor vacío:** necesitaba otra dependencia (`@tiptap/extension-placeholder`), y los dos textos legales son obligatorios: nunca están vacíos.
- **Aviso legal:** no está en la especificación ni en la maqueta. Se sumó en la revisión previa al lanzamiento, con la aprobación de la desarrolladora. Tiene la misma estructura que la política de privacidad y comparte con ella la página, el editor y el límite de 30.000 caracteres (`MAX_TEXTO_LEGAL`).
- **Sin plazo de respuesta en la confirmación del formulario:** la maqueta prometía responder en 48 horas hábiles, y estaba fijo en el código. Lo sacó la desarrolladora. El único plazo que puede verse es el del texto de Contacto, que se edita desde el panel.
- **Versiones que no son la última:**

| Paquete | Versión | Motivo |
|---|---|---|
| `typescript` | 6.0 | `typescript-eslint` todavía no admite la 7 |
| `vitest` | 4.1 | Pasar a la 5 es una actualización aparte, junto con `jest-dom` |
| `@testing-library/jest-dom` | 7.0 | La 8 exige Vitest 5 |
| `@cloudflare/vite-plugin` | 1.72 | La 2 no lee `wrangler.jsonc` ni se publica con `wrangler deploy` |
| `wrangler`, `@cloudflare/vitest-plugin` y `@cloudflare/workers-types` | 4.171, 1.10 y 5.20261201 | Coinciden con las que usa `@cloudflare/vite-plugin`, para no instalar `workerd` repetido. Se actualizan las cuatro juntas |
