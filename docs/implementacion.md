# Puesta en marcha del formulario de contacto

Pasos para que el formulario mande mails de verdad: primero en local, con casillas de prueba, y después en producción, con los Gmail de las profesionales. Por qué se hace así: [tecnica.md](tecnica.md#envío-de-las-consultas).

Al final está cómo activar el respaldo diario y [cómo restaurarlo](#respaldo-y-restauración).

**Ningún valor de esta guía va en el código, en `wrangler.jsonc`, en un issue ni en un chat.** Las claves y los tokens van solo en `.dev.vars` (local) o con `wrangler secret put` (producción). Si alguno se filtra, se revoca y se genera otro.

Vas a necesitar:

- **El Gmail remitente:** el que manda las consultas. En local, una de tus casillas de prueba. En producción, un Gmail creado solo para el formulario, que no sea el de ninguna profesional.
- **Los Gmail de destino:** en local, tus dos casillas de prueba. En producción, el de cada profesional.

## 1. Turnstile (antispam)

**En local no hace falta crear nada.** Cloudflare tiene [claves de prueba](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) que funcionan en `localhost` y aprueban siempre:

- [ ] La clave de sitio de prueba ya está en `src/config.ts` (`TURNSTILE_SITE_KEY`).
- [ ] En `.dev.vars`, poner la clave secreta de prueba que figura en `.dev.vars.example`.

**Para producción,** cuando exista la dirección del sitio:

- [ ] En el panel de Cloudflare, entrar a **Turnstile** y tocar **Add widget**.
- [ ] Nombre: "Formulario de contacto". Hostname: la dirección del sitio, sin `https://`. No agregar `localhost`: Cloudflare recomienda no habilitarlo en un widget real.
- [ ] Modo: **Managed**. Crear.
- [ ] Copiar la **clave de sitio** (es pública) y reemplazar la de prueba en `TURNSTILE_SITE_KEY`, en `src/config.ts`. Como esa constante es la misma para local y producción, en ese momento hay que hacer que en desarrollo siga usando la de prueba.
- [ ] Cargar la **clave secreta** con `npx wrangler secret put TURNSTILE_SECRET_KEY --env production`.

## 2. Proyecto de Google Cloud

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

## 3. Token del Gmail remitente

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

## 4. Probar en local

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

## 5. Producción

Cuando el sitio se publique (#34 y #35):

- [ ] Crear el Gmail dedicado del formulario y repetir el paso 3 entrando con esa cuenta. El proyecto y el cliente del paso 2 son los mismos.
- [ ] Cargar cada secreto, uno por uno. Wrangler pide el valor; no se escribe en el comando:

  ```bash
  npx wrangler secret put GMAIL_CLIENT_ID --env production
  npx wrangler secret put GMAIL_CLIENT_SECRET --env production
  npx wrangler secret put GMAIL_REFRESH_TOKEN --env production
  npx wrangler secret put GMAIL_SENDER --env production
  npx wrangler secret put CONTACT_EMAILS --env production
  ```

  En `CONTACT_EMAILS`, los Gmail de las profesionales: `{"juridica":"…","contable":"…"}`.
- [ ] Hacer el paso 1 para producción.
- [ ] Mandar una consulta de prueba por área desde el sitio publicado y repetir los controles del paso 4.
- [ ] Pedirles a las profesionales que, si la primera consulta les llega a Spam, la marquen como "No es spam".

## Si deja de funcionar

El formulario muestra "No pudimos enviar tu consulta" y el log del Worker dice:

- **`turnstile_config_failed`:** falta `TURNSTILE_SECRET_KEY` o no es la del widget del sitio.
- **`turnstile_unreachable`:** Turnstile no respondió. Suele ser pasajero; si sigue, mirar el estado de Cloudflare.
- **`email_token_failed`:** el token ya no sirve. Pasa si cambió la contraseña del Gmail remitente, si se quitó el acceso desde su cuenta o si pasaron 6 meses sin envíos. Repetir el paso 3 y actualizar `GMAIL_REFRESH_TOKEN`.
- **`email_config_failed`:** falta algún `GMAIL_*`.
- **`invalid_contact_emails`:** `CONTACT_EMAILS` está mal escrito. Tiene que ser JSON, con comillas dobles.
- **`email_send_failed`:** Gmail rechazó el envío. Puede ser el tope de unos 500 mails por día o una caída de Google.

Para cambiar adónde llegan las consultas, alcanza con volver a cargar `CONTACT_EMAILS`. Para cambiar el remitente, repetir el paso 3 con el Gmail nuevo y actualizar `GMAIL_REFRESH_TOKEN` y `GMAIL_SENDER`.

## Respaldo y restauración

Todos los días a las 3 de la mañana (hora argentina), el Worker copia el contenido y las imágenes nuevas a un bucket de R2 aparte. Cómo funciona: [tecnica.md](tecnica.md#respaldo-diario).

### Activarlo en producción

- [ ] Crear el bucket: `npx wrangler r2 bucket create estudio-integral-respaldos`. **No habilitarle acceso público.**
- [ ] En `wrangler.jsonc`, dentro de `env.production`, agregar `"bucket_name": "estudio-integral-respaldos"` al binding `BACKUPS`.
- [ ] Publicar. La tarea programada se crea sola, con el horario de `triggers`.
- [ ] Al día siguiente, comprobar que en el bucket exista `contenido/<fecha>.json` y que el log diga `"event":"backup"` con la cantidad de secciones guardadas.
- [ ] Una vez por mes, mirar que haya un archivo reciente: si el respaldo falla, nadie recibe un aviso.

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
