# 0001. RabbitMQ y Kafka con roles distintos

**Estado:** aceptada

## Contexto

Al crear un pedido ocurren dos tipos de trabajo asíncrono:

1. **Tareas que alguien debe completar una vez**: emitir el comprobante y avisar al cliente. Si fallan, hay que reintentarlas y, si no se recuperan, dejarlas a la vista de un operador.
2. **Hechos que varios lectores necesitan conocer**: reportería y auditoría. Cada lector avanza a su ritmo, y debe poder reconstruir su estado desde el historial si se agrega un lector nuevo o se corrige un error.

## Decisión

- **RabbitMQ** para las tareas: exchange `topic` (`pedidos360.events`), una cola por consumidor, colas `.retry` con TTL para errores temporales y `.dlq` para los irrecuperables.
- **Kafka** para los hechos: `orders.events` con los cambios del pedido (key = id del pedido, lo que garantiza orden por pedido) y `audit.timeline` compactado para la trazabilidad.

## Alternativas consideradas

| Alternativa | Por qué se descartó |
|---|---|
| Solo RabbitMQ | Un mensaje consumido desaparece: un lector nuevo no puede reconstruir la historia |
| Solo Kafka | Los reintentos por mensaje y la DLQ por consumidor requieren más código propio; RabbitMQ los resuelve con configuración |

## Consecuencias

- Hay que operar dos brokers. Se mitiga con `ms-rabbit-admin` y `ms-kafka-admin`, que exponen la operación por API.
- `ms-pedidos` publica en ambos brokers dentro de la misma operación. Hoy la publicación ocurre después de guardar, por lo que una caída entre ambos pasos puede perder un evento. Se resolverá con el patrón Outbox (hoja de ruta v1.1).
