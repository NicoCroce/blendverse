// Utilidades del generador: nombres, campos y registro en archivos globales.
import { writeFileSync } from 'node:fs';

export const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
export const upperSnake = (s) =>
  s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase();
export const kebab = (s) =>
  s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

const PASCAL = /^[A-Z][A-Za-z0-9]*$/;
const COLUMN = /^[a-z][a-z0-9_]*$/;

/**
 * Tipos de campo soportados. `ts` es el tipo en la entidad, `zod` la
 * validación del server, `form` la validación del formulario del app y
 * `sequelize` el tipo de columna.
 */
export const FIELD_TYPES = {
  string: {
    ts: 'string',
    zod: "z.string().min(1, 'Requerido')",
    zodOptional: 'z.string()',
    form: "z.string().min(1, 'Requerido')",
    formOptional: 'z.string()',
    sequelize: 'DataTypes.STRING(255)',
    formDefault: "''",
    input: 'text',
  },
  text: {
    ts: 'string',
    zod: "z.string().min(1, 'Requerido')",
    zodOptional: 'z.string()',
    form: "z.string().min(1, 'Requerido')",
    formOptional: 'z.string()',
    sequelize: 'DataTypes.TEXT',
    formDefault: "''",
    input: 'text',
  },
  int: {
    ts: 'number',
    zod: 'z.number().int()',
    zodOptional: 'z.number().int()',
    // El formulario trabaja con strings (inputs HTML); se convierte al enviar.
    form: "z.string().min(1, 'Requerido').refine((v) => Number.isInteger(Number(v)), 'Número entero')",
    formOptional:
      "z.string().refine((v) => v === '' || Number.isInteger(Number(v)), 'Número entero')",
    sequelize: 'DataTypes.INTEGER',
    formDefault: "''",
    numeric: true,
    input: 'number',
  },
  decimal: {
    ts: 'number',
    zod: 'z.number()',
    zodOptional: 'z.number()',
    form: "z.string().min(1, 'Requerido').refine((v) => !Number.isNaN(Number(v)), 'Número inválido')",
    formOptional:
      "z.string().refine((v) => !Number.isNaN(Number(v)), 'Número inválido')",
    sequelize: 'DataTypes.DECIMAL(12, 2)',
    formDefault: "''",
    numeric: true,
    input: 'number',
    // MySQL devuelve DECIMAL como string: el repositorio lo convierte.
    fromDb: (expr) => `Number(${expr})`,
  },
  boolean: {
    ts: 'boolean',
    zod: 'z.boolean()',
    zodOptional: 'z.boolean()',
    form: 'z.boolean()',
    formOptional: 'z.boolean()',
    sequelize: 'DataTypes.BOOLEAN',
    formDefault: 'false',
    input: 'checkbox',
  },
  date: {
    ts: 'Date',
    zod: 'z.coerce.date()',
    zodOptional: 'z.coerce.date()',
    form: "z.string().min(1, 'Requerido')",
    formOptional: 'z.string()',
    sequelize: 'DataTypes.DATE',
    formDefault: "''",
    input: 'date',
  },
};

/** Parsea `nombre:string,precio:decimal,descripcion:text?`. */
export const parseFields = (raw) => {
  if (!raw)
    throw new Error('Falta --fields (ej. "nombre:string,activo:boolean").');
  const fields = raw.split(',').map((part) => {
    const [rawName, rawType = 'string'] = part.trim().split(':');
    const optional = rawType.endsWith('?');
    const type = rawType.replace('?', '');
    if (!COLUMN.test(rawName))
      throw new Error(
        `Campo inválido "${rawName}": usar el nombre de la columna en snake_case (ej. fecha_alta).`,
      );
    if (['id', 'id_propietario'].includes(rawName))
      throw new Error(
        `"${rawName}" lo agrega el generador: no incluirlo en --fields.`,
      );
    if (!FIELD_TYPES[type])
      throw new Error(
        `Tipo inválido "${type}" en "${rawName}". Tipos: ${Object.keys(FIELD_TYPES).join(', ')}.`,
      );
    return { name: rawName, type, optional, ...FIELD_TYPES[type] };
  });
  const names = fields.map((f) => f.name);
  const dup = names.find((n, i) => names.indexOf(n) !== i);
  if (dup) throw new Error(`Campo repetido: ${dup}.`);
  return fields;
};

/** Contexto de nombres a partir de los argumentos. */
export const buildContext = ({ domain, entity, table, fields, label }) => {
  if (!PASCAL.test(domain ?? ''))
    throw new Error('El dominio va en PascalCase y plural (ej. Articles).');
  if (!PASCAL.test(entity ?? ''))
    throw new Error('Falta --entity en PascalCase y singular (ej. Article).');
  if (!COLUMN.test(table ?? ''))
    throw new Error('Falta --table con el nombre de la tabla (ej. articulos).');
  if (domain === entity)
    throw new Error(
      'El dominio (plural) y la entidad (singular) deben ser distintos.',
    );

  const parsed = parseFields(fields);
  const searchField = parsed.find(
    (f) => f.type === 'string' || f.type === 'text',
  );

  return {
    Domain: domain, // Articles
    domain: lowerFirst(domain), // articles
    Entity: entity, // Article
    entity: lowerFirst(entity), // article
    DOMAIN: upperSnake(domain), // ARTICLES
    kebab: kebab(domain), // articles
    table,
    label: label ?? domain, // Título visible en el app
    fields: parsed,
    searchField, // primer campo de texto, usado para el filtro `search`
  };
};

/**
 * Inserta líneas antes de la línea que contiene el marcador `@gen:<name>`
 * (`// @gen:imports` en TS, `{/* @gen:menu *\/}` en JSX). Falla si el marcador
 * no existe o aparece más de una vez: el registro es determinístico.
 */
export const insertBeforeAnchor = (content, label, anchor, lines) => {
  const marker = `@gen:${anchor} `;
  const count = content.split(marker).length - 1;
  if (count !== 1)
    throw new Error(
      `${label} debe tener exactamente un marcador "${marker.trim()}" (tiene ${count}).`,
    );
  const idx = content.indexOf(marker);
  const lineStart = content.lastIndexOf('\n', idx) + 1;
  const indent = content.slice(lineStart, idx).match(/^\s*/)[0];
  const block = lines.map((l) => `${indent}${l}\n`).join('');
  return content.slice(0, lineStart) + block + content.slice(lineStart);
};

export const writeAll = (files) => {
  for (const { filePath, content } of files) writeFileSync(filePath, content);
};
