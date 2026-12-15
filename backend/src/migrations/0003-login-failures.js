import { DataTypes } from 'sequelize';
import { addIndexIfMissing } from './helpers.js';

const TABLE = 'login_failures';

export async function up({ context: queryInterface }) {
  await queryInterface.createTable(TABLE, {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    attemptKey: { type: DataTypes.STRING(64), allowNull: false },
    createdAt: { type: DataTypes.DATE, allowNull: false },
  });
  await addIndexIfMissing(queryInterface, TABLE, ['attemptKey', 'createdAt'], { name: 'login_failures_key' });
}

export async function down({ context: queryInterface }) {
  await queryInterface.dropTable(TABLE);
}
