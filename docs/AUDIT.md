# Fase 1 — Auditoría de github.com/codigominimo

Fecha de la auditoría: 2026-12-27. Fuente: GitHub REST API (repositorios, lenguajes, árbol, commits, releases, tags, issues y PRs) y README de cada repositorio. Solo se han considerado repositorios **públicos**.

Lo que aquí se atribuye a un proyecto (fases, pruebas, plataformas) es lo que declara su propia documentación; no se ha compilado ni ejecutado ninguno.

## Hallazgos que afectan a la arquitectura

1. **`codigominimo` es una cuenta de usuario, no una organización.** Hay que usar `/users/codigominimo/...`; `/orgs/codigominimo` no sirve.
2. **Ningún repositorio tiene `.github/project.yml`.** Con las reglas del proyecto, hoy todos aparecerían como «sin clasificar».
3. Solo 2 de 9 tienen descripción en GitHub (`NanoRemoteDesktop`, `Snake`).
4. Hay **una sola release** en toda la cuenta (`Snake` v0.1.0, con un binario), **0 issues abiertos** y **ningún workflow**.
5. Solo `NanoOS` usa pull requests (7, los visibles cerrados).

## Inventario

| Repositorio | Lenguaje principal | Commits | Creado | Último commit | Documentación |
|---|---|---:|---|---|---|
| Nano-OS | Rust | 41 | 2026-12-25 | 2026-12-27 | README (en/es), arquitectura, instalación, roadmap, 10 informes |
| NanoOS | Rust | 20 | 2026-12-23 | 2026-12-25 | README, arquitectura, 30 informes |
| CapsuleOS | Rust | 67 | 2026-11-20 | 2026-11-21 | README, arquitectura, roadmap, compatibilidad, limitaciones |
| NanoDNS | Rust | 6 | 2026-11-18 | 2026-11-19 | README |
| PicoWatch | Rust | 9 | 2026-11-19 | 2026-11-19 | README |
| NanoRemoteDesktop | Rust (+HTML, CSS) | 4 | 2026-11-26 | 2026-11-26 | README breve |
| Capsule-Chip8 | Rust | 10 | 2026-11-24 | 2026-11-24 | README |
| Snake | Rust | 2 | 2026-11-29 | 2026-11-29 | README |
| codigominimo-web | — | 1 | 2026-12-27 | 2026-12-27 | README |

Todos tienen licencia MIT según GitHub y ninguno está archivado.

## Qué es cada uno

- **Nano-OS** — Sistema operativo mínimo y modular en Rust; no es una distribución Linux. Declara la fase 10 completa (x86-64, ARM64 y RISC-V), probado solo en QEMU.
- **NanoOS** — Sistema operativo mínimo y modular en Rust sobre Limine, con ediciones Legacy (i686) y Modern (x86-64). Commits y PRs llegan a la fase 30. Probado solo en QEMU.
- **CapsuleOS** — Entorno para Windows que busca empaquetar sistemas operativos en un `.exe` portable (emulador x86-64 y WHPX). M0–M11 completados; M12 y M15–M17 con alcance acotado; M13, M14 y M18–M21 condicionados o bloqueados.
- **NanoDNS** — Servidor DNS modular: caché, bloqueo por listas, resolución recursiva, DoT/DoH, DNSSEC, API y panel web.
- **PicoWatch** — Monitor de sistema para Windows y Linux (x86 y ARM) con CLI, JSON y panel TUI. Declara la fase 9 completada.
- **NanoRemoteDesktop** — Panel web para vigilar y gestionar servicios, desplegar y acceder en remoto (escritorio o terminal).
- **Capsule-Chip8** — Ejecutable autocontenido que empaqueta un ROM CHIP-8 y guarda su estado dentro del propio exe.
- **Snake** — Snake 2D con Macroquad.
- **codigominimo-web** — Esta web. En GitHub solo está el commit inicial.

## Discrepancias que la web no debe amplificar

- **CapsuleOS:** la introducción del README dice que ejecuta Ubuntu, Debian, FreeBSD o Windows; más abajo declara que Ubuntu Server/Desktop, Windows y FreeBSD **no** están soportados. La descripción en la web no debe salir de esa introducción.
- **NanoDNS:** el README indica «Fase 13 completada», pero el último commit es «Fase 14: instalación como servicio».
- **Nano-OS / NanoOS:** dos repositorios con el mismo título («Nano OS»). `Nano-OS` se creó unas dos horas después del último commit de `NanoOS`, lo que sugiere un relevo, pero **ningún documento revisado lo dice**.

## Propuesta de clasificación (pendiente de confirmar)

Nada de esta tabla se publicará como dato hasta que conste en un `project.yml`.

| Repositorio | Tipo | Categoría | Estado propuesto | Destacado | Evidencia |
|---|---|---|---|---|---|
| Nano-OS | principal | operating-system | `active` | sí | 41 commits en tres días, roadmap |
| CapsuleOS | principal | virtualization | sin evidencia | sí | Sin commits desde el 21-11; hitos bloqueados |
| NanoDNS | principal | infrastructure | sin evidencia | sí | Alcance amplio y documentado |
| NanoOS | principal o anterior | operating-system | sin evidencia | ¿? | Depende de su relación con Nano-OS |
| PicoWatch | herramienta | infrastructure | sin evidencia | no | Plan de 9 fases marcado como completado |
| NanoRemoteDesktop | herramienta | infrastructure | sin evidencia | no | 4 commits |
| Capsule-Chip8 | experimento | experiments | sin evidencia | no | Alcance pequeño |
| Snake | secundario | other | sin evidencia | no | Release v0.1.0 (no implica `completed`) |
| codigominimo-web | secundario | other | `active` | no | En desarrollo ahora |

La falta de commits recientes no se ha usado para marcar nada como pausado o abandonado.

Categorías necesarias con el inventario actual: `operating-system`, `virtualization`, `infrastructure`, `experiments`, `other`.

## Estado del repositorio local

- Contiene la plantilla «basics» de Astro 7, sin confirmar en git; `README.md` sigue siendo el de la plantilla.
- El build fallaba por faltar el binario nativo `@astrojs/compiler-binding-win32-x64-msvc`. `npm install` lo añadió y `npm run build` termina correctamente.
- `npm audit` informa de 5 avisos (3 moderados, 2 altos) en dependencias de Astro usadas al construir (`svgo`, `css-select`, `css-what`, `domutils`). El arreglo automático degrada Astro a la 5.x, así que no se ha aplicado. Revisar en la fase 9.

## Decisiones propuestas para la fase 2

- **Sin avisos entre repositorios.** Actualizar con `schedule` + `workflow_dispatch` + `push`; reaccionar al instante exigiría un token en cada repositorio.
- **Instantánea JSON versionada** con los últimos datos válidos, para construir aunque GitHub no responda.
- **Dependencias nuevas mínimas:** un parser YAML y un renderizador/sanitizador de Markdown, solo en tiempo de build.
- **JavaScript en el navegador** solo para los filtros de `/projects`.
- **CSP:** si el hosting es GitHub Pages no permite cabeceras propias; iría en `<meta>`. El hosting está por decidir.

## Rediseño «industrial technical minimalism» (2027-01)

**Estado de partida:** Astro 7 estático, TypeScript, CSS nativo, sin framework de interfaz; datos recopilados de GitHub en el build y desplegados en Pages. Compatible con Pages y sin peticiones desde el navegador: se conserva.

**Problemas**
- La identidad (terminal verde) no es la buscada.
- Completar una ficha exige tocar cada repositorio: no hay datos editables en este.
- Faltan licencia, sitio web, CI, características por estado, hitos, especificaciones y arquitectura.
- Sin navegación anterior/siguiente ni relacionados; sin laboratorio; tarjetas sin imagen; sin Twitter Cards.

**Estrategia**
1. Una ficha JSON por proyecto en `src/projects/`, con prioridad sobre `project.yml` y GitHub. Mismo validador.
2. Ampliar el recopilador (licencia, web, último workflow) sin dependencias nuevas.
3. Nuevos tokens y componentes; portada visual en SVG generado cuando no hay imagen.
4. Inicio, catálogo, ficha común, laboratorio y páginas existentes.