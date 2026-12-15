import { DataTypes } from 'sequelize';
import { addColumnIfMissing, addIndexIfMissing } from './helpers.js';

const id = { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true };
const timestamps = {
  createdAt: { type: DataTypes.DATE, allowNull: false },
  updatedAt: { type: DataTypes.DATE, allowNull: false },
};

// Columns v1 added to `monitors` after the table first shipped.
const laterMonitorColumns = {
  name: { type: DataTypes.STRING(255), allowNull: true },
  currentStatus: {
    type: DataTypes.ENUM('UP', 'DOWN', 'UNKNOWN'),
    allowNull: false,
    defaultValue: 'UNKNOWN',
  },
  lastCheckedAt: { type: DataTypes.DATE, allowNull: true },
  lastResponseTimeMs: { type: DataTypes.INTEGER, allowNull: true },
  lastError: { type: DataTypes.TEXT, allowNull: true },
  currentStatusSinceAt: { type: DataTypes.DATE, allowNull: true },
  lastStatusChangeAt: { type: DataTypes.DATE, allowNull: true },
  lastStatusChangeFrom: { type: DataTypes.STRING(16), allowNull: true },
  lastStatusChangeTo: { type: DataTypes.STRING(16), allowNull: true },
  lastAlertSentAt: { type: DataTypes.DATE, allowNull: true },
  lastAlertStatus: { type: DataTypes.STRING(16), allowNull: true },
  lastAlertError: { type: DataTypes.TEXT, allowNull: true },
  alertRecipientUserId: { type: DataTypes.INTEGER, allowNull: true },
  alertRecipientUserIds: { type: DataTypes.TEXT, allowNull: true },
};

// The v1.0.0 schema. createTable is "CREATE TABLE IF NOT EXISTS", so on an
// existing database this leaves every table and row as it is.
export async function up({ context: queryInterface }) {
  await queryInterface.createTable('users', {
    id,
    email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    password: { type: DataTypes.STRING(255), allowNull: false },
    name: { type: DataTypes.STRING(255), allowNull: false },
    role: { type: DataTypes.ENUM('user', 'admin'), allowNull: false, defaultValue: 'user' },
    createdAt: { type: DataTypes.DATE },
    updatedAt: { type: DataTypes.DATE },
  });

  await queryInterface.createTable('monitors', {
    id,
    userId: { type: DataTypes.INTEGER, allowNull: false },
    url: { type: DataTypes.STRING(2048), allowNull: false },
    ...laterMonitorColumns,
    intervalMinutes: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 },
    ...timestamps,
  });
  for (const [column, definition] of Object.entries(laterMonitorColumns)) {
    await addColumnIfMissing(queryInterface, 'monitors', column, definition);
  }

  await queryInterface.createTable('ContactInfos', {
    id,
    monitorId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      references: { model: 'monitors', key: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    name: { type: DataTypes.STRING(255), allowNull: false },
    email: { type: DataTypes.STRING(255), allowNull: false },
    ...timestamps,
  });

  await queryInterface.createTable('monitor_check_logs', {
    id,
    monitorId: { type: DataTypes.INTEGER, allowNull: false },
    status: { type: DataTypes.ENUM('UP', 'DOWN'), allowNull: false },
    responseTimeMs: { type: DataTypes.INTEGER, allowNull: true },
    error: { type: DataTypes.TEXT, allowNull: true },
    checkedAt: { type: DataTypes.DATE, allowNull: false },
    ...timestamps,
  });
  await addIndexIfMissing(queryInterface, 'monitor_check_logs', ['monitorId'], {
    name: 'monitor_check_logs_monitor_id',
  });
  await addIndexIfMissing(queryInterface, 'monitor_check_logs', ['checkedAt'], {
    name: 'monitor_check_logs_checked_at',
  });

  await queryInterface.createTable('email_settings', {
    id,
    smtpHost: { type: DataTypes.STRING(255), allowNull: true },
    smtpPort: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 587 },
    smtpUser: { type: DataTypes.STRING(255), allowNull: true },
    smtpPassword: { type: DataTypes.STRING(255), allowNull: true },
    smtpFrom: { type: DataTypes.STRING(255), allowNull: true },
    smtpSecure: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    notificationsEnabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    ...timestamps,
  });

  await queryInterface.createTable('monitor_shares', {
    id,
    monitorId: { type: DataTypes.INTEGER, allowNull: false },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    role: { type: DataTypes.ENUM('admin', 'viewer'), allowNull: false, defaultValue: 'viewer' },
    invitedByUserId: { type: DataTypes.INTEGER, allowNull: false },
    ...timestamps,
  });
  await addIndexIfMissing(queryInterface, 'monitor_shares', ['monitorId', 'userId'], {
    name: 'uniq_monitor_user_share',
    unique: true,
  });
}

export async function down() {
  throw new Error('The baseline cannot be undone: it would delete the v1 tables.');
}
