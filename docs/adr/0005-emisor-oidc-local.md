# 0005. Emisor OIDC local para desarrollo

**Estado:** aceptada

## Contexto

Los servicios validan tokens de Microsoft Entra ID. Para probar en local se necesitaría un tenant, una aplicación registrada y usuarios con cada rol, lo que impide clonar el repositorio y probarlo en minutos.

## Decisión

El entorno local incluye `mock-oauth2-server`, un emisor OIDC que firma tokens con las mismas claims que Entra ID: `aud`, `scp` (`OT.Create`) y `roles`. El tipo de token se elige con el parámetro `scope` (`admin`, `operador`, `auditor` o cualquier otro valor para Cliente).

Los servicios no cambian: el issuer se sobrescribe con la variable `JWT_ISSUER_URI`. Spring Security descarga las claves públicas del emisor local igual que lo hace con Entra ID.

## Consecuencias

- La autorización por rol y scope se prueba de verdad, sin atajos en el código.
- El frontend sigue usando MSAL contra Entra ID. Probarlo en local con el emisor simulado queda como mejora pendiente.
