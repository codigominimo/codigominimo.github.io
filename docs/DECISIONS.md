# Arquitectura y decisiones

## Flujo

`GitHub API → recopilador (`npm run collect`) → src/data/snapshot.json → toProject() → páginas estáticas`

| Ruta | Contenido |
|---|---|
| `src/config.ts` | Cuenta, estados y categorías |
| `src/lib/types.ts` | Modelos |
| `src/lib/metadata.ts` | Lectura y validación de `project.yml` |
| `src/lib/project.ts` | Normalización |
| `src/lib/github.ts` | Recopilación desde GitHub |
| `src/lib/snapshot.ts` | Comprobación de la instantánea |
| `scripts/collect.ts` | Escribe `src/data/snapshot.json` |
| `tests/` | Tests con `node:test` |

## Metadatos: `.github/project.yml`

Todas las claves son opcionales.

```yaml
id: nano-os                # los repositorios con el mismo id forman un proyecto
name: Nano OS
description: >
  Qué es el proyecto.
status: active             # planning | active | experimental | paused | maintenance | completed | archived
phase: implementation      # concept | architecture | foundation | development | implementation | testing | stable
category: operating-system # ver README, «Añadir un proyecto»
featured: true
order: 1                   # menor aparece antes
goals:
  - Primer objetivo
roadmap:
  current: Desarrollo actual
  next: Siguiente objetivo
repositories:              # otros repositorios del mismo proyecto
  - nombre-del-repo
```

## Proyecto y repositorio

- Por defecto cada repositorio es un proyecto. Solo se agrupan si se declara (`id` o `repositories`).
- Cada repositorio pertenece a un único proyecto; el principal aporta los datos.
- `Nano-OS` y `NanoOS` son **dos proyectos** (confirmado por el autor).
- **Actividad** agrupada por proyecto, con las releases siempre visibles.
- **Relevancia:** destacados, después `order` y después actividad.

## Decisiones

- **Se valida campo a campo.** Un valor inválido se descarta con aviso; no rompe el build.
- **Sin metadatos no se inventa:** «Sin clasificar». Excepción: un repositorio archivado en GitHub consta como `archived`.
- **La actividad no determina el estado.**
- **Sin listas manuales de proyectos.** La clasificación vive en cada repositorio.
- **Instantánea JSON** para construir aunque GitHub no responda: la del repositorio es la semilla; la última válida se guarda en la caché de Actions.
- **Actualización** con `schedule`, `workflow_dispatch` y `push`; sin tokens en otros repositorios.
- **Dependencias:** `yaml` (build); `@astrojs/check`, `typescript`, `@types/node` (desarrollo). Sin framework de tests.
- **Nano-OS es el proyecto de sistema operativo principal** (confirmado por el autor, 2026-12-27); `NanoOS` no se destaca. Se reflejará con `project.yml` en cada repositorio.

## Recopilación

- **Solo repositorios públicos** y releases publicadas, aunque el token vea más.
- **Token opcional** en `GITHUB_TOKEN`; nunca se guarda. Sin él hay 60 peticiones/hora, insuficientes para dos recopilaciones completas.
- **Todo o nada:** ante cualquier error se conserva la instantánea anterior y el proceso sale con código 1. Un repositorio que falle bloquea la actualización.
- **Caché:** sin cambios en `pushed_at` se reutilizan commits, lenguajes y metadatos. Releases e issues se consultan siempre.
- **Recorte:** 20 commits y 20 releases por repositorio.

## Diseño: terminal sobria (2026-12-27)

Sustituye al «Minimal Retro Cyberpunk», a petición del autor, tomando como referencia darkderte.github.io.

- **Tokens** en `src/styles/tokens.css`; primitivas en `global.css`. Fondo verde negro, acento lima, cian y ámbar secundarios, sin degradados ni sombras.
- **Rasgos:** líneas de «prompt», secciones numeradas, filetes superiores en los destacados y franja de cifras.
- **Sin fuentes web.** Menú móvil con `popover`, sin JavaScript.
- **Contraste AA** comprobado en `tests/contrast.test.ts`.
- **Actividad:** commits, releases y altas; de issues solo se recoge el número.
- **Inicio:** sin proyectos `featured` muestra los actualizados recientemente, rotulados como tales.

## Catálogo

- **Mejora progresiva:** la lista completa está en el HTML; el formulario solo aparece con JavaScript.
- **Único JavaScript del sitio**, en `/projects`; la lógica está en `src/lib/filter.ts`.
- **Opciones de filtro** generadas a partir de los datos presentes.
- El estado de los filtros no se guarda en la URL.

## Páginas de proyecto

- **Ficha breve, sin README** (petición del autor, 2026-12-27): qué es, descargas, repositorio y, si se declaran, objetivos y hoja de ruta.
- **Descargas:** archivos de la última release estable; los borradores no se publican.
- **Ya no se recogen** README ni lista de documentos; `markdown-it` se ha retirado.

## Actividad y estado

- **Eventos:** commits, releases y altas de repositorio, los únicos verificables con los datos recogidos.
- `/activity` muestra aparte releases y altas, y los últimos 100 commits.
- `/status` se enlaza desde el pie y el inicio; no está en la cabecera.

## Publicación (GitHub Pages)

`.github/workflows/deploy.yml`: en cada `push` a `main`, cada 6 horas y a mano.

- **Sin commits automáticos:** alterarían `pushed_at` y la actividad de este repositorio.
- **Sin secretos propios:** usa el `GITHUB_TOKEN` del workflow, de solo lectura salvo el despliegue.
- **Si la recopilación falla** se publica con los datos anteriores y queda un aviso en la ejecución.
- **Base de la URL** tomada de Pages; los enlaces internos pasan por `src/lib/url.ts`.
- **Límite:** GitHub desactiva los `schedule` tras 60 días sin actividad en el repositorio; se reactivan desde la pestaña Actions.
- Acciones oficiales fijadas a versión mayor.

El repositorio se llama `codigominimo.github.io` para publicar en la raíz (renombrado el 2026-12-27).

Puesta en marcha: Settings → Pages → Source: **GitHub Actions**, y después subir `main`.

## Auditoría final (fase 9, 2026-12-27)

- **CSP** generada por Astro en `<meta>`, con hashes; sin `unsafe-inline`. Pages no permite cabeceras, así que no hay `frame-ancestors` ni HSTS propios.
- **SEO:** canonical, Open Graph, `sitemap.xml`, `robots.txt`, JSON-LD por proyecto y 404. Las URL absolutas solo existen con `SITE_URL`.
- **`npm audit`: 5 avisos aceptados** (`svgo` → `css-select`, `css-what`, `domutils`), sin versión de Astro que los corrija. `svgo` solo procesa SVG al construir y este sitio no le pasa ninguno; no llega nada al navegador. Forzar versiones mayores con `overrides` es más arriesgado. Revisar al actualizar Astro.

## Pendiente

- Medir con Lighthouse sobre el sitio publicado.
- Sin imagen para Open Graph.

## Rediseño industrial (2027-01)

Sustituye al apartado de diseño «terminal sobria».

- **Fichas JSON locales** con prioridad sobre `project.yml` y GitHub; un solo validador (JSON es YAML).
- **Identidad:** grafito, acero, marfil, naranja y gris técnico; fuentes del sistema (sin descargas).
- **Sin imagen** se genera una retícula SVG a partir del slug; es decorativa.
- **GitHub solo en el build:** licencia, web y último workflow; el visitante no hace peticiones a la API.
- **Agrupación:** `Nano-OS-SDK` y `Nano-OS-Repository` van dentro de Nano OS porque su descripción lo dice.
- **Códigos `CM-nn`:** identificadores editoriales asignados en las fichas.

## Rediseño «dark modern developer editorial»

Sustituye la identidad industrial anterior.

- **Tipografías:** Inter y JetBrains Mono, alojadas en el sitio (`@fontsource-variable`, solo subconjunto latino, unos 89 KB).
- **Contraste:** el gris secundario pasa de `#8996a3` a `#93a0ad` para cumplir AA sobre `#26333e`.
- **Fichas con composición propia:** las `sections` y la arquitectura de cada JSON.
- **Laboratorio:** proyectos experimentales más las características `experimental` e `in-progress`.
- **Portada:** la actividad sale del inicio y sigue en `/activity`.
