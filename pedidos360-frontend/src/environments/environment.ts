export const environment = {
  production: true,
  azure: {
    clientId: '<ENTRA_CLIENT_ID>',
    tenantId: '<ENTRA_TENANT_ID>',
    authority: 'https://login.microsoftonline.com/<ENTRA_TENANT_ID>/v2.0', // /v2.0
    redirectUri: window.location.origin,
    protectedResourceScopes: ['api://<ENTRA_CLIENT_ID>/OT.Create'],
  },
  // API Gateway (valida el JWT) → ms-bff en la EC2-1 → microservicios
  apiBaseUrl: 'https://<API_GATEWAY_ID>.execute-api.<REGION>.amazonaws.com',
};
