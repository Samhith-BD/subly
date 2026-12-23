# Subly — Subscription Manager

Subly is a full-stack subscription management application that helps users keep track of recurring payments in one place. It provides account authentication, subscription management, a dashboard for monitoring recurring expenses, and personal settings.

> **Project status:** Subly is under active development. Some integrations and notification-delivery features may still require configuration or further implementation. Check the source code and environment variables in your current branch before deploying.

## Features

### Authentication and accounts
- User registration and sign-in.
- JWT-based authentication for protected API requests.
- Password hashing with `bcryptjs`.
- User-specific subscription data, so accounts see their own subscriptions.
- Logout and session handling on the frontend.

### Subscription management
- Add and view subscriptions.
- Edit and delete subscriptions.
- Track subscription amount, currency, billing frequency, category, and dates.
- Search and filter subscriptions by status.
- View all subscriptions in a dedicated section.
- Track active, cancelled, and expired subscriptions.

### Dashboard
- Overview of subscriptions and recurring spending.
- Monthly spending estimate.
- Subscription counts and renewal information.
- Quick navigation to subscription sections.

### Settings
- Update profile details.
- Change account password.
- Configure regional preferences such as currency, timezone, and date format.
- Configure notification preferences and reminder settings.
- Adjust appearance preferences.
- Export subscription data as a CSV file.
- Delete an account.

### Renewal workflow
- Upstash Workflow / QStash integration for subscription reminder workflows.
- Reminder workflow steps can be scheduled ahead of a renewal.
- Actual email delivery depends on the notification implementation and configuration in the current version.

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| Workflow | Upstash Workflow / QStash |
| Security integration | Arcjet |
| Utilities | Day.js, Lucide React |

## Project structure

The project is organized into a backend at the repository root and a React frontend in `frontend/`.

```text
subly/
├── config/             # Environment and service configuration
├── controllers/        # API controller logic
├── database/           # MongoDB connection
├── middleware/         # Authentication, error handling, security
├── models/             # Mongoose models
├── routes/             # Express API routes
├── frontend/           # React + Vite application
│   ├── src/
│   ├── index.html
│   └── package.json
├── app.js              # Express application entry point
├── package.json        # Backend dependencies and scripts
└── README.md
```

Individual filenames may change as the project develops.

## Prerequisites

Before running Subly locally, install:

- [Node.js](https://nodejs.org/) (Node.js 20 LTS is recommended).
- npm (included with Node.js).
- A MongoDB database, locally or through [MongoDB Atlas](https://www.mongodb.com/atlas).
- An Upstash account and QStash credentials if you want to run the reminder workflow.

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/Samhith-BD/subly.git
cd subly
```

### 2. Configure the backend

Install the backend dependencies from the project root:

```bash
npm install
```

Create a local environment file using the variable names expected by `config/env.js`:

```text
.env.development.local
```

Add your own values. Typical configuration includes:

```env
PORT=5500
NODE_ENV=development
DB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
CLIENT_URL=http://localhost:5173
QSTASH_URL=your_qstash_url
QSTASH_TOKEN=your_qstash_token
SERVER_URL=your_backend_callback_url
```

Only include variables that are actually read by your current `config/env.js` and service configuration. Never commit this file or put real credentials in the README.

### 3. Start the backend

```bash
npm run dev
```

The backend normally runs at:

```text
http://localhost:5500
```

### 4. Configure and start the frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Create a frontend `.env` file and set the API URL expected by the frontend:

```env
VITE_API_URL=http://localhost:5500/api/v1
```

Then start the Vite development server:

```bash
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

### 5. Run the QStash development server (if using workflows)

If the current backend configuration uses the local QStash development server, open another terminal at the project root and run:

```bash
npx @upstash/qstash-cli dev
```

Make sure the QStash URL, token, and callback URL match your local setup. The workflow callback must be reachable by QStash.

## Available scripts

### Backend (repository root)

| Command | Description |
|---|---|
| `npm run dev` | Start the backend with Nodemon |
| `npm start` | Start the backend with Node.js |

### Frontend (`frontend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the frontend for production |
| `npm run preview` | Preview the production build (if configured in `frontend/package.json`) |

## API overview

The backend API is mounted under:

```text
/api/v1
```

Main API areas include:

| Area | Purpose |
|---|---|
| `/auth` | Registration, sign-in, and authentication |
| `/users` | User-related operations |
| `/subscriptions` | Create, retrieve, update, and delete subscriptions |
| `/settings` | Profile, password, preferences, export, and account settings |
| `/workflows` | Workflow callbacks and renewal reminders |

For exact endpoint paths, HTTP methods, request bodies, and authorization requirements, refer to the route files in `routes/`. The API may evolve as new features are added.

## Security notes

- Keep `.env`, `.env.*.local`, and frontend `.env` files out of Git.
- Never commit MongoDB connection strings, JWT secrets, QStash tokens, or other credentials.
- Use a strong, unique JWT secret.
- Configure CORS with the exact frontend origin used in deployment.
- Use HTTPS in production.
- If a credential is accidentally pushed to a public repository, revoke or rotate it immediately. Removing it in a later commit does not make the exposed credential safe.

## Production build

Build the frontend from its directory:

```bash
cd frontend
npm run build
```

Deploy the frontend and backend using your preferred hosting providers. Before deployment, configure production environment variables, the frontend API URL, CORS origin, MongoDB connection, and any required workflow credentials.

## Contributing

Subly is an ongoing project. Suggestions, bug reports, and improvements are welcome through GitHub Issues or Pull Requests.

## License

No license has been added yet. Unless a license is included in the repository, the project remains under its default copyright; reuse and redistribution are not automatically permitted.

---

**Repository:** [Samhith-BD/subly](https://github.com/Samhith-BD/subly)
