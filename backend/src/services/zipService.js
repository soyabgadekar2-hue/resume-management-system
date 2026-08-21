const fs = require('fs');
const archiver = require('archiver');
const { resolveAbsoluteFilePath, normalizeRelativeFilePath } = require('../utils/fileUtils');

const createZipFromResumeRecords = async (resumeRecords, zipOutput) => {
  const archive = archiver('zip', { zlib: { level: 9 } });

  archive.on('error', (error) => {
    throw error;
  });

  archive.pipe(zipOutput);

  for (const resume of resumeRecords) {
    const absolutePath = resolveAbsoluteFilePath(resume.file_path);
    if (!fs.existsSync(absolutePath)) {
      continue;
    }

    const fileName = normalizeRelativeFilePath(resume.original_name || resume.stored_name || 'resume');
    archive.file(absolutePath, { name: fileName });
  }

  await archive.finalize();
  return true;
};

module.exports = {
  createZipFromResumeRecords
};
