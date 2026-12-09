/**
 * Production environment — swapped in automatically by `npm run build`
 * (angular.json -> build.configurations.production.fileReplacements).
 *
 * Backend deployed on Render: the frontend is served from a different
 * origin, so every API call must use the ABSOLUTE backend URL.
 * Keep the trailing "/api" — all endpoints live under it.
 */
export const environment = {
  production: true,
  apiUrl: "https://divyaseva-backend.onrender.com/api",
};
