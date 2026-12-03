// Entorno local (ng serve): microservicios corriendo en esta máquina (docker compose o IntelliJ).
// La app de Microsoft Entra es la misma que en producción.
export const environment = {
  production: false,
  azure: {
    clientId: '<ENTRA_CLIENT_ID>',
    tenantId: '<ENTRA_TENANT_ID>',
    authority: 'https://login.microsoftonline.com/<ENTRA_TENANT_ID>/v2.0',
    redirectUri: window.location.origin,
    protectedResourceScopes: ['api://<ENTRA_CLIENT_ID>/OT.Create'],
  },
  // ms-bff: única puerta de entrada (enruta a pedidos, catálogo, reportes, auditoría y administración)
  apiBaseUrl: 'http://localhost:8088',
};
