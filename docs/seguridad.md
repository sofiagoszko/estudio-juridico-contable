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
