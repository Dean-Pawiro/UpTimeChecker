import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const LoginFailure = sequelize.define('LoginFailure', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  // A hash of the visitor and the account they tried to log in to.
  attemptKey: {
    type: DataTypes.STRING(64),
    allowNull: false,
  },
}, {
  tableName: 'login_failures',
  timestamps: true,
  updatedAt: false,
});

export default LoginFailure;
