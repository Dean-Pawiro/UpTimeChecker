import { DataTypes } from 'sequelize';
import { addColumnIfMissing, addIndexIfMissing, removeColumnIfPresent } from './helpers.js';

const monitorColumns = {
  alertedStatus: { type: DataTypes.STRING(16), allowNull: true },
  consecutiveFailures: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  alertThreshold: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 2 },
  alertIncidentAt: { type: DataTypes.DATE, allowNull: true },
  downAlertedAt: { type: DataTypes.DATE, allowNull: true },
};

const emailColumns = {
  fromName: { type: DataTypes.STRING(255), allowNull: true },
  replyTo: { type: DataTypes.STRING(255), allowNull: true },
};

export async function up({ context: queryInterface }) {
  for (const [column, definition] of Object.entries(monitorColumns)) {
    await addColumnIfMissing(queryInterface, 'monitors', column, definition);
  }
  for (const [column, definition] of Object.entries(emailColumns)) {
    await addColumnIfMissing(queryInterface, 'email_settings', column, definition);
  }

  await queryInterface.createTable('monitor_alert_logs', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    monitorId: { type: DataTypes.INTEGER, allowNull: false },
    incidentAt: { type: DataTypes.DATE, allowNull: false },
    alertType: { type: DataTypes.STRING(16), allowNull: false },
    recipientUserId: { type: DataTypes.INTEGER, allowNull: false },
    recipientEmail: { type: DataTypes.STRING(255), allowNull: true },
    result: { type: DataTypes.STRING(16), allowNull: false },
    error: { type: DataTypes.TEXT, allowNull: true },
    createdAt: { type: DataTypes.DATE, allowNull: false },
    updatedAt: { type: DataTypes.DATE, allowNull: false },
  });
  await addIndexIfMissing(queryInterface, 'monitor_alert_logs', ['monitorId', 'incidentAt'], {
    name: 'monitor_alert_logs_incident',
  });
}

export async function down({ context: queryInterface }) {
  await queryInterface.dropTable('monitor_alert_logs');
  for (const column of Object.keys(emailColumns)) {
    await removeColumnIfPresent(queryInterface, 'email_settings', column);
  }
  for (const column of Object.keys(monitorColumns)) {
    await removeColumnIfPresent(queryInterface, 'monitors', column);
  }
}
