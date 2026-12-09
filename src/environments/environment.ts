/**
 * Dev environment (`npm start`).
 * apiUrl stays RELATIVE: the dev proxy (proxy.conf.json) forwards /api
 * to http://localhost:4000. Do not put a full URL here in dev.
 */
export const environment = {
   production: true,
  apiUrl: "https://divyaseva-backend.onrender.com/api",
};
