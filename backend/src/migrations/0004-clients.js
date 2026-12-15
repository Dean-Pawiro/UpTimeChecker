import { DataTypes, QueryTypes } from 'sequelize';
import { addColumnIfMissing, addIndexIfMissing, removeColumnIfPresent } from './helpers.js';

// Turns each contact into a client of the monitor's owner. An owner's contacts
// with the same email address become one client. Monitors that already have a
// client are skipped, so this can safely run again.
async function convertContacts(sequelize) {
  const contacts = await sequelize.query(
    `SELECT c.monitorId, TRIM(c.name) AS name, TRIM(c.email) AS email, m.userId
       FROM ContactInfos c JOIN monitors m ON m.id = c.monitorId
      WHERE m.clientId IS NULL ORDER BY c.id`,
    { type: QueryTypes.SELECT },
  );

  for (const { monitorId, name, email, userId } of contacts) {
    const [existing] = await sequelize.query(
      'SELECT id FROM clients WHERE userId = ? AND LOWER(email) = LOWER(?) ORDER BY id LIMIT 1',
      { replacements: [userId, email], type: QueryTypes.SELECT },
    );
    let clientId = existing?.id;
    if (!clientId) {
      [clientId] = await sequelize.query(
        "INSERT INTO clients (userId, name, email, language, createdAt, updatedAt) VALUES (?, ?, ?, 'nl', NOW(), NOW())",
        { replacements: [userId, name, email], type: QueryTypes.INSERT },
      );
    }
    await sequelize.query('UPDATE monitors SET clientId = ? WHERE id = ?', {
      replacements: [clientId, monitorId],
    });
  }
}

export async function up({ context: queryInterface }) {
  await queryInterface.createTable('clients', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING(255), allowNull: false },
    email: { type: DataTypes.STRING(255), allowNull: false },
    website: { type: DataTypes.STRING(255), allowNull: true },
    cc: { type: DataTypes.TEXT, allowNull: true },
    language: { type: DataTypes.STRING(2), allowNull: false, defaultValue: 'nl' },
    notes: { type: DataTypes.TEXT, allowNull: true },
    createdAt: { type: DataTypes.DATE, allowNull: false },
    updatedAt: { type: DataTypes.DATE, allowNull: false },
  });
  await addIndexIfMissing(queryInterface, 'clients', ['userId'], { name: 'clients_user_id' });

  await addColumnIfMissing(queryInterface, 'monitors', 'clientId', {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: 'clients', key: 'id' },
    onDelete: 'SET NULL',
    onUpdate: 'CASCADE',
  });

  // Lets the database calculate uptime from the index alone.
  await addIndexIfMissing(queryInterface, 'monitor_check_logs', ['monitorId', 'checkedAt', 'status'], {
    name: 'monitor_check_logs_uptime',
  });

  // `ContactInfos` stays until v2 is confirmed to work.
  await convertContacts(queryInterface.sequelize);
}

export async function down({ context: queryInterface }) {
  const indexes = await queryInterface.showIndex('monitor_check_logs');
  if (indexes.some((index) => index.name === 'monitor_check_logs_uptime')) {
    await queryInterface.removeIndex('monitor_check_logs', 'monitor_check_logs_uptime');
  }
  await removeColumnIfPresent(queryInterface, 'monitors', 'clientId');
  await queryInterface.dropTable('clients');
}
