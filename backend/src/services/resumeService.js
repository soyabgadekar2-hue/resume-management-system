const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const { randomUUID } = require('crypto');
const db = require('../config/db');
const { AppError } = require('../middleware/errorMiddleware');
const { generateStoredFileName, resolveAbsoluteFilePath, normalizeRelativeFilePath, validateResumeFile } = require('../utils/fileUtils');

const listMyResumes = async (userId) => {
  const [rows] = await db.execute(
    'SELECT id, user_id, original_name, stored_name, file_path, file_type, file_size, uploaded_at FROM resumes WHERE user_id = ? ORDER BY uploaded_at DESC',
    [userId]
  );
  return rows;
};

const getResumeByIdForUser = async (resumeId, userId) => {
  const [rows] = await db.execute(
    'SELECT * FROM resumes WHERE id = ? AND user_id = ?',
    [resumeId, userId]
  );

  if (!rows.length) {
    throw new AppError(404, 'Resume not found for this user.');
  }

  return rows[0];
};

const createResumeRecord = async ({ userId, file }) => {
  validateResumeFile(file);

  const resumeId = randomUUID();
  const originalName = file.originalname;
  const storedName = generateStoredFileName(originalName);
  const relativeFilePath = `resumes/${storedName}`;
  const fullPath = path.resolve(__dirname, '../../', relativeFilePath);

  await fs.promises.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.promises.writeFile(fullPath, file.buffer);

  const [result] = await db.execute(
  `INSERT INTO resumes (id, user_id, original_name, stored_name, file_path, file_type, file_size, uploaded_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
  [resumeId, userId, originalName, storedName, relativeFilePath, file.mimetype, file.size]
);

  return {
    id: resumeId,
    user_id: userId,
    original_name: originalName,
    stored_name: storedName,
    file_path: relativeFilePath,
    file_type: file.mimetype,
    file_size: file.size,
    uploaded_at: new Date()
  };
};

const deleteResumeById = async (resumeId, userId) => {
  const resume = await getResumeByIdForUser(resumeId, userId);
  const absolutePath = resolveAbsoluteFilePath(resume.file_path);

  if (fs.existsSync(absolutePath)) {
    await fs.promises.unlink(absolutePath);
  }

  await db.execute('DELETE FROM resumes WHERE id = ? AND user_id = ?', [resumeId, userId]);

  return resume;
};

const getResumeForDownload = async (resumeId, userId) => {
  const resume = await getResumeByIdForUser(resumeId, userId);
  const absolutePath = resolveAbsoluteFilePath(resume.file_path);

  if (!fs.existsSync(absolutePath)) {
    throw new AppError(404, 'Resume file not found on disk.');
  }

  return { resume, absolutePath };
};

const listAllResumesForAdmin = async ({ page = 1, limit = 20 }) => {
  const safePage = Math.max(1, Number(page));
  const safeLimit = Math.min(100, Math.max(1, Number(limit)));
  const offset = (safePage - 1) * safeLimit;

  const [rows] = await db.execute(
    `SELECT r.*, u.name as user_name, u.email as user_email
     FROM resumes r
     INNER JOIN users u ON u.id = r.user_id
     ORDER BY r.uploaded_at DESC
     LIMIT ? OFFSET ?`,
    [safeLimit, offset]
  );

  const [countRows] = await db.execute('SELECT COUNT(*) as total FROM resumes');
  return {
    resumes: rows,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total: Number(countRows[0].total),
      pages: Math.ceil(Number(countRows[0].total) / safeLimit)
    }
  };
};

const getAdminResumeById = async (resumeId) => {
  const [rows] = await db.execute(
    `SELECT r.*, u.name as user_name, u.email as user_email
     FROM resumes r
     INNER JOIN users u ON u.id = r.user_id
     WHERE r.id = ?`,
    [resumeId]
  );

  if (!rows.length) {
    throw new AppError(404, 'Resume not found.');
  }

  return rows[0];
};

const deleteAdminResumeById = async (resumeId) => {
  const resume = await getAdminResumeById(resumeId);
  const absolutePath = resolveAbsoluteFilePath(resume.file_path);

  if (fs.existsSync(absolutePath)) {
    await fs.promises.unlink(absolutePath);
  }

  await db.execute('DELETE FROM resumes WHERE id = ?', [resumeId]);
  return resume;
};

const buildZipArchive = async (resumeIds) => {
  const placeholders = resumeIds.map(() => '?').join(',');
  const [rows] = await db.execute(
    `SELECT * FROM resumes WHERE id IN (${placeholders})`,
    resumeIds
  );

  if (!rows.length) {
    throw new AppError(404, 'No valid resumes found for ZIP creation.');
  }

  const validRecords = [];
  for (const row of rows) {
    const absolutePath = resolveAbsoluteFilePath(row.file_path);
    if (fs.existsSync(absolutePath)) {
      validRecords.push({ ...row, absolutePath });
    }
  }

  if (!validRecords.length) {
    throw new AppError(404, 'No accessible resume files were found to zip.');
  }

  return validRecords;
};

const zipResumes = async (resumeIds, archiveOutput) => {
  const selectedResumes = await buildZipArchive(resumeIds);
  const archive = archiver('zip', { zlib: { level: 9 } });

  archive.on('warning', (err) => {
    if (err.code === 'ENOENT') {
      throw err;
    }
  });

  archive.on('error', (err) => {
    throw err;
  });

  archive.pipe(archiveOutput);

  for (const resume of selectedResumes) {
    const safeName = normalizeRelativeFilePath(resume.original_name || resume.stored_name);
    archive.file(resume.absolutePath, { name: safeName });
  }

  await archive.finalize();
  return selectedResumes;
};

module.exports = {
  listMyResumes,
  getResumeByIdForUser,
  createResumeRecord,
  deleteResumeById,
  getResumeForDownload,
  listAllResumesForAdmin,
  getAdminResumeById,
  deleteAdminResumeById,
  zipResumes,
  buildZipArchive
};
