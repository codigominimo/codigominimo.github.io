const date = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' });

export const formatDate = (iso: string): string => date.format(new Date(iso));
