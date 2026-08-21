const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const allowedMimeTypes = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-word.document.macroEnabled.12',
  'application/vnd.ms-word'
]);

const allowedExtensions = new Set(['.pdf', '.doc', '.docx']);

const ensureResumeDirectory = (directoryPath) => {
  fs.mkdirSync(directoryPath, { recursive: true });
};

const generateStoredFileName = (originalName) => {
  const ext = path.extname(originalName).toLowerCase();
  const timestamp = Date.now();
  const uniqueId = uuidv4();
  return `${timestamp}_${uniqueId}${ext}`;
};

const validateResumeFile = (file) => {
  if (!file) {
    throw new Error('No resume file uploaded.');
  }

  const fileExt = path.extname(file.originalname || '').toLowerCase();

  if (!allowedExtensions.has(fileExt)) {
    throw new Error('Only .pdf, .doc and .docx files are allowed.');
  }

  if (!allowedMimeTypes.has(file.mimetype)) {
    throw new Error('Invalid file type. Please upload a PDF, DOC or DOCX file.');
  }

  if ((file.size || 0) > Number(process.env.MAX_FILE_SIZE || 5 * 1024 * 1024)) {
    throw new Error('File is too large. Maximum allowed size is 5MB.');
  }

  if (!file.buffer || !file.buffer.length) {
    throw new Error('Uploaded file is empty.');
  }

  const header = file.buffer.subarray(0, 4);
  const pdfHeader = Buffer.from('%PDF');
  const docHeader = Buffer.from([0x50, 0x4B, 0x03, 0x04]);
  const docxHeader = Buffer.from([0x50, 0x4B, 0x03, 0x04]);

  const isPdf = header.length >= 4 && header.slice(0, 4).equals(pdfHeader);
  const isDocOrDocx = header.length >= 4 && header.slice(0, 4).equals(docHeader);

  if (!isPdf && !isDocOrDocx) {
    throw new Error('File signature does not match a valid PDF/DOC/DOCX file.');
  }

  return true;
};

const resolveAbsoluteFilePath = (relativePath) => {
  const baseDir = path.resolve(__dirname, '../../');
  const resolved = path.resolve(baseDir, relativePath);

  if (!resolved.startsWith(baseDir)) {
    throw new Error('Invalid file path.');
  }

  return resolved;
};

const normalizeRelativeFilePath = (relativePath) => {
  return relativePath.replace(/\\/g, '/');
};

module.exports = {
  allowedExtensions,
  allowedMimeTypes,
  ensureResumeDirectory,
  generateStoredFileName,
  validateResumeFile,
  resolveAbsoluteFilePath,
  normalizeRelativeFilePath
};
