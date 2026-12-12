# final-project

## Stack

- **API**: Express 5 + Drizzle ORM + Neon Postgres + JWT + bcryptjs + Cloudinary + multer
- **Web**: React 19 + Vite 8 + RTK Query + Bootstrap 5 CDN + react‑toastify + react‑hook-form/zod
- **Mobile**: Expo SDK 58 + React Native 0.88 + React Navigation + react‑native‑paper + SecureStore + AsyncStorage

## Conventions

- **Environment**: All required values (`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_API_VERSION`, `EXPO_PUBLIC_REQUEST_TIMEOUT`, `DATABASE_URL`, `JWT_SECRET`, `ADMIN_*`, `CLOUDINARY_*`) must be present in the corresponding `.env` file. Missing required vars cause the process to exit early with a clear error message.
- **Rate limiting**: In‑memory fixed‑window limiter (15 min window, 1000 requests global). Per‑route limits can be added via the `rateLimit` middleware.
- **Security headers**: `security.middleware.js` sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Resource-Policy`, and (prod) `Strict‑Transport‑Security`.
- **Auth**:
  - Admin: JWT 1 h, cookie `token` httpOnly, tokenVersion increment on login/logout → invalidates stale tokens.
  - Customer: JWT 7 d, cookie `customer_token`, tokenVersion increment on login/logout.
  - Both guards verify `tokenVersion` against the DB row; a mismatch returns 401.
- **Input validation**: Use `api/utils/validation.js` helpers (`asTrimmedString`, `isEmail`, `isMobile`, `isGender`, `parsePositiveInt`, …). Whitelist fields on admin/product routes; DB unique constraints enforce SKU uniqueness.
- **Audit logging**: `api/utils/audit.js` writes an `audit_log` entry after every admin mutation (product add/update, user status change, order status change).
- **Pagination**: `parsePagination` utility (page ≥ 1, limit ≤ 100). All list endpoints use it.
- **Body size**: `express.json({ limit: "1mb" })` + `express.urlencoded({ extended: false, limit: "1mb" })`.
- **CORS**: Origins whitelisted from `FRONTEND_URL`/`FRONTEND_LOCAL_URL`/`FRONTEND_LIVE_URL`. Credentials true, methods `GET POST PUT PATCH DELETE OPTIONS`, allowed headers `Content-Type Authorization`.

## Common commands (run from repo root)

```bash
# API
cd api
npm run seed          # insert 50 products (or re‑run, uses onConflictDoNothing)
npm run dev           # nodemon – starts server on port 5000
npm test              # run any test suite (if present)

# Web
cd web
npm run dev           # Vite dev server (http://localhost:5173)
npm run build         # production build
npm run lint          # ESLint

# Mobile
cd mobile
npx expo start        # start Expo dev server
npx expo lint         # lint
npx expo-doctor       # diagnose config/issues
npx expo install <pkg>   # install Expo‑compatible packages

# Opcnode (agent orchestration)
# After editing .opencode/opencode.json or adding .opencode/agent/*.md, quit and restart this opencode session for changes to take effect.
```

## File‑ownership (who should touch what)

- `api/models/*.js` – schema definitions; edit when adding/removing columns.
- `api/controller/*.js` – business logic; edit for new endpoints or validation.
- `api/middleware/*.js` – cross‑cutting concerns (auth, security, rate‑limit).
- `api/routes/*.route.js` – URL dispatch; add new routes here.
- `web/src/redux/services/admin.service.js` – RTK Query admin API; add `readDashboard` etc.
- `web/src/pages/admin-dashboard/AdminDashboard.jsx` – dashboard UI.
- `mobile/src/config/env.js` / `mobile/src/config/index.js` – central env; add/remove env vars here.
- `mobile/src/screens/*` – mobile screens; add login/register/order history screens.
- `.opencode/opencode.json` / `AGENTS.md` – project‑wide agent config; edit to register new sub‑agents or skills.

## Adding a new sub‑agent

1. Create a markdown file under `.opencode/agent/<name>.md` with at least:
   - `description`: short purpose
   - `mode`: `subagent`
   - `color`: optional
2. Add the agent name to `opencode.json` under `agents`.
3. Restart the opencode process for the new agent to be discovered.
