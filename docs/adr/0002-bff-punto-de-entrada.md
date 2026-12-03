# 0002. BFF como punto de entrada único

**Estado:** aceptada

## Contexto

El frontend consume seis servicios con API. Exponerlos por separado obliga al navegador a conocer cada dirección, multiplica la configuración de CORS y deja la validación del token repartida.

## Decisión

`ms-bff`, construido con Spring Cloud Gateway, es el único servicio expuesto al frontend. Enruta por prefijo (`/api/pedidos`, `/api/catalog`, `/api/report`, `/api/audit`, `/api/admin`, `/api/kafka-admin`), centraliza CORS y valida el JWT.

La validación del token ocurre en tres capas: AWS API Gateway (issuer y audience), el BFF y cada servicio, que además aplica la autorización por rol y scope con `@PreAuthorize`.

## Consecuencias

- Un servicio comprometido o mal configurado no queda expuesto sin validación: ninguna capa confía en la anterior.
- El BFF es un punto único de falla; en producción debe correr con más de una réplica.
