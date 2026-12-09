/**
 * Dev environment (`npm start`).
 * apiUrl stays RELATIVE: the dev proxy (proxy.conf.json) forwards /api
 * to http://localhost:4000. Do not put a full URL here in dev.
 */
export const environment = {
  production: false,
  /** Base for every backend call, e.g. `${apiUrl}/bookings`. */
  apiUrl: "/api",
};
