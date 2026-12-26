import express from 'express';
import { PORT } from './config/env.js';
import userRouter from './routes/user.route.js';
import authRouter from './routes/auth.routes.js';
import subscriptionRouter from './routes/subscription.routes.js';
import settingsRouter from './routes/settings.routes.js';
import connectionToDatabase from './database/mongodb.js';
import errorMiddleware from './middleware/error.middleware.js';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import workflowRouter from './routes/workflow.routes.js';
import arcjetMiddleware from './middleware/arcjet.middleware.js';

const app = express();

// Allow the configured production frontend and this Vercel frontend project's
// deployment URLs (preview URLs change with each deployment).
const configuredClientUrl = process.env.CLIENT_URL?.replace(/\/$/, '');
const allowedVercelFrontendOrigin = /^https:\/\/subly-deploy(?:-[a-z0-9-]+)?-samhith-bd\.vercel\.app$/i;

const corsOptions = {
  origin(origin, callback) {
    // Requests without an Origin header (e.g. server-to-server/health checks)
    // are not browser CORS requests.
    if (!origin) return callback(null, true);

    const normalizedOrigin = origin.replace(/\/$/, '');
    const isConfiguredOrigin = normalizedOrigin === configuredClientUrl;
    const isSublyVercelDeployment = allowedVercelFrontendOrigin.test(normalizedOrigin);

    if (isConfiguredOrigin || isSublyVercelDeployment) {
      return callback(null, true);
    }

    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(arcjetMiddleware);

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/subscriptions', subscriptionRouter);
app.use('/api/v1/settings', settingsRouter);
app.use('/api/v1/workflows', workflowRouter);

app.use(errorMiddleware);

app.get('/', (req, res) => {
  res.send('Welcome to the Subscription Tracker API!');
});

app.listen(PORT, async () => {
  console.log(`Subscription tracker running on port ${PORT}`);
  await connectionToDatabase();
});

export default app;
