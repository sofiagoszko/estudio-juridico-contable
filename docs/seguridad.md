# Seguridad

## Modelo de amenazas

**Qué se protege:** los datos de quien consulta, que pueden ser sensibles (Ley 25.326); el contenido del sitio, porque un teléfono o un mail cambiado desviaría consultas; y las credenciales de Gmail, de Turnstile y de Cloudflare.

| Amenaza | Qué la frena | Riesgo que se acepta |
|---|---|---|
| Alguien de afuera entra al panel | [Cloudflare Access](#acceso-al-panel), y el Worker verifica la firma de cada sesión | Quien controle el mail de una usuaria puede entrar: el código llega ahí |
| Otro sitio guarda cambios en nombre de una usuaria | [Control de origen y de tipo de contenido](#csrf) | |
| Un script malicioso en el sitio | [CSP](#content-security-policy), valores escapados y [textos sin HTML](#texto-con-formato) | |
| Un archivo malicioso subido como foto | [Tipo real, medidas y clave generada por el Worker](#subida-desde-el-panel) | |
| Bots que usan el formulario para mandar mails | [Turnstile, límite de intentos y destinos fijos](#formulario-de-contacto) | El límite es por IP y por ubicación, no un conteo exacto |
| Se filtran datos de una consulta | No se guardan en el sitio ni en los [logs](#errores-y-logs) | Quedan en el Gmail de cada profesional |
| Se pierde o se rompe el contenido | Versiones por sección y [respaldo diario](#respaldo) aparte | El respaldo está en la misma cuenta de Cloudflare |
| Una dependencia infectada | [Controles de npm](#dependencias) y pocas dependencias | Una infección que nadie detecte en 7 días |
| Una prueba manda mails reales o usa credenciales | [Los E2E no leen los secretos](#tests-e2e) | |

**Fuera de alcance:** la seguridad de las cuentas de Google y de Cloudflare. Tienen que tener verificación en dos pasos.

## Dependencias

En 2026 hubo varios ataques a npm que publicaron versiones infectadas de paquetes legítimos. El más cercano a este proyecto fue **ChainDrop** (4/8/2026): infectó `keyv`, `flat-cache`, `file-entry-cache` y `cacheable`, que ESLint usa por dentro. El lockfile fija las versiones limpias anteriores.

### Protecciones

| Medida | Qué frena |
|---|---|
| `min-release-age=7` | Instalar una versión infectada recién publicada |
| `ignore-scripts=true` | Que una dependencia ejecute código al instalarse |
| `save-exact=true`, lockfile y `npm ci` | Que una actualización entre sin que nadie la pida |
| `allow-git=none` | Dependencias que no pasan por el registro de npm |
| `npm audit --package-lock-only` | Descargar un paquete ya reportado como malicioso |

Los cuatro ajustes están en `.npmrc`. `min-release-age` necesita npm 11.10 o posterior: una versión anterior lo ignora.

**Qué no cubren:** un paquete infectado que nadie detecte en 7 días y que actúe al usarse (por ejemplo, al correr Vite) en lugar de al instalarse. Contra eso, la defensa es tener pocas dependencias.

### Antes de agregar o actualizar una

Seguir los pasos de [AGENTS.md](AGENTS.md), sección 5, "Dependencias". Valen también para personas.

### Excepciones

| Excepción | Motivo | Cuándo se quita |
|---|---|---|
| `overrides` de `eslint-plugin-jsx-a11y` en `package.json` | La última versión (6.10.2) declara soporte solo hasta ESLint 9, que quedó sin soporte el 6/8/2026. Se probaron todas sus reglas con ESLint 10 | Cuando el plugin [declare soporte para ESLint 10](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/issues/1075) |
| `hono` 5.0.3 se instaló el 18/12/2026, con 4 días de publicado | Corrige dos fallas que tienen las versiones anteriores: [middlewares que no se ejecutan](https://github.com/honojs/hono/security/advisories/GHSA-4g8q-x826-x59j) y [validaciones que se saltean](https://github.com/honojs/hono/security/advisories/GHSA-j3r2-rrfw-mq2r). No tiene dependencias ni scripts de instalación, y su firma de origen coincide con el repositorio oficial | Fue por única vez, con `--min-release-age-exclude=hono`. `.npmrc` no cambió |

### Zod

El 21/9/2026 alguien subió commits maliciosos al repositorio de Zod en GitHub. Se revirtieron el mismo día y, según su mantenedor, [ninguno se publicó en npm](https://github.com/colinhacks/zod/releases/tag/v4.6.6). Antes de sumar la 4.6.7 se verificó que su firma de origen fuera la del repositorio oficial y que solo se diferenciara de la 4.6.6 en el número de versión.

No bajar de la 4.6.6: las anteriores pueden [agotar la memoria](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) al validar listas enormes.

### jose

Verifica el JWT de Cloudflare Access. Antes de sumar la 6.3.1 (19/12/2026) se revisó que:

- no tenga dependencias ni scripts de instalación;
- su firma de origen sea la del repositorio oficial, `panva/jose`;
- tenga más de 7 días de publicada (salió el 8/12/2026);
- no figure en GitHub Advisories como malware, y que los avisos que hay sean de la 4.15.4 o anteriores.

### @fontsource

Son las tipografías del sitio: archivos de fuentes y CSS, sin dependencias ni scripts de instalación. Antes de sumar `@fontsource-variable/source-sans-3` 5.3.2 y `@fontsource/libre-caslon-text` 5.3.1 (19/12/2026) se revisó que:

- su firma de origen sea la del repositorio oficial, `fontsource/font-files`;
- tengan más de 7 días de publicadas (salieron el 6/12/2026);
- no figuren en GitHub Advisories;
- solo se diferencien de la versión anterior en `package.json`: el número de versión y un hash de publicación. Se comparó porque ese mismo día se informó otra ola de ataques a npm.

### Panel: react-router, react-hook-form y @hookform/resolvers

Las pide el panel (#21 y #22). `react-router` se carga solo en `/admin`. Desde el #30, `react-hook-form` y `@hookform/resolvers` también van en el sitio público, para el formulario de contacto: no se sumó ningún paquete ni cambió ninguna versión. Antes de sumarlas (21/12/2026) se revisó que:

- las versiones elegidas tengan más de 7 días de publicadas: `react-router` 8.5.4 (9/12), `react-hook-form` 7.93.0 (5/12) y `@hookform/resolvers` 7.0.17 (14/12);
- **`react-hook-form` no sea la 7.73.0**, que se publicó con código malicioso en abril de 2026 ([MAL-2026-2853](https://osv.dev/vulnerability/MAL-2026-2853)). La 7.93.0 no figura en ningún aviso;
- los avisos de `react-router` de 2026 sean del modo con servidor o estén corregidos en la 8.5.4. El panel usa el modo de datos en el navegador, sin servidor;
- `npm audit --package-lock-only` dé 0 vulnerabilidades, que ningún paquete nuevo tenga script de instalación ni venga de fuera de `registry.npmjs.org`, y que `npm audit signatures` verifique todas las firmas.

Suman tres dependencias indirectas: `@standard-schema/utils`, `@remix-run/route-pattern` y `cookie-es`. El lockfile también muestra `ajv` en otro lugar: `@hookform/resolvers` declara `ajv` 8 como opcional, y npm deja la 6 de ESLint dentro de su carpeta. Es la misma versión, solo cambia de lugar.

### Panel: Tiptap

`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit` y `@tiptap/extension-list`, en la versión 3.35.2, para el editor de Privacidad (#23). Se cargan solo en `/admin`. `@tiptap/extension-list` ya venía con `starter-kit`, y se declara aparte porque el panel la importa directamente. Antes de sumarlas (22/12/2026) se revisó que:

- la versión tenga más de 7 días de publicada: 3.35.2 (7/12). `min-release-age` dejó afuera la 3.35.3, del 18/12;
- sea **3.30.5 o posterior**, que corrige las dos fallas publicadas (ver [Texto con formato](#texto-con-formato));
- no haya avisos de paquetes de `@tiptap/*` ni de ProseMirror comprometidos. La ola de ataques a npm de diciembre de 2026 afectó a otros paquetes (`chalk`, `debug`, `axios`, TanStack), y ninguno llega con Tiptap;
- `npm audit --package-lock-only` dé 0 vulnerabilidades, que ninguno de los 51 paquetes nuevos tenga script de instalación ni venga de fuera de `registry.npmjs.org`, y que `npm audit signatures` verifique todas las firmas.

### Playwright

`@playwright/test` 1.66.1, para los tests E2E (#31). Es solo de desarrollo: no llega al sitio. Suma dos dependencias indirectas, `playwright` y `playwright-core`, de la misma versión. Antes de sumarlo (25/12/2026) se revisó que:

- tenga más de 7 días de publicado (salió el 17/12/2026);
- la firma de origen de los tres paquetes sea la del repositorio oficial, `microsoft/playwright`;
- no figure como malware en GitHub Advisories. El único aviso es de versiones anteriores a la 1.55.1. Sí hay paquetes maliciosos con nombres parecidos, como `playwright-test-plugin`: revisar bien el nombre al instalar;
- `npm audit --package-lock-only` dé 0 vulnerabilidades, que ninguno tenga script de instalación ni venga de fuera de `registry.npmjs.org`, y que `npm audit signatures` verifique todas las firmas.

El navegador no viene con el paquete: se baja con `npx playwright install chromium`, desde los servidores de Playwright.

### Scripts de instalación bloqueados

`esbuild`, `workerd` y `fsevents` traen un script de instalación. `ignore-scripts` no lo ejecuta y todo funciona igual. Si aparece otro paquete con script, hay que revisarlo antes de instalar.

## GitHub Actions

- **Actions fijadas por SHA**, con la versión en un comentario. Un tag se puede mover a otro código; un SHA, no. Al actualizar una, verificar que el SHA sea el del tag oficial y que tenga al menos 7 días de publicada.
- **Permisos de solo lectura:** el workflow lee el código y nada más.
- **El token de GitHub no queda en disco** (`persist-credentials: false`), para que el código de las dependencias no pueda leerlo de ahí.
- **Sin secretos:** los tests y el build no los necesitan.

## Tests E2E

El servidor de los E2E simula la sesión de Access y no manda mails. Para que eso no se mezcle con nada real:

- **No lee `.dev.vars`:** usa `e2e/wrangler.jsonc`, que tiene solo valores de prueba a la vista. Los `GMAIL_*` están vacíos, así que no podría enviar un mail aunque fallara el `EmailSender` falso.
- **No se publica:** `npm run deploy` usa el `wrangler.jsonc` de la raíz.
- **Datos en memoria:** no toca el contenido local ni el de producción.

Los detalles: [tecnica.md](tecnica.md#tests-e2e).

## Worker

- **Secretos:** `wrangler.jsonc` lista solo los nombres. Los valores van en `.dev.vars` en local y en `wrangler secret put` en producción. Si falta alguno, Wrangler rechaza el despliegue.
- **`DEV_AUTH_BYPASS` y `DEV_FAKE_EMAIL` no se declaran en producción** y nunca se cargan ahí. Además, solo tienen efecto con `ENVIRONMENT=local`.
- **Variables vacías en producción:** `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` y `ALLOWED_ORIGIN` no tienen valor hasta el #34 y el #35. Mientras estén vacías, la API del panel rechaza todo: 401 sin las dos primeras y 403 sin la última.
- **Sin URL de `workers.dev` ni de vista previa en producción:** Cloudflare Access protege solo el dominio del estudio, y esas direcciones quedarían afuera. Hasta tener dominio, el sitio de producción no es accesible.

## Acceso al panel

El login es solo Cloudflare Access: pide el mail, envía un código y agrega un JWT firmado a cada petición, en la cabecera `Cf-Access-Jwt-Assertion`. No hay usuarios, contraseñas ni tokens propios.

### Por qué el Worker verifica el JWT igual

Access se configura en Cloudflare, fuera del código. Si esa regla se borra, no cubre una ruta o aparece otra dirección que llega al Worker, las peticiones pasarían sin control. Verificando la firma, la API del panel sigue cerrada.

`worker/middlewares/access-auth.ts` protege todo `/api/admin/*` y controla:

| Control | Qué evita |
|---|---|
| Firma, con las claves públicas del equipo en Cloudflare | Un token inventado o modificado |
| Algoritmo `RS256` fijo, el que usa Access | Que el token elija uno más débil |
| `iss` | Un token de otro equipo de Access |
| `aud` | Un token de otra aplicación del mismo equipo |
| `exp`, obligatorio, y `nbf` | Un token vencido, sin vencimiento o que todavía no vale |
| `email`, obligatorio | Un guardado sin autora, por ejemplo con un token de servicio |

- **`exp` se exige aparte** porque `jose` solo lo controla si el token lo trae.
- **Toda falla del token da el mismo 401**, sin decir cuál fue.
- **Si Cloudflare no entrega las claves, responde 502** y no 401, porque la sesión puede estar bien. Tampoco deja pasar.
- **Las claves se guardan en memoria** hasta 10 minutos. Si aparece una clave nueva, `jose` las vuelve a pedir.
- **El mail se guarda con cada versión** y lo ven solo las usuarias del panel. No va a los logs ni a la API pública.

### Usuario simulado en local

Access no existe en local. Con `DEV_AUTH_BYPASS=true` **y** `ENVIRONMENT=local`, el Worker simula la sesión de `desarrollo@example.com`. Hacen falta las dos: en producción `ENVIRONMENT` es `production`, así que la variable no tiene efecto aunque alguien la cargue. Hay un test que lo demuestra.

## CSRF

**El ataque:** Access guarda la sesión en una cookie, y el navegador la manda sola. Si una profesional con la sesión abierta visita un sitio malicioso, ese sitio podría enviar un guardado en su nombre.

`worker/middlewares/csrf.ts` lo frena en todo método que no sea GET, HEAD u OPTIONS:

| Control | Dónde | Qué frena |
|---|---|---|
| `Origin` idéntico a `ALLOWED_ORIGIN`; si no, 403 | `/api/*` | Peticiones desde otro sitio, incluso un subdominio. El navegador escribe esa cabecera y la página no la puede falsificar |
| `Content-Type: application/json`; si no, 415 | `/api/admin/*` | Formularios HTML de otro sitio, que no pueden enviar JSON. Con `fetch`, el navegador pide permiso antes y la API nunca lo da |

Se suma la cookie de Access: con `SameSite`, el navegador ni siquiera la manda desde otro sitio. Se configura en el #34.

- **Por qué no hace falta un token CSRF:** serviría para comprobar que la petición sale del panel, y eso ya lo dice `Origin`. Habría que generarlo, guardarlo y renovarlo sin ganar protección.
- **Qué no cubre:** un script malicioso dentro del propio sitio, que tendría el origen correcto. Contra eso está la [Content-Security-Policy](#content-security-policy).
- **Los GET no pueden modificar datos**, porque no pasan por este control.
- **No se usa el `csrf` de Hono:** solo mira los tipos de contenido de los formularios y deja pasar el resto sin controlar el origen.

## API de contenido

Decisiones ante ambigüedades de los issues y de las reglas:

- **Detalle por campo en el 400:** el #11 lo pide y el formato único de error no lo prevé. Se agrega `fields`, opcional, sin cambiar `code` ni `message`. Lleva la ruta del campo y un mensaje propio, nunca el valor enviado.
- **Borrado de versiones viejas:** AGENTS.md dice que guardar nunca borra, y el #8 y el #60 piden conservar un número fijo de versiones. Se sigue el issue, que es más específico. Desde el #60 son 5 por sección, por decisión de la desarrolladora. Se borra después de publicar y solo lo que pasa de 5 en esa sección.
- **Contenido idéntico al publicado:** no crea otra versión, aunque el `hash` sea viejo. Así se puede reintentar sin un conflicto falso. Una sección que nunca se guardó sí se escribe, aunque sea igual al ejemplo.
- **Cuerpo de hasta 256 KB:** el contenido de ejemplo pesa unos 6 KB. Se controla después de la sesión y antes de leer el JSON.
- **Valores fijos en `worker/config.ts`** y no en variables de entorno: no son secretos ni cambian entre local y producción.
- **Sección inexistente en el PUT:** 404, antes de leer el cuerpo. En `GET /api/admin/versions?seccion=` es un 400, porque ahí la sección es un filtro y no la dirección del recurso.
- **Ninguna regla de validación cruza secciones,** como pide la especificación. La única que lo hacía era el id de servicio repetido entre áreas; se resolvió con el prefijo del área en el id, que lo hace imposible.
- **Contenido de ejemplo solo en local:** en producción, si falta guardar una sección, `GET /api/content` responde 500 (`content_incomplete`) en lugar de mostrar profesionales, teléfonos y textos legales ficticios. La consulta de alguien podría terminar en un número que no es del estudio. Cualquier valor de `ENVIRONMENT` que no sea `local` se trata como producción. El mensaje es el genérico, y qué pasó queda solo en el log. La excepción es el SEO del HTML, que no tiene datos de contacto.
- **Sin migración del documento único (`content:current`):** se sacó antes de publicar. Producción nunca tuvo ese formato, y con una lectura demorada de KV podía escribir el contenido viejo sobre un guardado reciente.

### `ADMIN_NAMES`

Asocia el mail de cada usuaria con su nombre, para el saludo del panel y para mostrar quién guardó cada versión.

- **Es secreto** y no una variable, para que los Gmail personales no queden en el repositorio.
- **Mal formado** (JSON roto, una lista o un nombre vacío): todos los nombres son `null` y el panel muestra el mail. No da 500. Se registra una línea con el id de la petición, la ruta y `invalid_admin_names`, nunca el contenido del secreto.
- **Los mails se comparan sin distinguir mayúsculas**, porque Access puede informar el mismo mail escrito distinto.

### `SUPPORT_CONTACT`

El WhatsApp y el mail de la desarrolladora, para la Ayuda del panel. Los entrega `GET /api/admin/soporte`, que exige la sesión de Access como el resto de `/api/admin/*`: nadie de afuera los ve.

- **Mal formado** (JSON roto, un WhatsApp que no empieza con 549 o un mail inválido): responde `{ "soporte": null }` y la Ayuda dice que no hay contacto cargado, en lugar de mostrar un botón roto. Se registra `invalid_support_contact`, sin el contenido.

## Cabeceras de seguridad

Son instrucciones para el navegador. `worker/middlewares/security-headers.ts` las agrega a todas las respuestas: API, HTML, archivos y errores.

### Content-Security-Policy

Dice de dónde puede cargar cosas la página. Si alguien logra inyectar un script, el navegador no lo ejecuta. Parte de todo prohibido y habilita lo mínimo:

| Directiva | Permite | Motivo |
|---|---|---|
| `default-src` | Nada | Lo que no está en esta tabla queda bloqueado |
| `script-src` | El sitio, `challenges.cloudflare.com` y `static.cloudflareinsights.com` | React, [Turnstile](https://developers.cloudflare.com/turnstile/reference/content-security-policy/) y [Web Analytics](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/content-security-policies/) |
| `style-src`, `img-src`, `font-src` | El sitio | Estilos, imágenes y tipografías propias, sin Google Fonts |
| `connect-src` | El sitio y `cloudflareinsights.com` | La API y el envío de datos de Web Analytics |
| `frame-src` | `challenges.cloudflare.com` | El recuadro de Turnstile |
| `manifest-src` | El sitio | Los íconos y el nombre para el acceso directo en Android |
| `form-action` | El sitio | Que un formulario no envíe datos a otro lado |
| `base-uri` | Nada | Que nadie cambie a dónde apuntan los enlaces relativos |
| `frame-ancestors` | Nadie | Que otro sitio no pueda mostrar este adentro y engañar a quien hace clic |

- **Excepción en local:** se suma `'unsafe-inline'` a scripts y estilos, porque Vite y React los insertan en línea al desarrollar. Solo pasa si `ENVIRONMENT` es exactamente `local`; cualquier otro valor, incluso vacío, usa la estricta. Antes de cerrar un cambio visual, conviene mirarlo con `npm run preview`, que usa la de producción.
- **Zod sin `eval`:** al crear un esquema, Zod prueba si puede generar código con `Function`. La CSP lo bloquea y todo funciona igual, pero cada visita deja un aviso en la consola. `src/lib/zod-config.ts` apaga esa prueba (`jitless`) y tiene que ser el primer import de `src/main.tsx`, porque Zod la hace al crear cada esquema.
- **Para sumar un origen:** agregarlo en la directiva exacta, con el dominio completo, y anotarlo en esta tabla. Nunca usar `*` ni `'unsafe-inline'` en producción.

### Las demás

| Cabecera | Qué hace |
|---|---|
| `Strict-Transport-Security` | Obliga a usar HTTPS durante un año |
| `X-Content-Type-Options: nosniff` | Impide que el navegador trate un archivo como si fuera de otro tipo |
| `Referrer-Policy` | Al salir hacia otro sitio, informa solo el dominio y no la página |
| `Permissions-Policy` | Cierra cámara, micrófono, ubicación, pagos, USB y otros que el sitio no usa |
| `X-Frame-Options: DENY` | Lo mismo que `frame-ancestors`, para navegadores viejos |

El middleware de Hono agrega además otras de aislamiento, como `Cross-Origin-Opener-Policy` y `Cross-Origin-Resource-Policy`. Se dejan sus valores por defecto.

**HSTS sin `includeSubDomains` ni `preload`:** afectarían a todos los subdominios y son difíciles de revertir. Se decide en el #35, cuando exista el dominio.

## Texto con formato

La política de privacidad y el aviso legal se editan con formato, y un editor de ese tipo es una vía clásica para inyectar scripts (XSS). Acá nunca hay HTML de por medio:

- **Se guarda JSON**, con una lista cerrada de elementos. Lo que no está en la lista no valida, ni en el panel ni en el Worker.
- **Se muestra con elementos de React**, sin `dangerouslySetInnerHTML`. Un `<script>` escrito en el texto se ve como texto. Hay un test que lo demuestra.
- **Los enlaces** solo pueden ser `https:` o `mailto:`. Uno con `javascript:` se rechaza al validar.

En el editor del panel (Tiptap 3.35.2):

- **`injectCSS: false`:** por defecto inserta estilos en la página y la [Content-Security-Policy](#content-security-policy) los bloquea. Sus estilos van en el CSS del sitio.
- **Versión 3.30.5 o posterior:** las anteriores tienen dos fallas publicadas, [GHSA-j95f-988m-3j2f](https://github.com/advisories/GHSA-j95f-988m-3j2f) y [GHSA-cp6q-959q-f8rh](https://github.com/advisories/GHSA-cp6q-959q-f8rh).
- **Enlaces filtrados también en el editor:** `isAllowedUri` usa la misma regla del esquema (`ENLACE_PERMITIDO`), y el diálogo para agregar un enlace rechaza `javascript:` y cualquier otra cosa que no sea `https:` o `mailto:`. El Worker vuelve a validar al guardar.
- **Lo que llega pegado** de otro lado pasa por el mismo esquema: si trae algo que no se admite, el editor lo dice y el formulario no cambia.
- **El globo que abre un enlace** lo hace en otra pestaña con `rel="noopener noreferrer"`: la página abierta no puede tocar el panel ni sabe de dónde vino.

Qué admite el formato y por qué se eligió Tiptap: [tecnica.md](tecnica.md#texto-con-formato).

## Errores y logs

- **Al cliente** le llegan solo un código y un mensaje escrito para mostrarse. Un error no previsto da siempre el mismo 500 genérico.
- **El log** lleva solo id de petición, método, ruta, estado, duración y código de error. Nunca sumar cuerpo, cabeceras, mails ni la query, que puede traer datos personales (Ley 25.326).
- **Ningún dato personal en la ruta:** como la ruta sí se registra, no puede haber direcciones del estilo `/api/consultas/<mail>`.
- **El detalle de un error no previsto** se ve en la consola solo si `ENVIRONMENT` es `local`, porque su mensaje podría traer datos personales. En producción queda solo `internal_error`.
- **Id de petición:** lo genera siempre el Worker. Se ignora el que mande el cliente, para que nadie pueda escribir en los logs. Por eso no se usa el middleware de Hono, que lo acepta.
- **Logs de Cloudflare en producción:** se guardan solo las líneas que escribe el Worker. Los que Cloudflare genera por cada petición quedan apagados (`invocation_logs: false`), porque guardan la dirección completa y datos del visitante. Como segunda barrera, `redact_query_string` quita la query. No activar `traces` sin revisar antes qué guarda.
- **Fallas de Turnstile:** se registra si falló la configuración o si no respondió, nunca el token ni la IP. Un token inválido no se registra como falla: es una respuesta normal.

## Imágenes

`GET /media/<clave>` lee de R2 una clave que escribe el visitante en la dirección, así que se controla antes de usarla:

| Control | Qué evita |
|---|---|
| La clave cumple `CLAVE_IMAGEN`, la regla del esquema: minúsculas, números, `-` y `/` entre partes, sin `..`, sin `/` inicial ni `%` | Leer otros objetos del bucket o salir de él |
| Extensión `webp`, `jpg` o `png` | Servir cualquier otra cosa que hubiera en R2 |
| El `Content-Type` sale de la extensión, no del que se guardó en R2 | Que un archivo guardado como `text/html` se ejecute como página en el dominio del sitio |

- **Clave inválida:** 400, sin consultar R2. **Inexistente:** 404.
- **Dirección con `%2e%2e`:** el navegador y Cloudflare la convierten en `..` y resuelven la ruta antes de que llegue al Worker, así que nunca entra en `/media`.
- `nosniff`, que ya va en todas las respuestas, impide que el navegador adivine otro tipo.

### Subida desde el panel

`POST /api/admin/media` escribe en R2 un archivo que manda el navegador, así que no se confía en nada de lo que dice:

| Control | Qué evita |
|---|---|
| Sesión de Access y `Origin` igual a `ALLOWED_ORIGIN` | Que alguien sin sesión, o otro sitio con la sesión de una usuaria, suba archivos |
| `Content-Type: image/…` | Un formulario de otro sitio puede enviar `multipart/form-data` o `text/plain` sin pedir permiso al navegador. Con otro tipo, el navegador pregunta antes (CORS) y el Worker no lo permite. Es una barrera más, igual que JSON en el `PUT`; no decide qué es el archivo |
| Hasta 2 MB, cortado mientras llega (`bodyLimit`) | Llenar R2 o la memoria del Worker con un archivo enorme |
| Tipo real por los primeros bytes, solo WebP o JPEG | Un PDF, un HTML o un SVG renombrados a `.jpg`. SVG queda afuera porque puede tener scripts |
| Medidas exactas del uso, leídas del encabezado | Archivos que no salieron del recorte del panel |
| Clave generada por el Worker (`<uso>/<uuid>.<ext>`) | Pisar otra imagen, elegir dónde escribir en el bucket o usar una clave con `..` |

- **La imagen no se publica al subirla:** queda publicada recién con el `PUT` de la sección, que vuelve a validar la clave con `CLAVE_IMAGEN`.
- **Los logs no llevan la imagen** ni la query: solo lo de siempre (ver [Errores y logs](#errores-y-logs)).
- **Sin `blob:` en la CSP:** la vista previa del recorte se dibuja en un `<canvas>`, así que `img-src` sigue siendo `'self'`.
- **Sin cambios en `frame-src`:** la vista previa de la portada usa un `<iframe>` sin `src`, del mismo origen, que no pide nada a la red. Hereda la CSP del panel, es `inert` y no recibe foco ni clics.
- **Imágenes sin usar:** no se borran (ver `tecnica.md`, "Imágenes sin usar"). Una usuaria del panel podría subir muchas sin guardar; se acepta porque solo entran las profesionales, con Access, y cada archivo tiene un tope de 2 MB.

## SEO e indexación

**Escape:** los valores del contenido que van al HTML (título, descripción e imagen) pasan por un `escapeHtml` propio antes de insertarse, y el `<title>` se reemplaza como texto, no como HTML. Un título con `<script>` llega como texto. Hay tests que lo demuestran.

**Datos estructurados (JSON-LD):** van dentro de una etiqueta `<script>`, donde las entidades de HTML no se interpretan. Por eso no se usa `escapeHtml`: se arma con `JSON.stringify` y cada `<` se escribe `\u003c`, así ningún texto puede cerrar la etiqueta. La CSP no cambia, porque el navegador no ejecuta ese bloque.

Decisiones ante ambigüedades del #19:

- **`noindex` en todo HTML que no sea `/`, `/privacidad` ni `/aviso-legal`:** el issue lo pide para `/admin`. Se extiende a la página 404.
- **`/api/content` permitido en `robots.txt`:** los buscadores lo necesitan para dibujar la página. Solo tiene lo que el sitio ya muestra. Toda la API lleva `X-Robots-Tag: noindex`, para que el JSON no aparezca en los resultados.
- **Fuera de producción no se indexa nada,** y "producción" es `ENVIRONMENT` exactamente igual a `production`. Un entorno mal configurado queda bloqueado, nunca expuesto.
- **El canonical usa `ALLOWED_ORIGIN`** y no la dirección por la que se entró: si el sitio respondiera en otro dominio, los buscadores siguen apuntando al real.
- **Si KV falla**, la página se sirve con el SEO del ejemplo, nunca con un 500.
- **Solo se lee la sección `seo`:** el #62 pedía leer también `portada`, pero las etiquetas no usan ningún dato de ahí. Es una lectura de KV menos por página. Si más adelante hace falta, por ejemplo para precargar la foto de la portada, se suma.

## Formulario de contacto

`POST /api/contact` es la única ruta de la API que escribe sin sesión: cualquiera puede llamarla. Por eso:

| Control | Qué frena |
|---|---|
| `Origin` igual a `ALLOWED_ORIGIN` y cuerpo en JSON | Envíos desde otro sitio o desde un formulario HTML ajeno (ver [CSRF](#csrf)) |
| Cuerpo de hasta 16 KB | Llenar la memoria del Worker. Una consulta con todos los campos al máximo y con acentos entra con margen |
| 5 intentos por minuto por IP, antes de validar | Que alguien use el formulario para mandar mails en masa, o para gastar el tope diario de Gmail |
| Turnstile, verificado en el Worker con la IP de quien envía | Bots. El token sirve una sola vez, así que tampoco se puede reenviar una petición capturada |
| El esquema, en el middleware y otra vez en el service | Lo que el formulario no permite pero una petición armada a mano sí: tipos cambiados, textos larguísimos, un área inexistente. Los campos de más se descartan |
| HTML del mail escapado | Que el texto de la consulta se convierta en enlaces o formato engañoso en el Gmail de la profesional |
| Ningún salto de línea en los encabezados | Inyección de encabezados: un nombre con un salto de línea podría sumar destinatarios (`Bcc:`) o cambiar el asunto. Lo rechaza el esquema y, de nuevo, el armado del MIME |
| Destinos fijos, en el secreto `CONTACT_EMAILS` | El visitante elige el área, nunca la dirección. El formulario no puede mandar mails a terceros |

- **Nada se guarda:** la consulta pasa del formulario al mail y no queda en KV, en R2 ni en los logs. Los logs llevan solo el id, la ruta, el estado y el código de error. La IP se usa para el límite y para Turnstile, y no se registra.
- **La constancia de aceptación va en el mail** y no en una base aparte, que sería otro lugar con datos personales para proteger. Prueba que alguien aceptó con ese nombre y ese email, no quién es: el email no se verifica. Si se borra el mail, se pierde. El sitio conserva las últimas 5 versiones de cada texto, así que las anteriores las tiene que archivar el estudio. Falta que la abogada confirme si alcanza y cuánto tiempo hay que guardar los mails.
- **La credencial de Google solo puede enviar:** el token tiene únicamente el permiso `gmail.send`. Si se filtra, no permite leer ni borrar mails. Y es de un Gmail dedicado al formulario, no de una profesional.
- **Por qué no una contraseña de aplicación:** da acceso completo a la casilla (leer, borrar, configurar reenvíos) y no vence. El acceso por OAuth se revoca desde la cuenta de Google, en "Apps de terceros", sin cambiar la contraseña.
- **Los mails de las profesionales y las credenciales** van solo en secretos: nunca en el código, en `wrangler.jsonc` ni en el chat con una IA.
- **Qué no cubre el límite:** Cloudflare cuenta por ubicación, así que alguien con muchas IP o en muchas ciudades puede superarlo. Contra eso está Turnstile. Si el binding de rate limiting no estuviera disponible en el plan Free, Turnstile sigue frenando a los bots; KV no sirve como contador (tarda unos 60 s en verse y admite 1.000 escrituras por día) y Durable Objects no está en la especificación.
- **Si el envío falla,** la persona ve un 502 con el WhatsApp del área, y lo que escribió queda en el formulario. No hay reintentos automáticos: un reintento podría mandar el mail dos veces.

## Respaldo

- **Bucket aparte y privado:** `/media` lee solo de `MEDIA`, así que ningún respaldo se puede pedir desde el sitio. No hay ruta que lo lea ni que lo dispare. Hay un test. No habilitarle acceso público al bucket.
- **Qué datos personales tiene:** el mail de quien guardó cada sección, igual que en KV. Las consultas del formulario no están: no se guardan en ningún lado.
- **El log no lleva el detalle del error.** Lo que lanza una tarea programada queda registrado en Cloudflare, así que se lanza solo el código (`backup_content_failed`). El detalle se ve únicamente en local.

## Pendientes antes de producción

La guía completa, en orden: [implementacion.md](implementacion.md#publicar-el-sitio).

- **Contenido:** guardar las 9 secciones desde el panel, con datos y fotos reales. Hasta entonces, el sitio no se muestra.
- **Textos legales:** la política de privacidad y el aviso legal son provisorios, y lo dicen en la página. La abogada del estudio tiene que escribir los definitivos y guardarlos desde el panel antes de publicar el sitio.
- **Respaldo:** crear el bucket y comprobar el primer archivo (ver [implementacion.md](implementacion.md#respaldo-y-restauración)).
- **Envío de las consultas:** crear el Gmail dedicado del estudio, generar su token y cargar en producción `GMAIL_*` y `CONTACT_EMAILS` con los Gmail de las profesionales (ver [implementacion.md](implementacion.md)). Hoy el remitente y los destinos son casillas de prueba de la desarrolladora.
- **Turnstile:** crear el widget real, con el hostname del sitio. Su clave de sitio va en `TURNSTILE_PRODUCTION_SITE_KEY`, en `src/config.ts`, y la secreta, en `TURNSTILE_SECRET_KEY`. La de prueba, que aprueba siempre, no entra en el build. Sin la real, el formulario no se puede enviar.
- **Rate limiting:** confirmar en el panel de Cloudflare que el binding `CONTACT_RATE_LIMITER` se crea en el plan Free. La documentación no lo aclara.
- **Mail de la pantalla de error:** `FALLBACK_CONTACT_EMAIL`, en `src/config.ts`, es `contacto@example.com`. Cambiarlo por el mail real del estudio. Se muestra cuando la API no responde, y no puede salir de la API.
- **Contacto de soporte:** `SUPPORT_CONTACT`, en `wrangler.jsonc`, tiene un WhatsApp y un mail de ejemplo. La pantalla de Ayuda ya los muestra (#21): cargar los reales de la desarrolladora en los dos entornos.
- **`ADMIN_NAMES` en producción:** cargarlo con `wrangler secret put ADMIN_NAMES`, con el Gmail y el nombre de cada profesional. Sin él, Wrangler rechaza el despliegue.

## WhatsApp y spam

El enlace no envía mensajes: abre el chat con el texto escrito y la persona tiene que tocar "Enviar".

**Riesgo aceptado:** el número de WhatsApp no se muestra como texto en ninguna página, pero es público. Está en el enlace y en la API pública de contenido, que lo necesita para armarlo. Un bot puede leerlo y el código no lo puede evitar mientras haya enlaces de WhatsApp.

**El teléfono de cada profesional no se publica:** se ve solo en el panel, y `GET /api/content` no lo entrega. Los datos que salen de la ficha se eligen uno por uno, así que un campo nuevo tampoco se publica por descuido. Hay un test.

Lo que sí ayuda se configura en el teléfono de cada profesional:

- Usar una línea del estudio con WhatsApp Business, no la personal.
- Activar el bloqueo de mensajes de cuentas desconocidas en la configuración de privacidad de WhatsApp.
- Bloquear y reportar cada mensaje de spam.

**Descartado por ahora:** una redirección del Worker con límite de intentos. Frena a los bots más simples, pero el número se ve igual al abrir el chat. Si el spam aparece, se evalúa en un issue propio.

En las pruebas, no enviar mensajes a los números de ejemplo: podrían ser de alguien.
