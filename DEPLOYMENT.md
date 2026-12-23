# Deploy Retail ERP

Use the [Spring Boot repository](https://github.com/githimansh/erp-backend) for Render and the [Vite repository](https://github.com/githimansh/erp-frontend) for Cloudflare Pages. Keep test and production databases separate. The examples use fictitious hosts. Replace each host with your own.

## 1. Provision PostgreSQL

1. Create a Neon Free project near the Render region. Choose an empty database and a dedicated owner of its application schema. Keep maintenance credentials separate.
2. In Connect, select your branch, database and role. Copy the host, database, username and password separately. Use a direct host for initialization, migrations and native tools. A four-connection application pool works with a direct host.
3. Construct `jdbc:postgresql://HOST:5432/DATABASE?sslmode=require`. Keep SSL enabled. A `postgres://` URI is not a JDBC URL. Never embed credentials in the JDBC string. For full host verification use `sslmode=verify-full` with an appropriate trusted root configured on the host.
4. If migrating data, restore it into an empty database **before** starting the application. Otherwise let Spring initialize the empty schema. It runs `main/resources/schema.sql` first (conditional DDL and conflict-safe permission seeds), then Hibernate `update` for mapped entities. Five initial ERP roles and 19 permissions are separate from Spring login authorities. No login is seeded.
5. Test upgrades on a staging branch and review generated DDL before production. Keep a recovery snapshot. Run one initializer at a time. Hibernate update cannot manage every rename or backfill. Keep the original database intact.

See [Neon connections](https://neon.com/docs/connect/connect-from-any-app) and [PostgreSQL migration](https://neon.com/docs/import/migrate-from-postgres).

## 2. Configure Render

1. In Render choose New Blueprint and connect `erp-backend` on `main`. Review `render.yaml`. Alternatively create a Free Web Service using Docker, repository root, `./Dockerfile` and health path `/api/v1.0/health`. The image builds the nonstandard `main` and `test` trees with Java 25. It runs an unprivileged JRE with half of container memory available for heap.
2. Supply the required values below via Render environment settings. Set the expected Pages origin, then update it if the actual hostname differs. Do not add paths, wildcard origins or preview URLs. Redeploy after changes.
3. Verify `curl -fsS https://YOUR-SERVICE.onrender.com/api/v1.0/health` returns only `{"status":"UP"}`. This is a process check. Verify database access separately with login and dashboard. Copy the service origin for step 3.

| Render variable | Value or behavior |
| --- | --- |
| PORT | Render supplies this. Local default 8080 |
| DB_URL | Required JDBC URL from step 1 |
| DB_USERNAME, DB_PASSWORD | Required Neon role and password |
| JWT_SECRET | Required standard Base64 encoding of at least 32 random bytes. Generate with a secure secret manager or `openssl rand -base64 48` privately. Keep stable across deploys. Rotation signs everyone out |
| FRONTEND_URL | Required for Pages, e.g. `https://YOUR-PROJECT.pages.dev`. Local origins on localhost ports 5173 and 5174 are also allowed |
| AWS_S3_ENABLED | Default false. Set true only when configuring the optional SDK client |
| AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, AWS_S3_BUCKET | Optional AWS credentials, region and bucket. Use restricted bucket permissions |
| RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET | Optional matching pair from Razorpay test mode. Keep secret server-side |
| ERP_ALERTS_STOCK_CRON | `0 0 8 * * *` in Asia/Kolkata. A sleeping instance can miss the scan |
| ERP_BACKUP_SCHEDULE_ENABLED | Default false. Keep disabled on Render Free |
| ERP_BACKUP_SCHEDULE_CRON | `0 0 2 * * *` in Asia/Kolkata on a persistent host |
| ERP_BACKUP_DIRECTORY | Default `./retail-erp-backups`. Use a writable durable directory outside the repository on supported hosts |
| ERP_PG_DUMP, ERP_PG_RESTORE | Executable paths, default `pg_dump` and `pg_restore` |
| ERP_BACKUP_TIMEOUT_SECONDS | 900 by default |

## 3. Configure Cloudflare Pages

1. In Workers & Pages create a Pages project using Git integration. Connect `erp-frontend`, production branch `main`, repository root. Use Node 22.12+ (22 LTS), build command `npm run build` and output `dist`.
2. Set the public build variables below. Repeat for preview builds using a separate staging backend with its own origin. A changed build variable needs a rebuild.
3. Deploy. Confirm the generated Pages origin matches `FRONTEND_URL` exactly. For a custom domain use its HTTPS origin. Refresh `/dashboard` directly. `public/_redirects` serves the SPA. A signed-out visitor should see sign-in.
4. Inspect browser network requests. API paths begin with `/api/v1.0` once. The extra `/api/erp` segment for ERP modules is intentional. Verify authenticated dashboard, products, an uploaded image and sign-out in staging.

| Pages variable | Value |
| --- | --- |
| VITE_API_BASE_URL | Required at build, e.g. `https://YOUR-SERVICE.onrender.com/api/v1.0`. Local dev default `http://localhost:8080/api/v1.0` |
| VITE_RAZORPAY_KEY_ID | Optional public checkout key ID matching the backend test key ID |
| NODE_VERSION | Optional Pages build setting, e.g. `22` |

All `VITE_` values are public. Never put database, AWS, JWT or payment secrets here. See [Cloudflare Pages Vite guide](https://developers.cloudflare.com/pages/framework-guides/deploy-a-vite3-project/) and [redirect rules](https://developers.cloudflare.com/pages/configuration/redirects/).

## 4. First administrator on a fresh database

Use a trusted operator workstation after schema initialization. Skip this for a migrated database with an existing administrator. No public registration is required. Install `bcrypt` and `psycopg[binary]` in a private Python virtual environment. Configure `PGHOST`, `PGDATABASE`, `PGUSER`, `PGSSLMODE=require` and a protected libpq password file for the intended Neon database. Check the target in the Neon console. Run this once in a local Python script. Input is hidden for the password.

```python
import bcrypt, getpass, psycopg, uuid
email = input("Administrator email ").strip().lower()
secret = getpass.getpass("Unique passphrase from password manager ").encode()
if "@" not in email or not 16 <= len(secret) <= 72:
    raise SystemExit("Check email and password length (16 to 72 UTF-8 bytes)")
digest = bcrypt.hashpw(secret, bcrypt.gensalt(rounds=12, prefix=b"2a")).decode()
with psycopg.connect() as db:
    db.execute("LOCK TABLE tbl_users IN SHARE ROW EXCLUSIVE MODE")
    if db.execute("SELECT 1 FROM tbl_users LIMIT 1").fetchone():
        raise SystemExit("Already initialized. Use existing administrator.")
    db.execute("INSERT INTO tbl_users(user_id,email,password,role,name,created_at,updated_at) VALUES (%s,%s,%s,'ROLE_ADMIN','Administrator',now(),now())",
               (str(uuid.uuid4()),email,digest))
```

Sign in using the same email. Use authenticated administrator user management for subsequent accounts. Assign `ROLE_USER` for ordinary access and grant only required ERP permissions.

## 5. Images, payments and background work

The active upload service stores bytes in PostgreSQL (10 MB per file, 12 MB per request). Back up the database including file rows. The client requests protected images with JWT and revokes object URLs. External images must be available over HTTPS. Existing local-only files need separate migration. Enabling the S3 client alone does not migrate or redirect PostgreSQL uploads. Implement and validate a storage adapter before relying on a bucket.

For optional online checkout use Razorpay **test mode** in staging. Set both server variables and the matching public ID, rebuild Pages and use the provider's test checkout. Submit the saved ERP `orderId` with amount and INR currency. The server binds the returned provider order to the pending ERP order and checks the SDK signature. Leave all keys blank for cash only. No live payments are needed for CI. See [Razorpay Java integration](https://razorpay.com/docs/payments/server-integration/java/integration-steps/).

[Render Free](https://render.com/docs/free) can sleep and cold-start. Local disk is ephemeral, and the slim image omits native PostgreSQL clients. Do not rely on scheduled scans while asleep or store backups there. Run stock scans manually after missed runs or use an always-on scheduler. Monitor Neon storage, compute and connection allowances, Pages build quotas and Render memory. Free plans have variable quotas and no guarantee of uninterrupted service.

## 6. Migration, backups and recovery

1. Use a matching or newer PostgreSQL client and check target version compatibility. Prepare separate libpq service profiles `erp_source` and `erp_empty_target` with direct hosts, protected password files and SSL for Neon. Confirm target identity and emptiness. Check extension support and any custom roles or grants. Store archives encrypted outside Git.
2. Rehearse on staging first. Freeze writes and background jobs during final cutover. Keep the source intact. Use a fresh filename for each archive.

```sh
pg_dump --dbname=service=erp_source --format=custom --no-owner --no-privileges --file=erp-cutover.dump
pg_restore --list erp-cutover.dump
pg_restore --dbname=service=erp_empty_target --exit-on-error --single-transaction --no-owner --no-privileges erp-cutover.dump
```

3. Reapply intended grants. Compare row counts, sequence positions, user roles, stock, invoice totals, reports and image downloads with the source. Verify on a restart. Only then switch Render variables and resume writes. If checks fail before writes resume, switch back to the preserved source. Reconcile any subsequent writes before rolling back.
4. Schedule encrypted external dumps with retention and periodic restores into separate empty databases. Verify archives with `pg_restore --list` and actual restore drills. The ERP restore preview only validates. Avoid overwriting a live database.

## Troubleshooting

- Build fails before compilation. Check Node version and a complete API URL ending in `/api/v1.0`.
- Browser CORS failure. Compare the exact origin including scheme with Render settings. Check OPTIONS and allow time for a cold start.
- Login fails. Check the database and account, six-hour session expiry, correct role prefix and a stable Base64 JWT secret. A fresh Neon database does not contain local users.
- Startup stops. Verify the JDBC scheme, SSL, schema privileges and migration logs. Check memory and pool limits. Never post configuration values or request headers in support logs.
- Missing images. Check file rows, JWT and the API host. Uploads on local disk disappear on redeploy.
- Checkout unavailable. Check the test-mode pair and public ID, then rebuild. Keep cash enabled.
