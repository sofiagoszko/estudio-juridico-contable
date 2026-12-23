# Puesta en marcha del formulario de contacto

Pasos para que el formulario mande mails de verdad: primero en local, con casillas de prueba, y después en producción, con los Gmail de las profesionales. Por qué se hace así: [tecnica.md](tecnica.md#envío-de-las-consultas).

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
- [ ] Entrar a **Google Auth Platform** (antes, "Pantalla de consentimiento de OAuth") y tocar **Comenzar**:
  - Nombre de la app: "Formulario del estudio". Mail de asistencia: el tuyo.
  - Público: **Externo**.
  - Datos de contacto: tu mail.
- [ ] En **Acceso a datos**, tocar **Agregar o quitar permisos** y sumar a mano `https://www.googleapis.com/auth/gmail.send`. Ningún otro.
- [ ] En **Público**, tocar **Publicar la app** y confirmar: tiene que decir **En producción**. Si queda en prueba, el token deja de funcionar a los 7 días.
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
- [ ] Google avisa que la app no está verificada. Es lo esperado: tocar **Configuración avanzada → Ir a Formulario del estudio** y después **Continuar**.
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

- [ ] `npm run dev` y abrir `http://localhost:5173/#contacto`.
- [ ] Mandar una consulta del área jurídica y otra del área contable. Comprobar que:
  - cada una llega a la casilla de su área;
  - el remitente es el Gmail remitente, con el nombre del estudio;
  - el asunto es "Consulta web – Área jurídica" o "Consulta web – Área contable";
  - los acentos se ven bien en el nombre, el asunto y el mensaje;
  - **Responder** le escribe al email que se cargó en el formulario.
- [ ] Si alguna no llega, mirar Spam y la terminal: el código de error dice qué falló (ver [tecnica.md](tecnica.md#api-de-contacto)).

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

- **`email_token_failed`:** el token ya no sirve. Pasa si cambió la contraseña del Gmail remitente, si se quitó el acceso desde su cuenta o si pasaron 6 meses sin envíos. Repetir el paso 3 y actualizar `GMAIL_REFRESH_TOKEN`.
- **`email_config_failed`:** falta algún `GMAIL_*`.
- **`invalid_contact_emails`:** `CONTACT_EMAILS` está mal escrito. Tiene que ser JSON, con comillas dobles.
- **`email_send_failed`:** Gmail rechazó el envío. Puede ser el tope de unos 500 mails por día o una caída de Google.

Para cambiar adónde llegan las consultas, alcanza con volver a cargar `CONTACT_EMAILS`. Para cambiar el remitente, repetir el paso 3 con el Gmail nuevo y actualizar `GMAIL_REFRESH_TOKEN` y `GMAIL_SENDER`.
