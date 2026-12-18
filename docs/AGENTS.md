# Reglas para agentes de IA

Leé este archivo completo antes de hacer cualquier cosa en el repositorio. Estas reglas tienen prioridad sobre tus valores por defecto.

## 1. Git y GitHub: no los toques

- **Nunca** ejecutes `git add`, `git commit`, `git push`, `git merge`, `git rebase`, `git reset` ni nada que cambie el historial o el área de staging.
- **Nunca** cambies la configuración de GitHub: ramas, protecciones, settings, PR, issues, etiquetas o releases.
- Tu trabajo termina en los archivos. Si hace falta un paso de git o de GitHub, explicá cómo hacerlo y la desarrolladora lo hace.
- Podés usar comandos de solo lectura (`git status`, `git diff`, `git log`, `gh issue view`).
- Cuando sugieras un mensaje de commit, usá Conventional Commits en español, en minúscula y en **imperativo**: `feat: agrega…`, `fix: valida…`, `chore: actualiza…`, `test: elimina…`. Nunca en infinitivo (`agregar`) ni en pasado (`agregado`). Ver [CONTRIBUTING.md](../CONTRIBUTING.md).

## 2. Forma de trabajo

- Hacé **solo** la etapa o el issue que se pide. Nada de adelantar trabajo de otros issues.
- Si te falta un dato, **preguntá** antes de inventarlo.
- Si algo es ambiguo, elegí la opción más segura, explicala y registrala en `docs/seguridad.md` o `docs/tecnica.md`.
- Al terminar, listá los archivos creados o modificados, cómo probarlo, qué quedó pendiente y las decisiones que tomaste.

## 3. Fuentes de verdad

- La **especificación técnica** (`decision-stack-tecnologico.md`) es vinculante. No reemplaces tecnologías ni agregues servicios que no figuren ahí.
- La **maqueta** (`docs/maqueta-estudio-html-figma/`) es la referencia de diseño. Si choca con la especificación, vale la especificación (sección 5, "Cambios respecto de la maqueta").

## 4. Código

### SOLID, siempre
- **S:** cada módulo tiene una sola responsabilidad y respeta su capa.
  - Worker: `routes → controllers → services → repositories → models`, más los middlewares.
  - Frontend: `app → features → components → lib → hooks → utils`.
  - Ninguna capa salta a otra ni la conoce por dentro.
- **O:** se extiende sumando código (una ruta, un componente, una variante), no modificando lo que ya funciona.
- **L:** las implementaciones cumplen el contrato que prometen sus tipos, sin casos especiales ocultos.
- **I:** las funciones y los componentes reciben solo lo que usan.
- **D:** las dependencias (bindings de KV y R2, `fetch`, reloj) se pasan por parámetro, para poder testear sin infraestructura real.
- **Capas finas:** nada de interfaces, fábricas o abstracciones que no se usen. SOLID no justifica código especulativo.

### ACID, siempre
KV y R2 no tienen transacciones, así que las garantías se construyen en el código:
- **Atomicidad:** una operación se completa entera o no deja rastro. En un guardado de contenido, primero se escribe la versión nueva con una clave única y recién después se actualiza el puntero a la versión actual, con un único `put`. Si algo falla antes del puntero, el sitio sigue mostrando la versión anterior.
- **Consistencia:** se valida con Zod en el borde (middleware) y de nuevo en el service, antes de escribir. Nunca se guarda un documento que no valide.
- **Aislamiento:** una lectura nunca ve un estado a medias, porque solo cambia el puntero. Las escrituras concurrentes se detectan comparando la versión de origen y se rechazan con un conflicto, en lugar de pisarse.
- **Durabilidad:** las versiones anteriores se conservan; guardar nunca borra. La consistencia eventual de KV (alrededor de 60 s) está documentada y es aceptada.
- Las operaciones que se pueden reintentar son idempotentes.

### Estilo
- TypeScript estricto. Nada de `any` ni de `as` para silenciar errores.
- Manejo de errores explícito.
- **Comentarios solo cuando aportan valor:** el porqué de una decisión no obvia. No se comenta lo que el código ya dice.
- Tests para todo lo que tenga lógica.

## 5. Seguridad

- Nunca loguear datos personales (Ley 25.326): ni el contenido del formulario ni mails. Los logs llevan solo el id de la petición, la ruta, el estado y el código de error.
- Los errores se representan con `AppError` (código, estado HTTP y mensaje seguro). Formato único de respuesta: `{ "error": { "code": "...", "message": "..." } }`. Al cliente nunca le llegan stack traces.
- Todo valor del JSON que se inserta en HTML con HTMLRewriter se escapa.
- Los secretos van solo en las variables secretas de Wrangler: nunca en el código ni en `wrangler.toml`.
- El login es solo Cloudflare Access. El Worker únicamente verifica su JWT: no hay usuarios, contraseñas ni tokens propios.

### Dependencias
Antes de agregar o actualizar una dependencia:
1. Justificala: que la pida el issue o la especificación, y que no se resuelva con lo que ya hay.
2. Buscá ataques recientes a npm y revisá si afectan al paquete o a sus dependencias indirectas. Mirá también el mantenimiento, la fecha de publicación y si está obsoleto.
3. Generá solo el lockfile: `npm install --package-lock-only <paquete>`.
4. **Antes de descargar nada**, corré `npm audit --package-lock-only` y buscá en el lockfile paquetes nuevos con `hasInstallScript` o con un `resolved` fuera de `registry.npmjs.org`.
5. Si aparece malware o algo que no podés explicar, **frená y avisá**. No sigas ni lo silencies.
6. Recién entonces, `npm ci` y `npm audit signatures`.

- **Nunca** desactives ni esquives lo que fija `.npmrc` (`min-release-age`, `ignore-scripts`, `save-exact`, `allow-git`), ni uses `--force` o `--legacy-peer-deps`. Si hace falta una excepción, la decide la desarrolladora y se registra en `docs/seguridad.md`.
- Para instalar lo que ya está en el lockfile se usa `npm ci`, no `npm install`.

## 6. Accesibilidad

- Foco visible: anillo de 3 px `#0B1230` separado 3 px (blanco sobre fondos azules).
- El hover nunca es la única señal y el color nunca es la única señal de un error.
- Áreas táctiles de 44 × 44 px como mínimo, contraste AA como mínimo y respeto de `prefers-reduced-motion`.
