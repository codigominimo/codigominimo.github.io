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
status: active        # planning | active | experimental | paused | maintenance | completed | archived
stage: development    # texto libre
category: operating-system  # ver src/config.ts
featured: true
description: >
  Descripción del proyecto.
goals:
  - Primer objetivo
roadmap:
  current: Desarrollo actual
  next: Siguiente objetivo
```

## Decisiones

- **Se valida campo a campo.** Un valor inválido se descarta con aviso; no rompe el build.
- **Sin metadatos no se inventa:** «Sin clasificar». Excepción: un repositorio archivado en GitHub consta como `archived`.
- **La actividad no determina el estado.**
- **Sin listas manuales de proyectos.** La clasificación vive en cada repositorio.
- **Instantánea JSON** para construir aunque GitHub no responda: la del repositorio es la semilla; la última válida se guarda en la caché de Actions.
- **Actualización** con `schedule`, `workflow_dispatch` y `push`; sin tokens en otros repositorios.
- **Dependencias:** `yaml`, `markdown-it` (build); `@astrojs/check`, `typescript`, `@types/node`, `@types/markdown-it` (desarrollo). Sin framework de tests.
- **README:** no confiable; ver «Páginas de proyecto».
- **Nano-OS es el proyecto de sistema operativo principal** (confirmado por el autor, 2026-12-27); `NanoOS` no se destaca. Se reflejará con `project.yml` en cada repositorio.

## Recopilación

- **Solo repositorios públicos** y releases publicadas, aunque el token vea más.
- **Token opcional** en `GITHUB_TOKEN`; nunca se guarda. Sin él hay 60 peticiones/hora, insuficientes para dos recopilaciones completas.
- **Todo o nada:** ante cualquier error se conserva la instantánea anterior y el proceso sale con código 1. Un repositorio que falle bloquea la actualización.
- **Caché:** sin cambios en `pushed_at` se reutilizan commits, lenguajes, README, documentación y metadatos. Releases e issues se consultan siempre.
- **Recorte:** 20 commits y 20 releases por repositorio; README hasta 200 000 caracteres.

## Diseño: «Minimal Retro Cyberpunk» (2026-12-27)

- **Tokens** en `src/styles/tokens.css` (color, tipografía, espaciado, radios, sombras, transiciones). Primitivas compartidas en `global.css`; el resto, en cada componente. Puntos de corte: 40rem y 64rem.
- **Sin fuentes web:** pilas del sistema, sans y monoespaciada. Ilustración en SVG propio.
- **Componentes:** `ProjectCard`, `FeaturedProjectCard`, `StatCard`, `ActivityCard`, `StatusBadge`, `HeroGraphic`, `Header`, `Footer`.
- **Menú móvil** con el atributo `popover`, sin JavaScript. El único script sigue siendo el de `/projects`.
- **Contraste:** `--text-muted` se aclara de `#748197` a `#8a97ad` para cumplir AA; el texto violeta usa `#c592fc`; el magenta, solo en bordes. `tests/contrast.test.ts` lo comprueba.
- **Estados:** color y texto; punto hueco si no hay clasificación, cuadrado si está en pausa.
- **Actividad:** commits, releases y altas. No se recogen issues individuales, solo su número.
- **Inicio:** sin proyectos `featured` muestra los actualizados recientemente, rotulados como tales.

## Catálogo

- **Mejora progresiva:** la lista completa está en el HTML; el formulario solo aparece con JavaScript.
- **Único JavaScript del sitio**, en `/projects`; la lógica está en `src/lib/filter.ts`.
- **Opciones de filtro** generadas a partir de los datos presentes.
- El estado de los filtros no se guarda en la URL.

## Páginas de proyecto

- **Markdown con `markdown-it` y `html: false`:** el HTML original se escapa, sin necesidad de un saneador aparte.
- **Enlaces:** solo `http`, `https` y `mailto`; los relativos apuntan al repositorio en GitHub.
- **Imágenes sustituidas por su texto alternativo:** el visitante no contacta con terceros.
- **Historial:** los últimos 20 commits; los documentos se enlazan, no se copian.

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
