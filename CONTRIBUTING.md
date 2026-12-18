# Cómo contribuir

## Ramas

| Rama | Qué contiene | Cómo se actualiza |
|---|---|---|
| `main` | Solo lo que está en producción | Únicamente por PR desde `dev`, al hacer un release |
| `dev` | Desarrollo integrado | Por PR desde las ramas de trabajo |
| `feat/<tema>` | Funcionalidad nueva | Sale de `dev`, vuelve a `dev` por PR |
| `fix/<tema>` | Corrección de un error | Sale de `dev`, vuelve a `dev` por PR |
| `chore/<tema>` | Configuración, mantenimiento, docs | Sale de `dev`, vuelve a `dev` por PR |

`<tema>` va en minúsculas y con guiones, por ejemplo `feat/esquema-contenido` o `fix/foco-menu-movil`.

Para empezar a trabajar en un issue:

```bash
git switch dev
git pull
git switch -c feat/<tema>
```

`dev → main` se hace **solo para un release**, nunca para un cambio puntual.

## Commits

Se usa [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/):

| Prefijo | Uso |
|---|---|
| `feat:` | Funcionalidad nueva |
| `fix:` | Corrección de un error |
| `chore:` | Configuración, dependencias, mantenimiento |
| `test:` | Tests nuevos o corregidos |
| `docs:` | Solo documentación |

Ejemplos:

```text
feat: agrega esquema Zod del contenido
fix(formulario): mantiene el foco en el primer campo con error
chore: configura ESLint con jsx-a11y
docs: actualiza la guía de instalación local
```

El scope entre paréntesis es opcional. El mensaje va en español, en minúscula y en **imperativo** (`agrega`, `actualiza`, `valida`, `elimina`), nunca en infinitivo (`agregar`) ni en pasado (`agregué`, `agregado`).

## Pull requests

1. Abrir el PR hacia `dev`. La plantilla aparece sola: completar "Qué cambia", "Cómo probarlo" y el checklist.
2. Incluir `Closes #<n>` para que el issue se cierre al mergear.
3. El CI tiene que estar en verde (`lint`, `typecheck`, `test` y `build`).
4. Mergear solo después de revisar el diff completo.

## Protección de ramas

- Nadie puede hacer push directo a `main` ni a `dev`, tampoco quien administra el repositorio: todo entra por PR.
- No se permite force push ni borrar estas ramas.
- Los PR tienen que pasar los checks del CI.

## Secretos

Nunca commitear secretos. Los valores locales van en `.dev.vars` (ignorado por git) y los de producción, en las variables secretas de Wrangler.

## IAs

Cualquier asistente de IA que trabaje en el repo tiene que seguir [docs/AGENTS.md](docs/AGENTS.md).
