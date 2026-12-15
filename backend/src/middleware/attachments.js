import multer from 'multer';
import { toAttachment } from '../utils/attachments.js';

const MB = 1024 * 1024;
const MAX_FILE_BYTES = 10 * MB;
const MAX_TOTAL_BYTES = 20 * MB;
const MAX_FILES = 10;

// Files stay in memory until the email is sent, so nothing is left on the server.
const upload = multer({
  storage: multer.memoryStorage(),
  defParamCharset: 'utf8',
  limits: { fileSize: MAX_FILE_BYTES, files: MAX_FILES, fields: 1, fieldSize: 50 * 1024 },
}).array('files');

const UPLOAD_ERRORS = {
  LIMIT_FILE_SIZE: 'A file can be at most 10 MB',
  LIMIT_FILE_COUNT: `You can attach at most ${MAX_FILES} files`,
};
const TOO_LARGE = 'The files can be at most 20 MB together';

const receiveFiles = (req, res) => new Promise((resolve, reject) => {
  upload(req, res, (error) => (error ? reject(error) : resolve()));
});

// Reads a form with an `update` field (JSON) and `files`. Puts the fields in
// `req.body` and the checked files in `req.attachments`.
export async function readUpdateForm(req, res, next) {
  // The margin is for the other fields and the separators between the files.
  if (Number(req.get('content-length')) > MAX_TOTAL_BYTES + MB) {
    return res.status(413).json({ error: TOO_LARGE });
  }

  try {
    await receiveFiles(req, res);
    req.body = JSON.parse(req.body.update);
  } catch (error) {
    return res.status(400).json({ error: UPLOAD_ERRORS[error.code] || 'The form could not be read' });
  }

  const files = req.files || [];
  if (files.reduce((total, file) => total + file.size, 0) > MAX_TOTAL_BYTES) {
    return res.status(413).json({ error: TOO_LARGE });
  }
  req.attachments = files.map(toAttachment);
  const refused = req.attachments.find((attachment) => attachment.error);
  if (refused) {
    return res.status(400).json({ error: refused.error });
  }
  return next();
}
