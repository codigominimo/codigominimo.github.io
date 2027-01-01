# Código Mínimo — Project Lab

Portal estático (Astro + TypeScript) de los proyectos públicos de [codigominimo](https://github.com/codigominimo). En construcción.

Requiere Node >= 22.23.4.

| Comando | Acción |
|---|---|
| `npm install` | Instalar dependencias |
| `npm run dev` | Servidor local |
| `npm run collect` | Actualizar datos de GitHub (`GITHUB_TOKEN` opcional) |
| `npm test` | Tests |
| `npm run check` | Comprobación de tipos |
| `npm run build` | Generar `dist/` |

- [Auditoría](docs/AUDIT.md)
- [Arquitectura y decisiones](docs/DECISIONS.md)

## Añadir un proyecto

Un repositorio público aparece solo. Para completar su ficha, crea `src/projects/<slug>.json`
(el nombre del archivo es la URL: `/projects/<slug>/`). Todos los campos son opcionales.

```json
{
  "repository": "Nombre-Del-Repo",
  "name": "Nombre visible",
  "code": "CM-11",
  "tagline": "Una frase.",
  "description": "Qué es y qué problema resuelve.",
  "category": "tools",
  "status": "active",
  "phase": "development",
  "featured": false,
  "order": 10,
  "objectives": ["Objetivo"],
  "features": [{ "name": "Algo", "status": "done" }],
  "milestones": [{ "name": "Hito", "status": "planned", "date": "2027-03-01", "description": "..." }],
  "specifications": { "Arquitecturas": "x86-64" },
  "architecture": { "description": "...", "diagram": "A -> B", "components": [{ "name": "Núcleo" }] },
  "cover": { "src": "projects/<slug>/portada.webp", "alt": "Qué muestra la imagen" },
  "gallery": [{ "src": "projects/<slug>/1.webp", "alt": "..." }],
  "documentation": "https://...",
  "website": "https://...",
  "resources": [{ "label": "Enlace", "url": "https://..." }],
  "sections": [{ "title": "Notas", "text": "...", "items": [] }],
  "related": ["otro-slug"]
}
```

- **Prioridad:** ficha JSON, después `.github/project.yml` del repositorio, después GitHub. No repitas en la
  ficha lo que ya declara `project.yml`.
- **Imágenes:** guárdalas en `public/projects/<slug>/`, en WebP y de menos de 200 KB. `alt` es obligatorio.
- **Sin repositorio:** una ficha sin `repository` y con `name` también crea un proyecto.
- **Categorías:** `operating-system`, `software`, `tools`, `artificial-intelligence`, `hardware`, `experiments`.
- **Estados de característica o hito:** `done`, `in-progress`, `planned`, `experimental`.
- **Laboratorio:** muestra los proyectos con `status: experimental` o `category: experiments`.
- Un campo no válido en una ficha detiene el build.