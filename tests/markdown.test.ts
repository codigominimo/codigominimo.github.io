import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderMarkdown, resolveLink } from '../src/lib/markdown.ts';

const repo = 'https://github.com/o/a';
const render = (source: string) => renderMarkdown(source, repo);

test('el HTML del README se escapa', () => {
  const out = render('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>');
  assert.ok(!/<(script|img)/i.test(out));
});

test('no genera enlaces con protocolos peligrosos', () => {
  const out = render('[a](javascript:alert(1)) [b](data:text/html,x) [c](vbscript:x)');
  assert.ok(!/href="(javascript|data|vbscript)/i.test(out));
  assert.equal(resolveLink('JaVaScRiPt:alert(1)', repo), null);
});

test('las imágenes no se cargan', () => {
  assert.ok(!render('![logo](https://ejemplo.test/x.png)').includes('<img'));
});

test('no genera estilos en línea', () => {
  assert.ok(!render('| a |\n|:-:|\n| b |').includes('style='));
});

test('resuelve enlaces relativos y anclas', () => {
  assert.equal(resolveLink('docs/a.md', repo), `${repo}/blob/HEAD/docs/a.md`);
  assert.equal(resolveLink('/LICENSE', repo), `${repo}/blob/HEAD/LICENSE`);
  const out = render('# Uso rápido\n\n## Uso rápido\n\n[ir](#uso-rápido)');
  assert.ok(out.includes('<h3 id="readme-uso-rápido">'));
  assert.ok(out.includes('<h4 id="readme-uso-rápido-1">'));
});
