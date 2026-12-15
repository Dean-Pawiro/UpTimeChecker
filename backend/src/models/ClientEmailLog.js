import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// One row for each monthly update sent to a client. Tests are not logged.
const ClientEmailLog = sequelize.define('ClientEmailLog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  clientId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  sentByUserId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  to: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  cc: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  subject: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  // For example "2026-11".
  month: {
    type: DataTypes.STRING(7),
    allowNull: false,
  },
  attachmentNames: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  // SENDING stays behind when the server stops halfway: the email may have gone out.
  status: {
    type: DataTypes.STRING(10),
    allowNull: false,
  },
  error: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  sentAt: {
    type: DataTypes.DATE,
    allowNull: false,
  },
}, {
  tableName: 'client_email_logs',
  timestamps: false,
});

export default ClientEmailLog;
