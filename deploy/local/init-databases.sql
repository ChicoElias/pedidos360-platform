-- Entorno local: un solo servidor PostgreSQL con una base por microservicio.
-- Ningún servicio lee las tablas de otro (database-per-service).
-- pedidos360_db la crea la imagen a partir de POSTGRES_DB.
CREATE DATABASE catalog_db;
CREATE DATABASE report_db;
CREATE DATABASE audit_db;
