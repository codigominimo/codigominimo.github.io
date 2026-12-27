import MarkdownIt from 'markdown-it';

/**
 * Los README son contenido no confiable. `html: false` escapa todo el HTML del
 * original, así que la salida solo contiene las etiquetas que genera markdown-it.
 */
const md = new MarkdownIt({ html: false, linkify: false });

const anchor = (text: string) =>
  text.trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M} _-]/gu, '').replace(/ /g, '-');

/** Resuelve enlaces relativos contra el repositorio y descarta otros protocolos. */
export function resolveLink(href: string, repoUrl: string): string | null {
  if (href.startsWith('#')) return `#readme-${href.slice(1)}`;
  try {
    const url = new URL(href.startsWith('//') ? `https:${href}` : href.replace(/^\/+/, ''), `${repoUrl}/blob/HEAD/`);
    return ['https:', 'http:', 'mailto:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

md.core.ruler.push('project', (state) => {
  const repoUrl = state.env.repoUrl as string;
  const used = new Map<string, number>();

  state.tokens.forEach((token, i) => {
    if (token.type === 'heading_open' || token.type === 'heading_close') {
      // El título de la página es el único h1; el README empieza en h3.
      token.tag = `h${Math.min(Number(token.tag[1]) + 2, 6)}`;
    }
    if (token.type === 'heading_open') {
      // El prefijo evita colisiones con los id de la página.
      const slug = anchor(state.tokens[i + 1]!.content);
      const seen = used.get(slug) ?? 0;
      used.set(slug, seen + 1);
      token.attrSet('id', `readme-${slug}${seen ? `-${seen}` : ''}`);
    }
    // La CSP bloquea los style en línea que markdown-it pone para alinear columnas.
    if (token.type === 'th_open' || token.type === 'td_open') token.attrs = null;
    for (const child of token.children ?? []) {
      if (child.type === 'link_open') {
        const href = resolveLink(String(child.attrGet('href')), repoUrl);
        if (href) child.attrSet('href', href);
        else child.attrs = [];
      }
      // Sin imágenes remotas: el visitante no contacta con terceros.
      if (child.type === 'image') {
        const alt = child.content || 'imagen';
        child.type = 'text';
        child.content = `[${alt}]`;
      }
    }
  });
});

export const renderMarkdown = (source: string, repoUrl: string): string =>
  md.render(source, { repoUrl });
