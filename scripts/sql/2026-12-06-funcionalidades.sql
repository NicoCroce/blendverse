-- Funcionalidades por empresa y excepciones por empleado.
--
-- Correr ANTES de desplegar el código que las usa: sin estas tablas falla la
-- consulta de permisos de cualquier usuario cuyo permiso dependa de una funcionalidad.
-- Se puede volver a correr: no duplica tablas ni pisa datos cargados.
-- No inserta funcionalidades: cada proyecto agrega las suyas (códigos en
-- FEATURE_CODES) con INSERT en Funcionalidades y Propietarios_funcionalidades.

CREATE TABLE IF NOT EXISTS Funcionalidades (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(50) NOT NULL,
  denominacion VARCHAR(100) NOT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deletedAt DATETIME DEFAULT NULL,
  UNIQUE KEY uq_funcionalidades_codigo (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS Propietarios_funcionalidades (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  id_propietario BIGINT NOT NULL,
  id_funcionalidad BIGINT NOT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deletedAt DATETIME DEFAULT NULL,
  UNIQUE KEY uq_propietario_funcionalidad (id_propietario, id_funcionalidad),
  CONSTRAINT fk_pf_propietario FOREIGN KEY (id_propietario) REFERENCES sis_propietarios (id),
  CONSTRAINT fk_pf_funcionalidad FOREIGN KEY (id_funcionalidad) REFERENCES Funcionalidades (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS Usuarios_funcionalidades (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  id_usuario BIGINT NOT NULL,
  id_propietario_funcionalidad BIGINT NOT NULL,
  habilitado TINYINT(1) NOT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deletedAt DATETIME DEFAULT NULL,
  UNIQUE KEY uq_usuario_funcionalidad (id_usuario, id_propietario_funcionalidad),
  CONSTRAINT fk_uf_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios (id),
  CONSTRAINT fk_uf_propietario_funcionalidad FOREIGN KEY (id_propietario_funcionalidad)
    REFERENCES Propietarios_funcionalidades (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
