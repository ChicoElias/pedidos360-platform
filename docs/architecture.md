# Arquitectura

La documentación sigue el modelo C4: primero el sistema en su entorno, luego los contenedores que lo componen y por último los flujos principales.

## 1. Contexto

```mermaid
flowchart TB
    cliente([Cliente<br/>crea y sigue sus pedidos])
    operador([Operador<br/>gestiona estados y stock])
    admin([Administrador<br/>catálogo y operación])
    auditor([Auditor<br/>revisa la trazabilidad])

    sistema[[Pedidos360]]
    entra[(Microsoft Entra ID<br/>identidad y roles)]
    correo[(Servicio de correo)]

    cliente --> sistema
    operador --> sistema
    admin --> sistema
    auditor --> sistema
    sistema -- valida tokens --> entra
    sistema -- notifica --> correo
```

Los roles vienen como App Roles de Entra ID (claim `roles`) y el permiso de operar en nombre del usuario como scope delegado (claim `scp`, `OT.Create`). Un usuario sin rol asignado se trata como Cliente.

## 2. Contenedores

```mermaid
flowchart LR
    subgraph Borde
        fe[Frontend Angular]
        gw[AWS API Gateway]
        bff[ms-bff]
    end

    subgraph Dominio
        ped[ms-pedidos]
        cat[ms-catalog]
        doc[ms-documentos]
        noti[ms-notificaciones]
    end

    subgraph Analítica
        rep[ms-report]
        aud[ms-audit]
    end

    subgraph Operación
        radm[ms-rabbit-admin]
        kadm[ms-kafka-admin]
    end

    subgraph Infraestructura
        rmq{{RabbitMQ}}
        kfk[(Kafka)]
        pg[(PostgreSQL<br/>una base por servicio)]
    end

    fe --> gw --> bff
    bff --> ped & cat & rep & aud & radm & kadm
    ped --> cat
    ped <--> rmq
    doc <--> rmq
    rmq --> noti
    ped --> kfk
    kfk --> rep & aud
    radm -. API de administración .-> rmq
    kadm -. AdminClient .-> kfk
    ped & cat & rep & aud --> pg
```

| Capa | Qué resuelve |
|---|---|
| Borde | Autenticación, enrutamiento y un único origen para el navegador |
| Dominio | Reglas de negocio del pedido, el stock y los documentos asociados |
| Analítica | Modelos de lectura derivados de eventos, sin consultar las bases de dominio |
| Operación | Inspección y mantenimiento de los brokers sin entrar a sus consolas |

## 3. Flujos

### Creación de un pedido

```mermaid
sequenceDiagram
    autonumber
    actor C as Cliente
    participant B as ms-bff
    participant P as ms-pedidos
    participant K as ms-catalog
    participant R as RabbitMQ
    participant D as ms-documentos
    participant N as ms-notificaciones
    participant F as Kafka

    C->>B: POST /api/pedidos (JWT)
    B->>P: reenvía con el mismo token
    P->>K: precios y stock (token relay)
    K-->>P: productos
    P->>P: guarda el pedido en estado CREADO
    P-)R: pedido.creado
    P-)F: OrderCreated → orders.events
    P-)F: entrada de auditoría → audit.timeline
    P-->>C: 201 Created
    R-)D: pedido.creado
    D-)R: documento.generado (BOL-xxxxxxxx)
    R-)P: documento.generado → asocia el comprobante
    R-)N: pedido.creado y documento.generado → correo al cliente
```

El cliente recibe la respuesta sin esperar el comprobante. El comprobante aparece en el pedido apenas `ms-documentos` lo emite.

### Error en un consumidor de RabbitMQ

```mermaid
flowchart LR
    q[cola principal] -- error temporal --> rx{{pedidos360.retry}}
    rx --> retry[cola .retry<br/>espera 5 s]
    retry -- vence el TTL --> q
    q -- agota los reintentos<br/>o dato inválido --> dlx{{pedidos360.dlx}}
    dlx --> dlq[cola .dlq<br/>retención 24 h]
```

El servicio distingue dos tipos de falla. Un error temporal se republica en `pedidos360.retry`, espera en la cola `.retry` y vuelve a la cola principal al vencer el TTL. Un dato inválido, o un mensaje que agotó sus reintentos, se rechaza y llega a la `.dlq` a través de `pedidos360.dlx`, donde queda disponible para revisión desde `ms-rabbit-admin`.

### Error en un consumidor de Kafka

Los consumidores de `ms-report` y `ms-audit` envían los eventos que no pueden procesar a un tópico `*.DLT` propio (`orders.events.report.DLT`, `orders.events.audit.DLT`, `audit.timeline.audit.DLT`). El offset avanza y el resto del flujo sigue.

## 4. Tópicos y colas

| Kafka | Particiones | Retención | Consumidores |
|---|---|---|---|
| `orders.events` | 3 | 7 días | ms-report, ms-audit |
| `audit.timeline` | 3 | 30 días, compactado | ms-audit |
| `*.DLT` | 3 | 14 días | revisión manual |

| RabbitMQ | Routing key | Consumidor |
|---|---|---|
| `documentos.pedido-creado.q` | `pedido.creado` | ms-documentos |
| `notificaciones.pedido-creado.q` | `pedido.creado` | ms-notificaciones |
| `notificaciones.documento-generado.q` | `documento.generado` | ms-notificaciones |
| `pedidos.documento-generado.q` | `documento.generado` | ms-pedidos |

## 5. Despliegue

| Entorno | Topología |
|---|---|
| Local | Un `docker compose` con todo el stack, Kafka en un nodo KRaft y un emisor OIDC simulado |
| AWS | Tres instancias EC2 en la misma VPC: aplicaciones y frontend, mensajería (RabbitMQ en clúster de 2 nodos) y streaming (Kafka con 3 brokers, RF 3 y `min.insync.replicas=2`). AWS API Gateway valida el JWT antes del BFF |
