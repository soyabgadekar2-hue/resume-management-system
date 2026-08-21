const multer = require('multer');
const path = require('path');

const fileFilter = (req, file, cb) => {
  const allowed = ['.pdf', '.doc', '.docx'];
  const allowedMimeTypes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

 const ext = path.extname(file.originalname || '').toLowerCase();

console.log('UPLOAD DEBUG:', {
  originalname: file.originalname,
  mimetype: file.mimetype,
  extension: ext
});

if (!allowed.includes(ext) || !allowedMimeTypes.includes(file.mimetype)) {
    return cb(new Error('Only PDF, DOC, and DOCX files are allowed.'), false);
  }

  cb(null, true);
};

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: Number(process.env.MAX_FILE_SIZE || 5 * 1024 * 1024)
  }
});

module.exports = upload;
