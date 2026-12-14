# Zentauri Backend

FastAPI service for receiving form submissions from MongoDB.

## Setup

```sh
cd apps/zentauri-backend
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
```

Update `MONGODB_URI`, `ALLOWED_ORIGINS`, and `ALLOWED_HOSTS` in `.env` when you have the real deployment details.

### MongoDB Atlas

Use Atlas or another hosted MongoDB provider for local development and Vercel
deployments:

1. In Atlas → **Network Access**, add your current IP (or `0.0.0.0/0` for dev only).
2. In Atlas → **Database Access**, ensure the user in your URI has read/write on the cluster.
3. Copy the **SRV** connection string (Connect → Drivers) into `.env` as `MONGODB_URI`, with the real password (not `<password>`).
4. If the password contains `@`, `#`, or `%`, [URL-encode](https://www.mongodb.com/docs/manual/reference/connection-string/) it.

`ReplicaSetNoPrimary` / `server_type: Unknown` at startup almost always means the URI is wrong, the password placeholder was left in place, or Atlas is blocking your IP.

## Run

Start the API after `MONGODB_URI` points at your hosted MongoDB instance:

```sh
fastapi dev main.py
```

The API will be available at `http://127.0.0.1:8000`.

## Endpoints

| Method | Path                     | Description                                                |
| ------ | ------------------------ | ---------------------------------------------------------- |
| `GET`  | `/health`                | Service health check                                       |
| `POST` | `/api/v1/contact-us`     | Submit validated form fields and receive a receipt ID      |
| `GET`  | `/api/v1/admin/feedback` | Read one page of submissions with the private reader token |

## Contact data operations

Staff with approved MongoDB access handle contact inquiries. The public API
accepts submissions and returns only a receipt ID. New records contain no phone
field and are scheduled for automatic deletion 180 days after submission via a
TTL index on `expires_at`. MongoDB processes expiry asynchronously. Verify that the
index is present in the deployment before relying on automatic expiry.

Records created before this change lack `expires_at`. Review those records and
any obligations to retain them before separately approving a cleanup or expiry
backfill.

For an access or deletion request submitted through Contact, verify control of
the original address by sending a unique challenge to that address and waiting
for a matching reply. Once verified, locate the relevant records using the
original email and details supplied by the requester. Share only the verified
requester's records via the verified address or delete only the confirmed
records within the scope of the request. Remove any extra copies created to
process the request and close the request with the verified requester.

## Tests

Endpoint smoke tests run without a real MongoDB: the repository dependency is
overridden with an in-memory fake and the rate limiter is disabled, so no
network or database connection is required.

```sh
cd apps/zentauri-backend
source .venv/bin/activate
pytest
```

Coverage: health check, create (201 + returned id), missing-field and
short-message validation (422), and rejection of public reads.

## Example submit request

```sh
curl -X POST http://127.0.0.1:8000/api/v1/contact-us \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "name=Jane Doe" \
  -d "email=jane@example.com" \
  -d "subject=Demo request" \
  -d "message=I would like to learn more about Zentauri."
```

### Enable the owner feedback inbox

Register a GitHub OAuth app with homepage
`https://zentauri-ui.vercel.app` and exact callback
`https://zentauri-ui.vercel.app/api/auth/callback/github`. Configure the
component-library production environment with
`AUTH_URL=https://zentauri-ui.vercel.app`,
`ZENTAURI_BACKEND_URL=https://zentauri-contact-form.vercel.app`, the app's `AUTH_GITHUB_ID`
and `AUTH_GITHUB_SECRET`, a unique random `AUTH_SECRET`, and
`FEEDBACK_ADMIN_GITHUB_ID` set to the owner's numeric GitHub user ID
(`72227622` for `ShubhamTiwari909`). Use a separate OAuth registration for
local development if testing a localhost callback.

Generate a separate token with `openssl rand -hex 32`. Set it as
`FEEDBACK_READER_TOKEN` in both the component-library and Python API
production environments. Keep the token and OAuth secrets server-side.
Deploy the Python API and component library after saving the variables.

The inbox at `/admin/feedback` uses the authenticated owner's session
and the private reader token to fetch one page of submissions at a time.
The Motion Studio filter matches “Motion Studio” in the subject. The public
contact form continues writing to the same MongoDB collection.
