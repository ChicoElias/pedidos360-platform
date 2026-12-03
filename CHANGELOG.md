# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). El proyecto usa [versionado semántico](https://semver.org/lang/es/).

## [1.0.0] - 2026-12-03

### Agregado
- Entorno local completo con un solo `docker compose`: los 9 microservicios, RabbitMQ, Kafka en modo KRaft, Kafka UI y PostgreSQL con una base por servicio.
- Emisor OIDC local con tokens por rol (Admin, Operador, Auditor, Cliente) para probar la autorización sin un tenant de Entra ID.
- Documentación de arquitectura con diagramas de contexto, contenedores y secuencia.
- Registro de decisiones de arquitectura (ADR 0001 a 0005).
- Guía de desarrollo local con el flujo completo verificado.
- CI con GitHub Actions: compilación y pruebas de cada servicio, build del frontend y validación del compose.
- Dependabot para Maven, npm y GitHub Actions.

### Cambiado
- El issuer JWT, el client ID y los orígenes CORS se configuran por variables de entorno.
- El script de tópicos acepta el factor de replicación por variable, para usarlo en local y en AWS.
- El despliegue a AWS pasa a ejecutarse de forma manual.

### Corregido
- Swagger de ms-pedidos: springdoc 2.5.0 era incompatible con Spring Boot 3.5 y `/v3/api-docs` respondía 401.

## [1.0.0-academic] - 2026-11-24

Estado evaluado del proyecto académico desarrollado en equipo en Duoc UC.

[1.0.0]: ../../compare/v1.0.0-academic...v1.0.0
[1.0.0-academic]: ../../tree/v1.0.0-academic
