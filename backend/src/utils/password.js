import bcrypt from 'bcryptjs';

const COST = 12;

export const hashPassword = (password) => bcrypt.hash(password, COST);

export const comparePassword = (password, hash) => bcrypt.compare(password, hash);

// Older accounts were hashed at a lower cost.
export const needsRehash = (hash) => bcrypt.getRounds(hash) < COST;

// Compared against when an account does not exist, so that the response time does
// not reveal which email addresses have one.
export const DUMMY_HASH = bcrypt.hashSync('no account uses this', COST);
