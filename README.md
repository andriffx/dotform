# Dotform

Dotform is a browser-based QR design studio. Create codes for links, Wi-Fi, text, passwords, contacts, email, calls, SMS, WhatsApp, and coordinates. Style them and download PNG, SVG, JPEG, WebP, or PDF files up to 4096 px.

QR content, design settings, and uploaded logos stay in browser memory for the session. Dotform decodes the preview locally to check readability. Check transparent designs against their intended background before printing.

## Develop

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000).

## Verify and build

```sh
npm test
npm run lint
npm run build
```

Deploy the contents of `out/` to a static web host.

## Run with Docker Compose

```sh
docker compose up --build -d
```

Open [localhost:8080](http://localhost:8080). Stop the container with `docker compose down`.
