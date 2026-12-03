# 0004. Kafka en modo KRaft para desarrollo

**Estado:** aceptada

## Contexto

El despliegue en AWS usa tres nodos ZooKeeper y tres brokers para tolerar la caída de un broker sin perder eventos (RF 3, `min.insync.replicas=2`). Replicar eso en un notebook consume demasiada memoria y alarga el arranque.

## Decisión

El entorno local usa un solo contenedor de Apache Kafka en modo KRaft, donde el mismo nodo cumple el rol de broker y de controlador. El script de tópicos recibe el factor de replicación por variable (`REPLICATION_FACTOR`, `MIN_INSYNC_REPLICAS`), así que el mismo script sirve en ambos entornos.

## Consecuencias

- El entorno local no prueba la tolerancia a fallos de brokers; eso se valida en el entorno de AWS.
- KRaft es el modo por defecto desde Kafka 4.0, donde ZooKeeper dejó de estar soportado. Migrar el entorno de AWS a KRaft queda como trabajo futuro.
