# ERP frontend

React and Vite client for [ERP backend](https://github.com/githimansh/erp-backend).

1. Install Node 22.12+ and run `npm ci`.
2. Run `npm run dev` for local development with the API at `http://localhost:8080/api/v1.0`. Copy `.env.example` to `.env.local` to override it.
3. Set `VITE_API_BASE_URL` before `npm run build`. Use the full HTTPS API URL for Pages. Run `npm run lint` and `npm run preview` to check the output.
4. For isolated browser tests set `VITE_API_BASE_URL=https://api.example.invalid/api/v1.0` in the shell, build, then run `npm test` with Google Chrome installed. The runner uses port 14179 and mocked API responses. `ERP_API` can specify the matching mock origin and `ERP_FIXTURE` can select a synthetic report generated with the backend test flag. Never use production hosts for tests.

See [the deployment guide](DEPLOYMENT.md) for Cloudflare Pages, Render, Neon, administrator setup, migration and recovery.
