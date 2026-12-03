<div align="center">

# Pedidos360

**Plataforma de gestión de pedidos orientada a eventos, construida con microservicios Spring Boot.**

Mensajería transaccional con RabbitMQ, streaming de eventos con Kafka, identidad federada con Microsoft Entra ID y despliegue en AWS.

![Java](https://img.shields.io/badge/Java-21-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.5-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![Angular](https://img.shields.io/badge/Angular-22-DD0031?style=flat-square&logo=angular&logoColor=white)
![Apache Kafka](https://img.shields.io/badge/Apache_Kafka-KRaft-231F20?style=flat-square&logo=apachekafka&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-4.2-FF6600?style=flat-square&logo=rabbitmq&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-EC2_·_API_Gateway-232F3E?style=flat-square&logo=amazonwebservices&logoColor=white)

</div>

---

## Contexto

Pedidos360 resuelve el ciclo completo de un pedido: creación, validación de stock, emisión del comprobante, notificación al cliente, analítica en tiempo real y trazabilidad de cada cambio. Cada responsabilidad vive en un servicio independiente con su propia base de datos, y los servicios se comunican por eventos en lugar de llamadas encadenadas.

> Nació como proyecto académico en equipo en Duoc UC (2026). Desde entonces lo evoluciono de forma independiente hacia una plataforma de nivel productivo: entorno local reproducible, documentación de arquitectura, decisiones registradas y mejoras de confiabilidad. El estado evaluado se conserva en el tag [`v1.0.0-academic`](../../tree/v1.0.0-academic).

## Arquitectura

```mermaid
flowchart LR
    user([Usuario]) --> fe[Frontend<br/>Angular + MSAL]
    fe -- JWT --> gw[AWS API Gateway<br/>JWT Authorizer]
    gw --> bff[ms-bff<br/>Spring Cloud Gateway]

    bff --> ped[ms-pedidos]
    bff --> cat[ms-catalog]
    bff --> rep[ms-report]
    bff --> aud[ms-audit]
    bff --> radm[ms-rabbit-admin]
    bff --> kadm[ms-kafka-admin]

    ped -- REST + token relay --> cat

    subgraph RabbitMQ [RabbitMQ · comandos y flujos de negocio]
        ex{{pedidos360.events}}
    end
    ped -- pedido.creado --> ex
    ex --> doc[ms-documentos]
    ex --> noti[ms-notificaciones]
    doc -- documento.generado --> ex
    ex -- documento.generado --> ped

    subgraph Kafka [Kafka · log de eventos]
        t1[(orders.events)]
        t2[(audit.timeline)]
    end
    ped --> t1
    ped --> t2
    t1 --> rep
    t1 --> aud
    t2 --> aud
```

El detalle por niveles (contexto, contenedores y secuencias) está en [docs/architecture.md](docs/architecture.md).

## Servicios

| Servicio | Puerto | Responsabilidad |
|---|---|---|
| `ms-bff` | 8088 | Punto de entrada único. Enruta, aplica CORS y valida el JWT antes de llegar a los servicios |
| `ms-pedidos` | 8080 | Ciclo de vida del pedido y sus transiciones de estado. Publica en RabbitMQ y en Kafka |
| `ms-catalog` | 8087 | Productos y stock, con bloqueo optimista para evitar sobreventa |
| `ms-documentos` | 8081 | Emite el comprobante de cada pedido de forma asíncrona |
| `ms-notificaciones` | 8082 | Notifica al cliente cuando se crea el pedido y cuando se emite su comprobante |
| `ms-report` | 8084 | Modelo de lectura con KPIs de ventas, construido desde `orders.events` |
| `ms-audit` | 8085 | Línea de tiempo auditable: quién hizo qué, cuándo y desde dónde |
| `ms-rabbit-admin` | 8083 | API de operación sobre colas, exchanges, bindings y alertas de RabbitMQ |
| `ms-kafka-admin` | 8086 | API de operación sobre tópicos, configuración y consumer groups de Kafka |

## Decisiones de diseño

| Decisión | Por qué |
|---|---|
| [RabbitMQ y Kafka con roles distintos](docs/adr/0001-rabbitmq-y-kafka.md) | RabbitMQ entrega trabajo a un consumidor con reintentos y DLQ; Kafka conserva el historial para que varios lectores lo reprocesen a su ritmo |
| [BFF como punto de entrada único](docs/adr/0002-bff-punto-de-entrada.md) | Un solo origen para el frontend y validación del token en profundidad: Gateway, BFF y servicio |
| [Una base de datos por servicio](docs/adr/0003-base-de-datos-por-servicio.md) | Cada servicio evoluciona su esquema sin coordinarse con los demás |
| [Kafka en modo KRaft para desarrollo](docs/adr/0004-kafka-kraft-en-local.md) | Un solo contenedor en lugar de tres ZooKeeper y tres brokers |
| [Emisor OIDC local](docs/adr/0005-emisor-oidc-local.md) | Probar roles y scopes reales sin depender de un tenant de Entra ID |

## Confiabilidad

- **Reintentos diferidos y DLQ** en cada cola de RabbitMQ: los errores temporales esperan en `*.retry` y vuelven a la cola; los datos inválidos van directo a `*.dlq`.
- **Productores Kafka idempotentes** con `acks=all`, y tópicos de errores (`*.DLT`) por consumidor.
- **Consumidores cooperativos** (`CooperativeStickyAssignor`) para rebalanceos sin detener todo el grupo.
- **Bloqueo optimista** en el stock del catálogo.
- **Correlación de eventos** con `traceId` y `correlationId` propagados de punta a punta.

## Ejecutar en local

Requisitos: Docker Desktop con al menos 8 GB de RAM asignados. Cada imagen compila su servicio con Maven dentro del build, así que no hace falta instalar Java para levantar el entorno.

```bash
docker compose --profile app up -d --build
```

| Herramienta | URL |
|---|---|
| API (BFF) | http://localhost:8088 |
| Swagger de ms-pedidos | http://localhost:8080/swagger-ui/index.html |
| RabbitMQ Management | http://localhost:15672 |
| Kafka UI | http://localhost:8090 |

Para obtener tokens por rol y probar el flujo completo, sigue [docs/local-development.md](docs/local-development.md).

## Capturas

| Colas de RabbitMQ con retry y DLQ | Tópicos de Kafka |
|---|---|
| ![RabbitMQ](docs/assets/screenshots/rabbitmq-queues.png) | ![Kafka](docs/assets/screenshots/kafka-topics.png) |
| **Eventos de pedidos en `orders.events`** | **API de ms-pedidos** |
| ![Eventos](docs/assets/screenshots/kafka-orders-events.png) | ![Swagger](docs/assets/screenshots/swagger-ms-pedidos.png) |

## Estructura

```
.
├── pedidos360-frontend/        Angular 22 + MSAL
├── pedidos360-bff/             Spring Cloud Gateway
├── pedidos360-backend/         ms-pedidos
├── pedidos360-catalog/         ms-catalog
├── pedidos360-documentos/      ms-documentos
├── pedidos360-notificaciones/  ms-notificaciones
├── pedidos360-report/          ms-report
├── pedidos360-audit/           ms-audit
├── pedidos360-rabbit-admin/    ms-rabbit-admin
├── pedidos360-kafka-admin/     ms-kafka-admin
├── deploy/                     scripts de despliegue en AWS y configuración local
├── rabbitmq/                   políticas de retención del broker
└── docs/                       arquitectura, ADRs y guías
```

## Hoja de ruta

- [x] **v1.0** Entorno local reproducible, documentación de arquitectura y decisiones registradas
- [ ] **v1.1** Outbox transaccional en ms-pedidos y consumidores idempotentes
- [ ] **v1.2** Tests de integración con Testcontainers para RabbitMQ, Kafka y PostgreSQL
- [ ] **v1.3** Trazas distribuidas con OpenTelemetry, métricas con Prometheus y dashboards en Grafana
- [ ] **v2.0** Despliegue en Kubernetes con Helm e imágenes publicadas en GHCR

## Autor

**Elías Delgado Manríquez** · [LinkedIn](https://www.linkedin.com/in/eliasdm7) · [GitHub](https://github.com/ChicoElias)
