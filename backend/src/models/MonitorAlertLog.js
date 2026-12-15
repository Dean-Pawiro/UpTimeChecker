import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// One row per attempt to tell one recipient about one outage.
const MonitorAlertLog = sequelize.define('MonitorAlertLog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  monitorId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  // When the outage started. Ties the DOWN and UP emails of one outage together.
  incidentAt: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  alertType: {
    type: DataTypes.STRING(16), // DOWN or UP
    allowNull: false,
  },
  recipientUserId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  recipientEmail: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  result: {
    type: DataTypes.STRING(16), // sent, failed or skipped
    allowNull: false,
  },
  error: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'monitor_alert_logs',
  timestamps: true,
});

export default MonitorAlertLog;
