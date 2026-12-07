import { describe, expect, it } from 'vitest';

import { generic } from '../generic.template';

describe('generic template', () => {
  it('devuelve subject y html con título y cuerpo', () => {
    const r = generic({
      subject: 'Asunto',
      title: 'Título',
      body: 'Hola\nmundo',
    });
    expect(r.subject).toBe('Asunto');
    expect(r.html).toContain('Título');
    expect(r.html).toContain('Hola<br />mundo');
    expect(r.html).not.toContain('<a href="http');
  });

  it('incluye el botón solo si se pasa', () => {
    const r = generic({
      subject: 's',
      title: 't',
      body: 'b',
      button: { label: 'Ir', url: 'https://x.test/a' },
    });
    expect(r.html).toContain('href="https://x.test/a"');
    expect(r.html).toContain('>Ir<');
  });

  it('escapa HTML del input', () => {
    const r = generic({
      subject: 's',
      title: '<b>t</b>',
      body: '<script>x</script>',
    });
    expect(r.html).not.toContain('<script>');
    expect(r.html).toContain('&lt;script&gt;');
  });
});
