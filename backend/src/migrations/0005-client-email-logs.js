import { DataTypes } from 'sequelize';
import { addIndexIfMissing } from './helpers.js';

export async function up({ context: queryInterface }) {
  await queryInterface.createTable('client_email_logs', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    clientId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'clients', key: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    sentByUserId: { type: DataTypes.INTEGER, allowNull: false },
    to: { type: DataTypes.STRING(255), allowNull: false },
    cc: { type: DataTypes.TEXT, allowNull: true },
    subject: { type: DataTypes.STRING(255), allowNull: false },
    month: { type: DataTypes.STRING(7), allowNull: false },
    attachmentNames: { type: DataTypes.TEXT, allowNull: true },
    status: { type: DataTypes.STRING(10), allowNull: false },
    error: { type: DataTypes.TEXT, allowNull: true },
    sentAt: { type: DataTypes.DATE, allowNull: false },
  });
  await addIndexIfMissing(queryInterface, 'client_email_logs', ['clientId', 'month'], {
    name: 'client_email_logs_client_month',
  });
}

export async function down({ context: queryInterface }) {
  await queryInterface.dropTable('client_email_logs');
}
