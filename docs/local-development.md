# Desarrollo local

## Levantar el entorno

```bash
docker compose --profile app up -d --build
docker compose ps
```

El primer build tarda unos minutos porque cada imagen descarga sus dependencias de Maven. Los servicios quedan listos cuando `/actuator/health` responde `UP`:

```bash
for p in 8081 8082 8083 8084 8085 8086 8087 8088; do
  printf "%s " $p; curl -s localhost:$p/actuator/health; echo
done
```

Para trabajar un servicio desde el IDE, levanta solo la infraestructura (`docker compose up -d`), detén el contenedor del servicio y córrelo con `JWT_ISSUER_URI=http://localhost:8089/entra`.

## Obtener un token

El emisor OIDC local (`oauth-mock`) entrega tokens firmados con las mismas claims que Microsoft Entra ID. El rol se elige con el parámetro `scope`:

| `scope` | Rol | Puede |
|---|---|---|
| `admin` | Admin | Administrar catálogo, colas y tópicos |
| `operador` | Operador | Crear pedidos y avanzar sus estados |
| `auditor` | Auditor | Consultar la auditoría |
| cualquier otro | Cliente | Crear y cancelar sus propios pedidos |

El token debe pedirse desde la red de Docker para que su `iss` coincida con el que validan los servicios (`http://oauth-mock:8080/entra`):

```bash
token() {
  docker run --rm --network pedidos360_default curlimages/curl:8.11.1 -s \
    -X POST http://oauth-mock:8080/entra/token \
    -d "grant_type=client_credentials&client_id=demo&client_secret=demo&scope=$1" \
  | grep -o '"access_token" *: *"[^"]*"' | cut -d'"' -f4
}

ADMIN=$(token admin)
CLIENTE=$(token cliente)
```

## Recorrer el flujo completo

```bash
# 1. Catálogo
curl -s -H "Authorization: Bearer $CLIENTE" localhost:8088/api/catalog/products

# 2. Crear un pedido
curl -s -X POST localhost:8088/api/pedidos \
  -H "Authorization: Bearer $CLIENTE" -H "Content-Type: application/json" \
  -d '{"items":[{"productoId":5,"cantidad":2},{"productoId":6,"cantidad":1}]}'

# 3. El comprobante aparece en el pedido unos milisegundos después (RabbitMQ → ms-documentos)
curl -s -H "Authorization: Bearer $CLIENTE" localhost:8088/api/pedidos

# 4. KPIs construidos desde Kafka
curl -s -H "Authorization: Bearer $ADMIN" localhost:8088/api/report/kpis

# 5. Trazabilidad del pedido 1
curl -s -H "Authorization: Bearer $ADMIN" localhost:8088/api/audit/pedidos/1

# 6. Un Admin no compra: la API responde 403
curl -s -o /dev/null -w "%{http_code}\n" -X POST localhost:8088/api/pedidos \
  -H "Authorization: Bearer $ADMIN" -H "Content-Type: application/json" \
  -d '{"items":[{"productoId":5,"cantidad":1}]}'
```

Los eventos se pueden seguir en Kafka UI (http://localhost:8090, tópico `orders.events`) y en RabbitMQ Management (http://localhost:15672, usuario y clave `pedidos360`).

## Detener

```bash
docker compose --profile app down      # conserva los datos
docker compose --profile app down -v   # borra también los volúmenes
```
