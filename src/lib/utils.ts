export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function readingMinutes(body: string | undefined): number {
  if (!body) return 3;
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.ceil(words / 180));
}

export function tagClass(tag: string): 'it' | 'marketing' | 'design' {
  if (tag === 'Маркетинг') return 'marketing';
  if (tag === 'Дизайн') return 'design';
  return 'it';
}

export function tagColor(tag: string): string {
  if (tag === 'Маркетинг') return 'var(--marketing)';
  if (tag === 'Дизайн') return 'var(--design)';
  return 'var(--it)';
}

export function tagSoft(tag: string): string {
  if (tag === 'Маркетинг') return 'var(--marketing-soft)';
  if (tag === 'Дизайн') return 'var(--design-soft)';
  return 'var(--it-soft)';
}
