# Subly — Subscription Tracker

Subly is a subscription-tracking application built with an Express and MongoDB backend and a React frontend. It provides account registration and sign-in, a dashboard for viewing recurring subscriptions, subscription creation, renewal summaries, and a scheduled reminder workflow using Upstash Workflow.

> **Project status:** The frontend is implemented against the API routes that currently have working controller logic. Several backend routes in this repository are placeholders (including subscription update/delete/cancel and upcoming-renewal endpoints), so those actions are intentionally not presented as working UI features yet.

## Features

### Frontend
- Responsive dashboard for desktop and mobile.
- Sign-up and sign-in screens.
- Authenticated API requests using the JWT bearer token.
- Subscription list with search and status filtering.
- Monthly recurring-spend estimate, active-subscription count, and upcoming-renewal summary.
- Add-subscription form with name, amount, currency, billing frequency, category, and start date.
- Renewal list ordered by renewal date.
- Sign-out by clearing the locally stored session.

### Backend
- REST API built with Node.js and Express.
- MongoDB persistence through Mongoose.
- JWT-based authentication and password hashing with bcryptjs.
- Subscription creation and retrieval.
- Upstash Workflow integration for scheduled renewal reminder steps.
- Arcjet middleware/configuration is included, but its middleware is currently commented out in `app.js`.

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, JavaScript, Lucide React, CSS |
| Backend | Node.js, Express 4 |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens, bcryptjs |
| Workflow | Upstash Workflow / QStash |
| Optional protection | Arcjet |

## Project structure

```text
Subscription/
├── app.js
├── config/
│   ├── arcjet.js
│   ├── env.js
│   └── upstash.js
├── controllers/
│   ├── auth.controllers.js
│   ├── subscrption.controllers.js
│   ├── user.controllers.js
│   └── workflow.controllers.js
├── database/
│   └── mongodb.js
├── middleware/
│   ├── archjet.middleware.js
│   ├── auth.middleware.js
│   └── error.middleware.js
├── models/
│   ├── subscription.model.js
│   └── user.model.js
├── routes/
│   ├── auth.routes.js
│   ├── subscription.routes.js
│   ├── user.route.js
│   └── workflow.routes.js
└── frontend/
    ├── index.html
    ├── package.json
    └── src/
        ├── main.jsx
        └── style.css
```

## Requirements

- Node.js 18 or newer (Node.js 20 LTS recommended).
- npm.
- A MongoDB instance (local or hosted, such as MongoDB Atlas).
- Upstash QStash credentials for the current subscription-creation workflow.

## Setup

### 1. Clone or extract the project

```bash
git clone <your-repository-url>
cd Subscription
```

### 2. Configure the backend

Install backend dependencies:

```bash
npm install
```

Create a development environment file by copying the example:

```bash
cp .env.example .env.development.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.development.local
```

Fill in the values in `.env.development.local`:

- `DB_URI`: MongoDB connection string.
- `JWT_SECRET`: a long, random secret used to sign access tokens.
- `QSTASH_URL` and `QSTASH_TOKEN`: Upstash QStash credentials. These are needed because creating a subscription currently triggers a workflow.
- `SERVER_URL`: publicly reachable backend URL used by the workflow callback. For local development, use the URL exposed by your local QStash development setup or a tunnel if required.
- `CLIENT_URL`: frontend origin, normally `http://localhost:5173`.

The backend loads `.env.<NODE_ENV>.local`; with `NODE_ENV=development`, it loads `.env.development.local`.

### 3. Start the backend

```bash
npm run dev
```

The default backend port in the example is `5500`. Check the terminal for the database connection result. The API root is:

```text
http://localhost:5500/
```

### 4. Start the Upstash local development server

In a separate terminal, from the project root, run:

```bash
npx @upstash/qstash-cli dev
```

Configure the matching QStash development URL/token in the backend environment. The workflow callback must be reachable by QStash.

### 5. Start the frontend

Open a new terminal:

```bash
cd frontend
npm install
```

Create the frontend environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Set `VITE_API_URL` if your backend is not running at the default address:

```env
VITE_API_URL=http://localhost:5500/api/v1
```

Start Vite:

```bash
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`).

## API reference

All routes are mounted below `/api/v1`.

### Authentication

| Method | Endpoint | Purpose | Current implementation |
|---|---|---|---|
| POST | `/auth/sign-up` | Create an account | Implemented |
| POST | `/auth/sign-in` | Authenticate an account | Implemented |
| POST | `/auth/sign-out` | Sign out | Controller is currently empty; frontend clears its local token |

Sign-up request body:

```json
{
  "name": "Alex Morgan",
  "email": "alex@example.com",
  "password": "a-secure-password"
}
```

Sign-in request body:

```json
{
  "email": "alex@example.com",
  "password": "a-secure-password"
}
```

Successful authentication returns `data.token` and `data.user`. The frontend stores the token in local storage and sends it on protected requests as:

```text
Authorization: Bearer <token>
```

### Subscriptions

| Method | Endpoint | Purpose | Current implementation |
|---|---|---|---|
| GET | `/subscriptions` | List subscriptions | Implemented; protected |
| GET | `/subscriptions/:id` | Get one subscription | Implemented; protected |
| POST | `/subscriptions` | Create a subscription and trigger its reminder workflow | Implemented; protected |
| GET | `/subscriptions/user/:id` | List a user's subscriptions | Implemented; protected |
| PUT | `/subscriptions/:id` | Update a subscription | Placeholder response only |
| DELETE | `/subscriptions/:id` | Delete a subscription | Placeholder response only |
| PUT | `/subscriptions/:id/cancel` | Cancel a subscription | Placeholder response only |
| GET | `/subscriptions/upcoming-renewals` | Get upcoming renewals | Placeholder response only |

Example create-subscription body:

```json
{
  "name": "Music Premium",
  "price": 199,
  "currency": "INR",
  "frequency": "monthly",
  "category": "entertainment",
  "startDate": "2026-12-01T00:00:00.000Z"
}
```

Allowed currencies: `INR`, `USD`, `EUR`.

Allowed frequencies: `daily`, `weekly`, `monthly`, `yearly`.

Allowed categories: `sports`, `entertainment`, `games`, `finance`, `political`, `lifestyle`, `technology`, `others`.

Allowed statuses: `active`, `cancelled`, `expired`.

### Users and workflows

| Method | Endpoint | Purpose | Current implementation |
|---|---|---|---|
| GET | `/users` | List users | Implemented; protected |
| GET | `/users/:id` | Get a user | Implemented; protected |
| POST | `/workflows/subscription/reminder` | Upstash reminder workflow callback | Implemented |

The reminder workflow checks the subscription and schedules reminder steps for 7, 5, 3, and 1 day before renewal. In the current controller, the reminder steps are logged/executed as workflow steps; actual email delivery is not implemented yet.

## Important implementation notes

- The dashboard's monthly commitment is a frontend estimate. It normalizes daily, weekly, monthly, and yearly prices into an approximate monthly amount. It is not an accounting statement.
- The current subscription model derives a renewal date when one is not supplied.
- The existing backend's update, delete, cancel, and upcoming-renewal routes return placeholder data. Implement controller logic before exposing those actions in the UI.
- The current `signOut` controller is empty. The frontend signs out locally by removing its stored JWT and user data.
- The frontend uses `VITE_API_URL`; Vite environment variables must be prefixed with `VITE_`.

## Production build

Build the frontend:

```bash
cd frontend
npm run build
```

The production bundle is generated in `frontend/dist`. Deploy the frontend and backend separately (or configure a static hosting/reverse proxy), set the production API URL, configure CORS with the deployed frontend origin, and use production MongoDB and Upstash credentials.

## Security

- Never commit `.env`, `.env.*.local`, database connection strings, JWT secrets, QStash tokens, or access tokens.
- Use a strong unique `JWT_SECRET` in each environment.
- Use HTTPS in production.
- Restrict `CLIENT_URL` to the actual frontend origin.
- If credentials have ever been shared in an archive or repository, rotate/revoke them before deploying.

## License

No license is currently specified. Add a `LICENSE` file if you intend to distribute this project.
