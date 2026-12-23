# Setup and configuration

To look around first, use the demo in the [README](../README.md). This guide sets up Daresny with your own database.

## You need

- Node.js 20.19 or newer
- MongoDB, installed locally or hosted (for example MongoDB Atlas)

## 1. Configure the API

```bash
cd backend
npm install
cp config.env.example config.env
```

Edit `config.env`:

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Signs login tokens. Use a long random string; the example file shows how to make one |
| `PORT` | No | API port, 8000 by default |
| `NODE_ENV` | No | Set to `production` on a live server |
| `CORS_ORIGIN` | No | Allowed website addresses, separated by commas. Empty allows any, so set it on a live server |
| `EMAIL_FROM`, `EMAIL_PASS` | No | Gmail address and [app password](https://support.google.com/accounts/answer/185833). Without them no email is sent |
| `SUPPORT_EMAIL` | No | Contact address shown in emails and invoices |
| `ZEGO_APP_ID`, `ZEGO_SERVER_SECRET` | No | From the [ZegoCloud console](https://console.zegocloud.com). Without them the video room does not open |
| `INVOICE_DIR` | No | Folder for invoice PDFs |

Never commit `config.env`. Git already ignores it.

## 2. Add data

Choose one:

- **Example data:** `npm run seed`. It only runs on an empty database. The accounts have a public password, so do not use it on a live server.
- **Only an admin:** set `ADMIN_PASSWORD`, then run `npm run create-admin -- you@example.com "Your Name"`.

  ```bash
  ADMIN_PASSWORD='a-strong-password' npm run create-admin -- you@example.com "Your Name"
  ```

  In PowerShell, run `$env:ADMIN_PASSWORD = 'a-strong-password'` first, then the `npm` command.

Without example data, log in as the admin and add at least one subject. Teachers need one to publish a lesson. Admin accounts can only be made with this command, not on the website.

## 3. Start the API

```bash
npm run dev     # restarts when a file changes
npm start       # for a live server
```

## 4. Start the website

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

`VITE_BACKEND_BASE_URL` in `.env` is the address of the API. Everything in this file becomes public in the built website, so never put a secret in it.

## Deploying

1. Host the API on any Node.js server and set the variables above there.
2. Run `npm run build` in `frontend` with `VITE_BACKEND_BASE_URL` set to the API address, then host the `dist` folder on any static host.
3. Send every unknown path to `index.html`, because the website handles its own routes.
4. Use HTTPS. Browsers block the camera and microphone without it.
5. Keep the invoice folder on a disk that survives restarts.
6. Run one API process. The hourly cleanup job and the login rate limit both live inside the process.
7. If the API is behind a proxy, set Express's [`trust proxy`](https://expressjs.com/en/guide/behind-proxies.html) in `backend/src/app.js`. Otherwise all visitors share one login rate limit.

## Tests

```bash
cd backend && npm test
cd frontend && npm run lint && npm run build
```

The tests use a temporary database and never touch the one in `config.env`. The first run downloads MongoDB. If it is already installed, skip the download by setting `MONGOMS_SYSTEM_BINARY` to the path of `mongod` and `MONGOMS_SYSTEM_BINARY_VERSION_CHECK=false`. This also works for the demo.
