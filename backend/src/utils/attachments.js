import path from 'node:path';

const MAX_NAME_LENGTH = 150;
const ZIP_START = [0x50, 0x4b, 0x03, 0x04];

const startsWith = (content, bytes) => content.subarray(0, bytes.length).equals(Buffer.from(bytes));

// Office files are zip files. The names of the files inside are always readable.
const isOfficeFile = (mainPart) => (content) => (
  startsWith(content, ZIP_START) && content.includes(mainPart) && !content.includes('vbaProject.bin')
);

// Text has no control characters other than tabs and line ends.
const isPlainText = (content) => !content.some((byte) => byte < 32 && ![9, 10, 13].includes(byte));

const isPdf = (content) => startsWith(content, Buffer.from('%PDF-'));
const isPng = (content) => startsWith(content, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const isJpeg = (content) => startsWith(content, [0xff, 0xd8, 0xff]);

const OFFICE = 'application/vnd.openxmlformats-officedocument';
const TYPES = {
  '.pdf': { contentType: 'application/pdf', matches: isPdf },
  '.png': { contentType: 'image/png', matches: isPng },
  '.jpg': { contentType: 'image/jpeg', matches: isJpeg },
  '.jpeg': { contentType: 'image/jpeg', matches: isJpeg },
  '.xlsx': { contentType: `${OFFICE}.spreadsheetml.sheet`, matches: isOfficeFile('xl/workbook.xml') },
  '.docx': { contentType: `${OFFICE}.wordprocessingml.document`, matches: isOfficeFile('word/document.xml') },
  '.csv': { contentType: 'text/csv', matches: isPlainText },
};

function splitName(name) {
  const extension = path.extname(name);
  const base = path.basename(name, extension).replace(/[\p{Cc}\p{Cf}/\\:*?"<>|]/gu, '_');
  return { base: base.slice(0, MAX_NAME_LENGTH), extension: extension.slice(1).toLowerCase() };
}

// Turns an uploaded file into an email attachment, or returns { error }.
export function toAttachment({ originalname, buffer }) {
  const { base, extension } = splitName(originalname);
  const filename = `${base}.${extension}`;
  const type = Object.hasOwn(TYPES, `.${extension}`) && TYPES[`.${extension}`];
  if (!type) {
    return { error: `"${filename}" cannot be attached. Use pdf, png, jpg, xlsx, docx or csv.` };
  }
  if (buffer.length === 0 || !type.matches(buffer)) {
    return { error: `"${filename}" is empty, damaged or not really a ${extension} file.` };
  }
  return { filename, content: buffer, contentType: type.contentType };
}
