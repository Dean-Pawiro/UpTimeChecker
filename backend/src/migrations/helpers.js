// MySQL commits each schema change on its own, so a migration that stops halfway
// is run again from the top. These helpers make every step safe to repeat.
export async function addColumnIfMissing(queryInterface, table, column, definition) {
  const columns = await queryInterface.describeTable(table);
  if (columns[column]) return;
  await queryInterface.addColumn(table, column, definition);
}

export async function removeColumnIfPresent(queryInterface, table, column) {
  const columns = await queryInterface.describeTable(table);
  if (!columns[column]) return;
  await queryInterface.removeColumn(table, column);
}

export async function addIndexIfMissing(queryInterface, table, fields, options) {
  const indexes = await queryInterface.showIndex(table);
  if (indexes.some((index) => index.name === options.name)) return;
  await queryInterface.addIndex(table, fields, options);
}
