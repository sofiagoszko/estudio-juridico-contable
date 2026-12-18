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

## WhatsApp y spam

El enlace no envía mensajes: abre el chat con el texto escrito y la persona tiene que tocar "Enviar".

**Riesgo aceptado:** el número es público. Está en el enlace, en la API pública de contenido y, como teléfono, en el pie del sitio. Un bot puede leerlo y el código no lo puede evitar.

Lo que sí ayuda se configura en el teléfono de cada profesional:

- Usar una línea del estudio con WhatsApp Business, no la personal.
- Activar el bloqueo de mensajes de cuentas desconocidas en la configuración de privacidad de WhatsApp.
- Bloquear y reportar cada mensaje de spam.

**Descartado por ahora:** una redirección del Worker con límite de intentos. Frena a los bots más simples, pero el número se ve igual al abrir el chat. Si el spam aparece, se evalúa en un issue propio.

En las pruebas, no enviar mensajes a los números de ejemplo: podrían ser de alguien.
