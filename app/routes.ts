import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/landing.tsx"),
  route("login", "routes/login.tsx"),
  route("auth/callback", "routes/auth.callback.tsx"),
  route("admin", "routes/admin.tsx"), // Protected
  route("privacidad", "routes/legal.privacy.tsx"),
  route("terminos", "routes/legal.terms.tsx"),
  route("cookies", "routes/legal.cookies.tsx"),
  route(":slug", "routes/store.tsx"), // Public Store
] satisfies RouteConfig;
