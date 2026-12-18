// Detector de roturas de UI. Se pega entero en la página (Claude in Chrome →
// javascript_tool) en cada ancho de la review, con la pantalla ya cargada y
// scrolleada de arriba abajo una vez (para que monten los Reveal).
// Devuelve una lista; vacía = no encontró nada. Cada hallazgo es P1.
(() => {
  const out = [];
  const vw = document.documentElement.clientWidth;
  const label = (el) => {
    const t = (el.innerText || el.getAttribute('aria-label') || '')
      .trim()
      .replace(/\s+/g, ' ');
    return `${el.tagName.toLowerCase()} "${t.slice(0, 60)}"`;
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return (
      r.width > 0 &&
      r.height > 0 &&
      s.visibility !== 'hidden' &&
      s.display !== 'none' &&
      +s.opacity !== 0
    );
  };

  // 1. Scroll horizontal de la página.
  if (document.documentElement.scrollWidth > vw + 1) {
    out.push({
      tipo: 'scroll horizontal',
      detalle: `${document.documentElement.scrollWidth}px > ${vw}px`,
    });
  }

  const all = [...document.body.querySelectorAll('*')].filter(visible);

  for (const el of all) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const lh = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.2;
    const radius = parseFloat(s.borderTopLeftRadius) || 0;
    const hasText = [...el.childNodes].some(
      (n) => n.nodeType === 3 && n.textContent.trim(),
    );

    // 3. Texto que se sale de su caja sin ellipsis (cortado o desbordado).
    if (
      hasText &&
      el.scrollWidth > el.clientWidth + 1 &&
      s.overflowX !== 'visible' &&
      s.textOverflow !== 'ellipsis'
    ) {
      out.push({ tipo: 'texto cortado sin ellipsis', detalle: label(el) });
    }

    // 4. Algo que se sale de la ventana.
    if (r.right > vw + 1 && s.position !== 'fixed' && hasText) {
      out.push({
        tipo: 'fuera de la ventana',
        detalle: `${label(el)} (right ${Math.round(r.right)}px)`,
      });
    }

    // 5. Palabra por línea: bloque de texto angosto con muchas líneas cortas.
    if (
      hasText &&
      el.innerText &&
      r.width < 90 &&
      r.height > lh * 3.5 &&
      el.innerText.trim().split(/\s+/).length >= 3
    ) {
      out.push({
        tipo: 'columna aplastada (palabra por línea)',
        detalle: `${label(el)} (${Math.round(r.width)}px)`,
      });
    }
  }

  // 2. Píldora partida (Kicker, chip, badge): un texto que ocupa 2+ líneas dentro de una caja
  // decorada con radio "full". Se cuentan las líneas del texto (no la altura de la caja: un
  // atajo con ícono arriba y texto abajo es alto a propósito y no está roto).
  const lineCount = (node) => {
    const rg = document.createRange();
    rg.selectNodeContents(node);
    return new Set(
      [...rg.getClientRects()]
        .filter((q) => q.width > 1)
        .map((q) => Math.round(q.top)),
    ).size;
  };
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: (t) =>
        t.textContent.trim()
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_SKIP,
    },
  );
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const el = t.parentElement;
    if (!el || !visible(el) || lineCount(t) < 2) continue;
    for (let a = el, i = 0; a && i < 4; a = a.parentElement, i++) {
      const s = getComputedStyle(a);
      const r = a.getBoundingClientRect();
      const rad = parseFloat(s.borderTopLeftRadius) || 0;
      const deco =
        s.borderTopWidth !== '0px' ||
        s.boxShadow !== 'none' ||
        s.backgroundColor !== 'rgba(0, 0, 0, 0)';
      if (deco && (rad >= 500 || (rad >= 12 && rad >= r.height / 2 - 1))) {
        out.push({
          tipo: 'píldora en 2+ líneas',
          detalle: `"${t.textContent.trim().slice(0, 60)}"`,
        });
        break;
      }
    }
  }

  // 6. Textos hermanos que se pisan.
  const texts = all.filter((el) =>
    [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()),
  );
  for (let i = 0; i < texts.length; i++) {
    const a = texts[i].getBoundingClientRect();
    for (let j = i + 1; j < texts.length; j++) {
      const b = texts[j];
      if (
        texts[i].contains(b) ||
        b.contains(texts[i]) ||
        texts[i].parentElement !== b.parentElement
      )
        continue;
      const c = b.getBoundingClientRect();
      const ox = Math.min(a.right, c.right) - Math.max(a.left, c.left);
      const oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
      if (ox > 4 && oy > 4)
        out.push({
          tipo: 'textos superpuestos',
          detalle: `${label(texts[i])} ↔ ${label(b)}`,
        });
    }
  }

  // 7. Imágenes rotas visibles.
  for (const img of document.images) {
    if (visible(img) && img.complete && img.naturalWidth === 0)
      out.push({ tipo: 'imagen rota', detalle: img.src.slice(0, 120) });
  }

  // 8. Claves de i18n crudas o valores basura.
  const body = document.body.innerText;
  for (const m of body.matchAll(/\b(undefined|NaN|null|\[object Object\])\b/g))
    out.push({ tipo: 'valor basura', detalle: m[0] });

  const seen = new Set();
  return out.filter((o) => {
    const k = o.tipo + o.detalle;
    return seen.has(k) ? false : seen.add(k);
  });
})();
