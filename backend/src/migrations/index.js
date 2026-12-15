import { QueryTypes } from 'sequelize';
import { SequelizeStorage, Umzug } from 'umzug';
import * as baseline from './0001-baseline.js';
import * as alertState from './0002-alert-state.js';
import * as loginFailures from './0003-login-failures.js';
import * as clients from './0004-clients.js';
import * as clientEmailLogs from './0005-client-email-logs.js';

const migrations = [
  { name: '0001-baseline', ...baseline },
  { name: '0002-alert-state', ...alertState },
  { name: '0003-login-failures', ...loginFailures },
  { name: '0004-clients', ...clients },
  { name: '0005-client-email-logs', ...clientEmailLogs },
];

const LOCK_NAME = 'uptimechecker_migrations';

export function createMigrator(sequelize) {
  return new Umzug({
    migrations,
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: undefined,
  });
}

// The host may start several app processes at once. The lock belongs to one
// database connection, which the transaction keeps open while migrations run.
export async function runMigrations(sequelize) {
  return sequelize.transaction(async (transaction) => {
    const [{ locked }] = await sequelize.query(`SELECT GET_LOCK('${LOCK_NAME}', 60) AS locked`, {
      type: QueryTypes.SELECT,
      transaction,
    });
    if (Number(locked) !== 1) {
      throw new Error('Another process is still running database migrations');
    }
    try {
      const applied = await createMigrator(sequelize).up();
      return applied.map((migration) => migration.name);
    } finally {
      await sequelize.query(`SELECT RELEASE_LOCK('${LOCK_NAME}')`, {
        type: QueryTypes.SELECT,
        transaction,
      });
    }
  });
}
