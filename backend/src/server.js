import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import sequelize from './config/database.js';
import { findEnvironmentProblems, getAllowedOrigins, isProduction } from './config/environment.js';
import authRoutes from './routes/auth.js';
import monitorRoutes from './routes/monitors.js';
import settingsRoutes from './routes/settings.js';
import contactInfoRoutes from './routes/contactInfo.js';
import serviceRoutes from './routes/service.js';
import { isAdminRequest } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errors.js';
import { publicLimit } from './middleware/rateLimits.js';
import { runMigrations } from './migrations/index.js';
import { encryptStoredPassword, getSenderSummary } from './services/emailService.js';
import { canEncrypt } from './utils/secrets.js';
import { VERSION } from './utils/version.js';
import { startMonitoringWorker } from './workers/monitorWorker.js';

const app = express();
const PORT = process.env.PORT || 5002;

// On the live server one proxy sits in front of the app and passes on the address
// of the visitor, which the rate limits need.
app.set('trust proxy', isProduction() ? 1 : false);

app.use(helmet());
app.use(cors({ origin: getAllowedOrigins() }));
app.use(express.json({ limit: '50kb' }));

// Routes
app.use('/auth', authRoutes);
app.use('/monitors', monitorRoutes);
app.use('/settings', settingsRoutes);
app.use('/contact-info', contactInfoRoutes);
app.use('/service', serviceRoutes);

// Health check
app.get('/health', publicLimit, async (req, res) => {
  const health = { status: 'Server is running', version: VERSION };
  if (await isAdminRequest(req)) {
    try {
      health.emailSender = await getSenderSummary();
    } catch (error) {
      console.error('Could not read the email sender for /health:', error);
      health.emailSender = null;
    }
  }
  res.json(health);
});

app.use(notFoundHandler);
app.use(errorHandler);

// Initialize database and start server
async function startServer() {
  const problems = findEnvironmentProblems();
  if (problems.length > 0) {
    problems.forEach((problem) => console.error(`Cannot start: ${problem}`));
    process.exit(1);
  }

  try {
    await sequelize.authenticate();
    console.log('✓ Database connection established');

    const applied = await runMigrations(sequelize);
    console.log(applied.length > 0
      ? `✓ Database migrations applied: ${applied.join(', ')}`
      : '✓ Database schema is up to date');

    if (canEncrypt()) {
      await encryptStoredPassword();
    } else {
      console.warn('! ENCRYPTION_KEY is not set, so the SMTP password is stored without encryption');
    }

    app.listen(PORT, (error) => {
      if (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
      }
      console.log(`✓ Server running on http://localhost:${PORT}`);
      if (process.env.EXTERNAL_CRON === 'true') {
        console.log('i) External cron mode enabled; internal monitoring worker disabled');
      } else {
        startMonitoringWorker();
      }
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
