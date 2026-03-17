## Clinic Queue Dashboard

Basic Next.js frontend for the Sampaarsh Clinic Queue Management API.

## Covered API flows

- `GET /health`
- `POST /auth/login`
- Patient: `POST /appointments`, `GET /appointments/my`, `GET /appointments/:id`, `GET /prescriptions/my`, `GET /reports/my`
- Receptionist: `GET /queue`, `PATCH /queue/:id`
- Doctor: `GET /doctor/queue`, `POST /prescriptions/:appointmentId`, `POST /reports/:appointmentId`
- Admin: `GET /admin/clinic`, `GET /admin/users`, `POST /admin/users`

## Run locally

1. Install dependencies.
2. Use `.env.example` if you want to override the API base URL.
3. Start the dev server.

```bash
pnpm dev
```

Open `http://localhost:3000`.

## Login notes

- Username pattern from the docs: `enrollment@darshan.ac.in`
- Demo password shown in the docs: `password123`
- Admin users can create doctor, receptionist, and patient accounts from the UI

## Project notes

- Default API base URL: `https://cmsback.sampaarsh.cloud`
- Session data is stored in browser local storage
- The UI is intentionally basic and focused on the documented workflows
- The app uses a local system font stack, so production builds do not depend on Google Fonts access

## Verification

```bash
pnpm lint
pnpm build
```
