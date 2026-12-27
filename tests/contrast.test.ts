import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync('src/styles/tokens.css', 'utf8');
const color = (name: string) => css.match(new RegExp(`--${name}: (#[0-9a-f]{6});`))![1]!;

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

test('los colores de texto cumplen WCAG AA en todos los fondos', () => {
  // accent-magenta queda fuera: solo se usa en bordes, nunca en texto.
  const texts = [
    'text-primary', 'text-secondary', 'text-muted', 'accent-cyan', 'accent-purple-text',
    'state-planning', 'state-paused', 'state-maintenance', 'state-completed', 'state-archived',
  ];
  for (const background of ['bg-primary', 'bg-secondary', 'bg-card', 'bg-card-hover']) {
    for (const text of texts) {
      const ratio = (luminance(color(text)) + 0.05) / (luminance(color(background)) + 0.05);
      assert.ok(ratio >= 4.5, `${text} sobre ${background}: ${ratio.toFixed(2)}`);
    }
  }
});
