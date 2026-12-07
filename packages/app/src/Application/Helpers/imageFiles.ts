/** Verifica si un archivo cumple un atributo `accept` (ej. 'image/*', 'image/png,.jpg'). */
export const matchesAccept = (file: File, accept: string): boolean => {
  const rules = accept
    .split(',')
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return true;
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
};

/** Devuelve el mensaje de error de validación de un archivo, o null si es válido. */
export const getImageFileError = (
  file: File,
  { accept, maxSizeMb }: { accept: string; maxSizeMb: number },
): string | null => {
  if (!matchesAccept(file, accept)) {
    return `"${file.name}": tipo de archivo no permitido`;
  }
  if (file.size > maxSizeMb * 1024 * 1024) {
    return `"${file.name}": supera el tamaño máximo de ${maxSizeMb}MB`;
  }
  return null;
};
