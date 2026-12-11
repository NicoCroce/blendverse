---
name: blendverse-sql
description: Cambios de base de datos en Blendverse (scripts en scripts/sql, SQL idempotente para MySQL, tablas multi-tenant, orden respecto del deploy). Usar cuando una funcionalidad agrega o cambia tablas, columnas, índices o datos de catálogo.
---

# Cambios de base de datos

No hay migraciones automáticas. Cada cambio es un script que el equipo corre a mano. **Claude nunca ejecuta SQL contra una base real**: escribe el script y lo informa en el reporte.

## Dónde y cómo se nombra

`scripts/sql/AAAA-MM-DD-tema.sql`, con la fecha del día en que se escribe. Un script por cambio funcional. Un script ya mergeado no se edita: se agrega otro.

Referencia real: `scripts/sql/2026-12-06-funcionalidades.sql`.

## Encabezado obligatorio

Un comentario al principio que diga:

1. Qué crea o cambia.
2. Cuándo se corre: antes o después de desplegar el código que lo usa, y qué falla si se invierte el orden.
3. Que se puede volver a correr sin duplicar ni pisar datos.

## Idempotencia (MySQL)

El script se tiene que poder correr dos veces sin error y sin cambiar el resultado.

- Tablas: `CREATE TABLE IF NOT EXISTS`.
- Columnas e índices: MySQL no acepta `ADD COLUMN IF NOT EXISTS`. Consultar `information_schema` y ejecutar el `ALTER` solo si falta:

```sql
SET @existe := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'articulos' AND COLUMN_NAME = 'codigo_barra'
);
SET @sql := IF(@existe = 0,
  'ALTER TABLE articulos ADD COLUMN codigo_barra VARCHAR(50) NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
```

- Datos de catálogo: `INSERT ... SELECT ... WHERE NOT EXISTS (...)`, o `INSERT IGNORE` si hay una clave única que lo respalde.

## Convenciones de tablas

Las que usa el script de referencia:

- `id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY`.
- Tabla con datos de empresa: `id_propietario BIGINT NOT NULL` con clave foránea a `sis_propietarios (id)`. Sin esa columna, el repositorio no puede filtrar por empresa (ver multi-tenant en `.claude/rules/server.md`). Una tabla hija puede no tenerla si siempre se filtra por su padre.
- `createdAt`, `updatedAt` y `deletedAt` cuando el modelo usa timestamps y borrado lógico.
- Claves únicas con prefijo `uq_` y foráneas con prefijo `fk_`.
- `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`.
- El nombre de la tabla y de cada columna coincide exacto con `tableName` y `field` del modelo Sequelize.

## Lo que no va

- Nada destructivo (`DROP`, `TRUNCATE`, `DELETE` o `UPDATE` sin `WHERE`, quitar columnas) sin aprobación explícita del usuario. Si se aprueba, va en un script separado y el encabezado dice que no se puede deshacer.
- Datos de un producto en la rama `macrosistemas`: acá solo estructura genérica.
- Credenciales, datos reales de clientes o ids de empresas concretas.

## En el plan y en el reporte

- El script es una fila del plan de estructura (`crear`, sin capa).
- El modelo Sequelize y el script se escriben en la misma tarea para que no se desfasen.
- El reporte final lista cada script y si se corre antes o después del deploy.
