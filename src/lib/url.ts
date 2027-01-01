/** Antepone la base de publicación (p. ej. /codigominimo-web en GitHub Pages). */
export const href = (path: string): string => {
  // Pages sirve cada página como directorio: la barra final evita una redirección.
  const slash = path.endsWith('/') || /\.(svg|txt|xml|png|jpe?g|webp|avif|gif)$/.test(path) ? '' : '/';
  return import.meta.env.BASE_URL.replace(/\/$/, '') + path + slash;
};
