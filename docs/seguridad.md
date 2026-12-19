# Seguridad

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

### Scripts de instalación bloqueados

`esbuild`, `workerd` y `fsevents` traen un script de instalación. `ignore-scripts` no lo ejecuta y todo funciona igual. Si aparece otro paquete con script, hay que revisarlo antes de instalar.

## GitHub Actions

- **Actions fijadas por SHA**, con la versión en un comentario. Un tag se puede mover a otro código; un SHA, no. Al actualizar una, verificar que el SHA sea el del tag oficial y que tenga al menos 7 días de publicada.
- **Permisos de solo lectura:** el workflow lee el código y nada más.
- **El token de GitHub no queda en disco** (`persist-credentials: false`), para que el código de las dependencias no pueda leerlo de ahí.
- **Sin secretos:** los tests y el build no los necesitan.

## Worker

- **Secretos:** `wrangler.jsonc` lista solo los nombres. Los valores van en `.dev.vars` en local y en `wrangler secret put` en producción. Si falta alguno, Wrangler rechaza el despliegue.
- **`DEV_AUTH_BYPASS` no se declara en producción** y nunca se carga ahí.
- **Variables vacías en producción:** `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` y `ALLOWED_ORIGIN` no tienen valor hasta el #34 y el #35. El código que las use (#9 y #10) tiene que rechazar la petición si están vacías, nunca dejarla pasar.
- **Sin URL de `workers.dev` ni de vista previa en producción:** Cloudflare Access protege solo el dominio del estudio, y esas direcciones quedarían afuera. Hasta tener dominio, el sitio de producción no es accesible.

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
| `form-action` | El sitio | Que un formulario no envíe datos a otro lado |
| `base-uri` | Nada | Que nadie cambie a dónde apuntan los enlaces relativos |
| `frame-ancestors` | Nadie | Que otro sitio no pueda mostrar este adentro y engañar a quien hace clic |

- **Excepción en local:** se suma `'unsafe-inline'` a scripts y estilos, porque Vite y React los insertan en línea al desarrollar. Solo pasa si `ENVIRONMENT` es exactamente `local`; cualquier otro valor, incluso vacío, usa la estricta. Antes de cerrar un cambio visual, conviene mirarlo con `npm run preview`, que usa la de producción.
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

## Errores y logs

- **Al cliente** le llegan solo un código y un mensaje escrito para mostrarse. Un error no previsto da siempre el mismo 500 genérico.
- **El log** lleva solo id de petición, método, ruta, estado, duración y código de error. Nunca sumar cuerpo, cabeceras, mails ni la query, que puede traer datos personales (Ley 25.326).
- **Ningún dato personal en la ruta:** como la ruta sí se registra, no puede haber direcciones del estilo `/api/consultas/<mail>`.
- **El detalle de un error no previsto** se ve en la consola solo si `ENVIRONMENT` es `local`, porque su mensaje podría traer datos personales. En producción queda solo `internal_error`.
- **Id de petición:** lo genera siempre el Worker. Se ignora el que mande el cliente, para que nadie pueda escribir en los logs. Por eso no se usa el middleware de Hono, que lo acepta.
- **Al activar los logs de Cloudflare (#34):** revisar los que genera solo por cada petición, porque pueden guardar la dirección completa, con la query.

## WhatsApp y spam

El enlace no envía mensajes: abre el chat con el texto escrito y la persona tiene que tocar "Enviar".

**Riesgo aceptado:** el número es público. Está en el enlace, en la API pública de contenido y, como teléfono, en el pie del sitio. Un bot puede leerlo y el código no lo puede evitar.

Lo que sí ayuda se configura en el teléfono de cada profesional:

- Usar una línea del estudio con WhatsApp Business, no la personal.
- Activar el bloqueo de mensajes de cuentas desconocidas en la configuración de privacidad de WhatsApp.
- Bloquear y reportar cada mensaje de spam.

**Descartado por ahora:** una redirección del Worker con límite de intentos. Frena a los bots más simples, pero el número se ve igual al abrir el chat. Si el spam aparece, se evalúa en un issue propio.

En las pruebas, no enviar mensajes a los números de ejemplo: podrían ser de alguien.
