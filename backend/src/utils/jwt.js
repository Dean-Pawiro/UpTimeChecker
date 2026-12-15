import jwt from 'jsonwebtoken';

const ALGORITHM = 'HS256';

// The role is left out on purpose: every request looks it up in the database.
export const generateToken = (userId) => (
  jwt.sign({ userId }, process.env.JWT_SECRET, { algorithm: ALGORITHM, expiresIn: '24h' })
);

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: [ALGORITHM] });
  } catch (_err) {
    return null;
  }
};
