# Puesta en marcha

- [Publicar el sitio](#publicar-el-sitio): todos los pasos, en orden.
- [Formulario de contacto](#formulario-de-contacto): Turnstile, Google y las pruebas en local.
- [Cambiar un secreto](#cambiar-un-secreto): si se filtra o si alguien deja de tener acceso.
- [Respaldo y restauración](#respaldo-y-restauración): volver una sección a una versión anterior, o todo el contenido a un día anterior.

**Las claves, los tokens y los mails de las profesionales no van en el código, en `wrangler.jsonc`, en un issue ni en un chat.** Van solo en `.dev.vars` (local) o con `wrangler secret put` (producción).

## Publicar el sitio

Corresponde al #34 y al #35. El orden importa: Access necesita el dominio, y Wrangler rechaza el despliegue si falta un secreto.

### A. Antes de empezar

- [ ] Tener el proyecto andando en la computadora ([README](../README.md#correrlo-en-local)) y los tests en verde: `npm test` y `npm run test:e2e`.
- [ ] Tener una cuenta de Cloudflare y una de Google. El plan gratuito alcanza en las dos.
- [ ] En el panel de Cloudflare, activar **R2** y **Zero Trust**. Cloudflare puede pedir una tarjeta aunque el uso entre en el plan gratuito.
- [ ] Conectar Wrangler con esa cuenta: `npx wrangler login`. Con `npx wrangler whoami` se comprueba que sea la correcta.
- [ ] En `src/config.ts`, cambiar `FALLBACK_CONTACT_EMAIL` por el mail real del estudio. Se muestra si el sitio no puede cargar.
- [ ] Tener los textos definitivos de la política de privacidad y del aviso legal, escritos por la abogada.
- [ ] Tener las fotos reales. Las de ejemplo no se suben a producción.

### B. Dominio

- [ ] Registrar el dominio y delegarlo a los servidores DNS de Cloudflare (#35).
- [ ] En `wrangler.jsonc`, dentro de `env.production`, agregar `"routes": [{ "pattern": "<dominio>", "custom_domain": true }]`.
- [ ] Ahí mismo, completar `ALLOWED_ORIGIN` con `https://<dominio>`, sin barra al final. Sin eso, el panel no puede guardar y no hay `sitemap.xml`.

### C. Contenido e imágenes

- [ ] Crear el KV: `npx wrangler kv namespace create CONTENT --env production`. Copiar el `id` que muestra al binding `CONTENT` de `env.production`.
- [ ] Crear el bucket de imágenes: `npx wrangler r2 bucket create estudio-integral-media`. Ese nombre ya está en el binding `MEDIA` de `env.production`.
- [ ] Crear el bucket de respaldo (ver [Activarlo en producción](#activarlo-en-producción)).

### D. Acceso al panel

En el panel de Cloudflare, **Zero Trust → Access**, con el plan gratuito:

- [ ] Activar el código de un solo uso por mail como método de ingreso, y las llaves de acceso (passkeys).
- [ ] Crear una aplicación del tipo **Self-hosted** con el dominio del sitio y estas rutas: `admin`, `admin/*` y `api/admin/*`.
- [ ] Una sola política, **Allow**, con los mails de las dos profesionales y el de la desarrolladora. Nada de dominios enteros ni "Everyone".
- [ ] En la configuración de cookies de la aplicación, elegir `SameSite: Lax` y dejar `HttpOnly` activado.
- [ ] Copiar el **AUD** de la aplicación a `ACCESS_AUD` y el dominio del equipo (`<equipo>.cloudflareaccess.com`, sin `https://`) a `ACCESS_TEAM_DOMAIN`, en las `vars` de `env.production`. No son secretos.

### E. Ayuda del panel

- [ ] En `SUPPORT_CONTACT`, en los dos entornos de `wrangler.jsonc`, poner el WhatsApp y el mail reales de la desarrolladora.

### F. Formulario y secretos

- [ ] Hacer los pasos [1](#1-turnstile-antispam), [2](#2-proyecto-de-google-cloud) y [3](#3-token-del-gmail-remitente) para producción.
- [ ] Cargar los siete secretos, uno por uno. Wrangler pide el valor; no se escribe en el comando. Si avisa que el Worker todavía no existe, aceptar que lo cree:

  ```bash
  npx wrangler secret put TURNSTILE_SECRET_KEY --env production
  npx wrangler secret put GMAIL_CLIENT_ID --env production
  npx wrangler secret put GMAIL_CLIENT_SECRET --env production
  npx wrangler secret put GMAIL_REFRESH_TOKEN --env production
  npx wrangler secret put GMAIL_SENDER --env production
  npx wrangler secret put CONTACT_EMAILS --env production
  npx wrangler secret put ADMIN_NAMES --env production
  ```

  - `CONTACT_EMAILS`: `{"juridica":"<Gmail de la abogada>","contable":"<Gmail de la contadora>"}`.
  - `ADMIN_NAMES`: `{"<mail>":"<nombre>"}`, con los mismos mails de la política de Access.
- [ ] **No cargar** `DEV_AUTH_BYPASS` ni `DEV_FAKE_EMAIL`: son solo para local.

### G. Publicar y cargar el contenido

- [ ] `npm run deploy`.
- [ ] Entrar a `/admin` y guardar **las 9 secciones**. Cada una arranca con un texto de ejemplo, y Guardar está activo aunque no se cambie nada. **Hasta que estén las 9, el sitio muestra "No pudimos cargar el sitio":** es a propósito, para no publicar profesionales ni teléfonos de ejemplo.
  - Subir fotos reales en Portada, Profesionales y SEO.
  - Revisar los teléfonos, los mails y los WhatsApp.
  - En Contacto, el texto de ejemplo promete responder en 48 horas hábiles: dejarlo solo si las profesionales lo van a cumplir.
- [ ] En el panel de Cloudflare, activar **Web Analytics** para el dominio. La política de seguridad del sitio ya lo permite.

### H. Comprobar

- [ ] `npx wrangler secret list --env production` muestra los siete secretos y **ninguno que empiece con `DEV_`**.
- [ ] El inicio se puede indexar: `curl -I https://<dominio>/` no muestra `X-Robots-Tag`. Si aparece, `ENVIRONMENT` no es `production`.
- [ ] En Chrome, con las herramientas de desarrollo abiertas (F12), la pestaña **Consola** no muestra errores de `Content Security Policy` en el sitio ni en el panel. Mirarla también al cambiar una foto y al enviar una consulta.
- [ ] El formulario muestra el widget real de Turnstile, sin el aviso "Solo para pruebas".
- [ ] `/admin`, en una ventana de incógnito, pide el código. Un mail que no está en la política no puede entrar.
- [ ] El código les llega a las dos profesionales. Si no, revisar Spam y configurar passkeys.
- [ ] El inicio del panel saluda a cada una por su nombre.
- [ ] `/api/admin/content`, en incógnito, lleva al login de Access y no muestra datos.
- [ ] El inicio, `/privacidad` y `/aviso-legal` muestran los textos y las fotos reales. `/no-existe` muestra la página de error.
- [ ] `/robots.txt` permite el sitio y `/sitemap.xml` tiene las direcciones con el dominio.
- [ ] Una consulta de prueba por área llega a la casilla que corresponde (ver [paso 5](#5-producción)).
- [ ] Al día siguiente, existe el primer respaldo, con las 9 secciones. Bajar una copia y guardarla fuera de Cloudflare: es el respaldo inicial del contenido (ver [Restaurar el contenido](#restaurar-el-contenido), paso 1). Tiene los mails de las profesionales, así que no va en el repositorio.

## Formulario de contacto

Pasos para que el formulario mande mails de verdad: primero en local, con casillas de prueba, y después en producción, con los Gmail de las profesionales. Por qué se hace así: [tecnica.md](tecnica.md#envío-de-las-consultas).

Vas a necesitar:

- **El Gmail remitente:** el que manda las consultas. En local, una de tus casillas de prueba. En producción, un Gmail creado solo para el formulario, que no sea el de ninguna profesional.
- **Los Gmail de destino:** en local, tus dos casillas de prueba. En producción, el de cada profesional.

### 1. Turnstile (antispam)

**En local no hace falta crear nada.** Cloudflare tiene [claves de prueba](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) que funcionan en `localhost` y aprueban siempre:

- [ ] La clave de sitio de prueba ya está en `src/config.ts` (`TURNSTILE_TEST_SITE_KEY`). Solo se usa con `npm run dev`.
- [ ] En `.dev.vars`, poner la clave secreta de prueba que figura en `.dev.vars.example`.

**Para producción,** cuando exista la dirección del sitio:

- [ ] En el panel de Cloudflare, entrar a **Turnstile** y tocar **Add widget**.
- [ ] Nombre: "Formulario de contacto". Hostname: la dirección del sitio, sin `https://`. No agregar `localhost`: Cloudflare recomienda no habilitarlo en un widget real.
- [ ] Modo: **Managed**. Crear.
- [ ] Copiar la **clave de sitio** (es pública) en `TURNSTILE_PRODUCTION_SITE_KEY`, en `src/config.ts`. Mientras esté vacía, el formulario publicado avisa que no pudo cargar la verificación y no se puede enviar.
- [ ] Cargar la **clave secreta** con `npx wrangler secret put TURNSTILE_SECRET_KEY --env production`.

### 2. Proyecto de Google Cloud

Se hace una sola vez y es gratis. Conviene crearlo con la cuenta de Google del estudio o con la de la desarrolladora, no con el Gmail remitente.

- [ ] Entrar a [console.cloud.google.com](https://console.cloud.google.com), crear un proyecto nuevo (por ejemplo, "Estudio Integral – Formulario") y elegirlo.
- [ ] En **APIs y servicios → Biblioteca**, buscar **Gmail API** y tocar **Habilitar**.
- [ ] Todavía no tocar **Crear credenciales**: Google no deja crear el cliente sin la pantalla de consentimiento. En el menú de **APIs y servicios**, entrar a **Pantalla de consentimiento de OAuth**, que lleva a **Google Auth Platform**, y tocar **Comenzar**:
  - Nombre de la app: "Formulario del estudio". Mail de asistencia: el tuyo.
  - Público: **Externo**.
  - Datos de contacto: tu mail.
- [ ] En **Información de la marca**, completar la sección **Dominio de la app**. Sin estos datos, Google no deja publicar la app:
  - **Página principal de la aplicación:** la dirección del sitio.
  - **Vínculo a la política de privacidad:** la misma dirección con `/privacidad` al final.
  - **Vínculo a las condiciones del servicio:** vacío, es opcional.
  - En **Dominios autorizados**, tocar **Agregar dominio** y escribir solo el dominio, sin `https://` ni barra.
  - **No subir un logo:** con logo, Google exige verificar la app.
  - Tocar **Guardar**.

  Si el sitio se publica en otra dirección (ver el #34 y el #35), actualizar estos datos.
- [ ] En **Acceso a los datos**, tocar **Agregar o quitar permisos** y sumar a mano `https://www.googleapis.com/auth/gmail.send`. Ningún otro.
- [ ] En **Público**, tocar **Publicar app** y confirmar: tiene que decir **En producción**. Si queda en prueba, el token deja de funcionar a los 7 días.
  - Si el botón está deshabilitado, al pasar el mouse dice qué falta en **Información de la marca**.
  - Google no pide verificar la app para esto: la va a autorizar una sola cuenta, la del remitente.
- [ ] En **Clientes**, tocar **Crear cliente**:
  - Tipo: **Aplicación web**. Nombre: "Worker del formulario".
  - En **URI de redireccionamiento autorizados**, agregar `https://developers.google.com/oauthplayground`.
  - Crear y copiar el **ID de cliente** y el **secreto del cliente**. Van en `GMAIL_CLIENT_ID` y `GMAIL_CLIENT_SECRET`.

### 3. Token del Gmail remitente

El token es el permiso que da el Gmail remitente para que el Worker mande mails en su nombre. Solo permite enviar: no deja leer ni borrar nada.

- [ ] Abrir [OAuth Playground](https://developers.google.com/oauthplayground) en una ventana de incógnito, para no entrar con otra cuenta por error.
- [ ] Tocar el engranaje (arriba a la derecha), marcar **Use your own OAuth credentials** y pegar el ID y el secreto del cliente.
- [ ] En **Step 1**, escribir `https://www.googleapis.com/auth/gmail.send` en el cuadro de abajo y tocar **Authorize APIs**.
- [ ] Entrar con el **Gmail remitente**.
- [ ] Google muestra "Google no ha verificado esta aplicación". Es lo esperado: tocar **Ir a Formulario del estudio (no segura)**.
- [ ] En la pantalla siguiente, comprobar que la cuenta de arriba sea el Gmail remitente y que pida un solo permiso, el de enviar correos en tu nombre. Tocar **Continuar**. Si pide más permisos, en el Step 1 quedó otro además de `gmail.send`: volver a empezar.
- [ ] En **Step 2**, tocar **Exchange authorization code for tokens** y copiar el **Refresh token**. Va en `GMAIL_REFRESH_TOKEN`.
- [ ] No tocar **Revoke token**: dejaría de funcionar.

`GMAIL_SENDER` es la dirección de ese mismo Gmail. Tiene que coincidir: si no, Gmail pone como remitente la cuenta que autorizó el token.

### 4. Probar en local

- [ ] Copiar `.dev.vars.example` como `.dev.vars`, si todavía no existe, y completar:

  ```text
  TURNSTILE_SECRET_KEY=<la clave secreta de prueba>
  GMAIL_CLIENT_ID=<paso 2>
  GMAIL_CLIENT_SECRET=<paso 2>
  GMAIL_REFRESH_TOKEN=<paso 3>
  GMAIL_SENDER=<el Gmail remitente>
  CONTACT_EMAILS={"juridica":"<casilla de prueba 1>","contable":"<casilla de prueba 2>"}
  DEV_FAKE_EMAIL=
  ```

- [ ] `npm run dev` y abrir `http://localhost:5173/#contacto`. Wrangler lee `.dev.vars` solo al arrancar: después de cambiarlo, cortar con Ctrl + C y volver a arrancar.
- [ ] Mandar una consulta del área jurídica y otra del área contable. Comprobar que:
  - cada una llega a la casilla de su área en `CONTACT_EMAILS`, no al email que se escribió en el formulario: ese es el de la persona que consulta, y solo se usa para responderle;
  - el remitente es el Gmail remitente, con el nombre del estudio;
  - el asunto es "Consulta web – Área jurídica" o "Consulta web – Área contable";
  - los acentos se ven bien en el nombre, el asunto y el mensaje (por ejemplo, con "José Núñez");
  - **Responder** le escribe al email que se cargó en el formulario.

Si el sitio dice "Recibimos tu consulta" pero el mail no aparece:

- **Revisar `DEV_FAKE_EMAIL`:** con `true` no se manda nada, y la terminal muestra `contact_email_fake`.
- **Si no es eso, Gmail ya lo aceptó:** el sitio muestra la confirmación solo cuando Gmail responde que lo recibió. Buscarlo en **Enviados** del Gmail remitente y mirar a quién figura en **Para**. Si no está ahí, el token es de otra cuenta: buscarlo en Enviados de esa cuenta o repetir el paso 3.
- **En la casilla de destino,** buscar "Consulta web" en Spam y en **Todos**.
- **Si el remitente es también una de las casillas de destino,** el mail puede quedar solo en Enviados. Para probar, usar en `CONTACT_EMAILS` casillas distintas del remitente.

Si el sitio muestra el aviso con el enlace de WhatsApp, el envío falló: la terminal tiene una línea con `errorCode` que dice qué pasó (ver [Si deja de funcionar](#si-deja-de-funcionar)).

Para trabajar sin mandar mails, poner `DEV_FAKE_EMAIL=true` y reiniciar `npm run dev`.

### 5. Producción

- [ ] Crear el Gmail dedicado del formulario y repetir el paso 3 entrando con esa cuenta. El proyecto y el cliente del paso 2 son los mismos.
- [ ] Hacer el paso 1 para producción.
- [ ] Cargar los secretos como dice [Formulario y secretos](#f-formulario-y-secretos) y publicar.
- [ ] Mandar una consulta de prueba por área desde el sitio publicado y repetir los controles del paso 4.
- [ ] Pedirles a las profesionales que, si la primera consulta les llega a Spam, la marquen como "No es spam".

### Si deja de funcionar

El formulario muestra "No pudimos enviar tu consulta" y el log del Worker dice:

- **`turnstile_config_failed`:** falta `TURNSTILE_SECRET_KEY` o no es la del widget del sitio.
- **`turnstile_unreachable`:** Turnstile no respondió. Suele ser pasajero; si sigue, mirar el estado de Cloudflare.
- **`email_token_failed`:** el token ya no sirve. Pasa si cambió la contraseña del Gmail remitente, si se quitó el acceso desde su cuenta o si pasaron 6 meses sin envíos. Repetir el paso 3 y actualizar `GMAIL_REFRESH_TOKEN`.
- **`email_config_failed`:** falta algún `GMAIL_*`.
- **`invalid_contact_emails`:** `CONTACT_EMAILS` está mal escrito. Tiene que ser JSON, con comillas dobles.
- **`email_send_failed`:** Gmail rechazó el envío. Puede ser el tope de unos 500 mails por día o una caída de Google.

Para cambiar adónde llegan las consultas, alcanza con volver a cargar `CONTACT_EMAILS`. Para cambiar el remitente, repetir el paso 3 con el Gmail nuevo y actualizar `GMAIL_REFRESH_TOKEN` y `GMAIL_SENDER`.

## Cambiar un secreto

Cuándo: si un valor se filtró, aunque sea en un chat o en una captura, o si alguien que lo conocía deja de trabajar en el sitio. `wrangler secret put` reemplaza el valor y lo publica en el momento: no hace falta volver a desplegar.

| Secreto | Cómo se cambia |
|---|---|
| `TURNSTILE_SECRET_KEY` | En Turnstile, abrir el widget y rotar la clave secreta. Cargar la nueva enseguida. Si se filtró, elegir que la anterior deje de valer en el momento |
| `GMAIL_CLIENT_SECRET` | En Google Auth Platform, **Clientes**, agregar otro secreto al mismo cliente. Cargarlo, mandar una consulta de prueba y recién entonces deshabilitar y borrar el anterior |
| `GMAIL_REFRESH_TOKEN` | Con el Gmail remitente, en [Conexiones de la cuenta](https://myaccount.google.com/connections), quitar el acceso de la app: anula todos los tokens. Después, repetir el [paso 3](#3-token-del-gmail-remitente) y cargar el nuevo. En el medio, el formulario ofrece WhatsApp |
| `GMAIL_CLIENT_ID`, `GMAIL_SENDER` | No sirven solos: se cambian únicamente si cambia el cliente o el Gmail remitente |
| `CONTACT_EMAILS`, `ADMIN_NAMES` | No son claves. Se vuelven a cargar cuando cambia una persona o su mail |

Después de cada cambio, mandar una consulta de prueba y mirar que el log no muestre un `errorCode`. Actualizar también `.dev.vars` si el valor era el mismo.

**Para quitarle el acceso al panel a alguien,** sacar su mail de la política de Access y revocar sus sesiones, también en Zero Trust. Cambiar `ADMIN_NAMES` no quita el acceso: solo define cómo se muestra el nombre.

## Respaldo y restauración

Todos los días a las 3 de la mañana (hora argentina), el Worker copia el contenido y las imágenes nuevas a un bucket de R2 aparte. Cómo funciona: [tecnica.md](tecnica.md#respaldo-diario).

### Activarlo en producción

- [ ] Crear el bucket: `npx wrangler r2 bucket create estudio-integral-respaldos`. **No habilitarle acceso público.**
- [ ] En `wrangler.jsonc`, dentro de `env.production`, agregar `"bucket_name": "estudio-integral-respaldos"` al binding `BACKUPS`.
- [ ] Publicar. La tarea programada se crea sola, con el horario de `triggers`.
- [ ] Al día siguiente, comprobar que en el bucket exista `contenido/<fecha>.json` y que el log diga `"event":"backup"` con la cantidad de secciones guardadas.
- [ ] Una vez por mes, mirar que haya un archivo reciente: si el respaldo falla, nadie recibe un aviso.

### Volver una sección a una versión anterior

Para cuando una profesional guardó algo por error. KV conserva las últimas 5 versiones de cada sección, así que alcanza con volver a publicar una. Las demás secciones no se tocan.

Los comandos van desde la carpeta del proyecto y en Git Bash: PowerShell puede guardar mal los acentos al usar `>`. El ejemplo es con `portada`; los nombres de las secciones están en [tecnica.md](tecnica.md#cómo-se-guarda).

1. Ver las versiones guardadas. La fecha está en la clave, en hora UTC: tres horas más que en Argentina. La última de la lista es la publicada:

   ```bash
   npx wrangler kv key list --prefix "content:portada:v:" --binding CONTENT --env production --remote
   ```

2. Bajar la versión elegida, con su clave completa, y revisar que sea la correcta:

   ```bash
   npx wrangler kv key get "content:portada:v:<fecha>:<id>" --binding CONTENT --env production --remote --text > ../version.json
   ```

3. Publicarla:

   ```bash
   npx wrangler kv key put "content:portada:current" --path ../version.json --binding CONTENT --env production --remote
   ```

4. Esperar hasta dos minutos y revisar el sitio. Quien tenga el panel abierto tiene que recargarlo.
5. Borrar `version.json` de la computadora: tiene el mail de quien guardó.

Si la versión que se busca ya no está, hay que ir al respaldo de ese día.

### Restaurar el contenido

Reemplaza lo publicado por lo que había ese día. Los comandos van desde la carpeta del proyecto.

1. Elegir la fecha en el bucket y bajar el archivo:

   ```bash
   npx wrangler r2 object get estudio-integral-respaldos/contenido/2026-12-24.json --file ../respaldo.json --remote
   ```

2. Abrirlo y revisarlo. Es una lista con una entrada por sección (`key` y `value`). Si falta alguna sección que estaba guardada, probar con un día anterior.
3. **Para restaurar una sola sección,** borrar del archivo las demás entradas. Las que no están en el archivo no se tocan.
4. Cargarlo:

   ```bash
   npx wrangler kv bulk put ../respaldo.json --binding CONTENT --env production --remote
   ```

5. Esperar hasta dos minutos y revisar el sitio. Quien tenga el panel abierto tiene que recargarlo.
6. Borrar `respaldo.json` de la computadora: tiene los mails de las profesionales. Por eso los comandos lo guardan fuera de la carpeta del proyecto (`../`), donde no se puede commitear.

### Restaurar una imagen

En el bucket de respaldo, la clave es la misma con `media/` adelante:

```bash
npx wrangler r2 object get estudio-integral-respaldos/media/portada/<archivo>.webp --file imagen.webp --remote
npx wrangler r2 object put <bucket de imágenes>/portada/<archivo>.webp --file imagen.webp --content-type image/webp --remote
```

### Probarlo en local

Con `npm run dev` andando y alguna sección guardada desde el panel, abrir `http://localhost:5173/cdn-cgi/handler/scheduled`: hace un respaldo en el momento. Después, los mismos comandos con `--local` en lugar de `--remote` y sin `--env production`.

### Si el respaldo falla

- **`backup_content_failed`:** ese día no hay respaldo del contenido. No se pudo leer o escribir, o no hay ninguna sección guardada. No se borró nada.
- **`backup_media_failed`:** el contenido se guardó, pero faltó copiar alguna imagen. Se completa solo al día siguiente.
- **`backup_cleanup_failed`:** el respaldo está completo y faltó borrar los viejos. Se completa solo al día siguiente.
