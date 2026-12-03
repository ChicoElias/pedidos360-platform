# 0003. Una base de datos por servicio

**Estado:** aceptada

## Contexto

Si varios servicios leen las mismas tablas, un cambio de esquema obliga a coordinar despliegues y el acoplamiento vuelve a ser el de un monolito.

## Decisión

Cada servicio con estado tiene su propia base: `pedidos360_db`, `catalog_db`, `report_db` y `audit_db`. Ningún servicio consulta la base de otro. La información se comparte por API (`ms-pedidos` → `ms-catalog`) o por eventos (`orders.events` → `ms-report`, `ms-audit`).

En local, las cuatro bases conviven en un mismo servidor PostgreSQL para ahorrar recursos. El aislamiento es lógico y se mantiene igual.

## Consecuencias

- `ms-report` y `ms-audit` mantienen modelos de lectura propios, eventualmente consistentes con `ms-pedidos`.
- No hay transacciones entre servicios. La consistencia entre pedido y stock se resuelve con descuento explícito y reposición al cancelar.
