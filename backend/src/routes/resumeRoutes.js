const express = require('express');
const { getUserResumes, getSingleUserResume, uploadResume, downloadUserResume, deleteUserResume } = require('../controllers/resumeController');
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.post('/', upload.single('resume'), uploadResume);
router.get('/my', getUserResumes);
router.get('/:id', getSingleUserResume);
router.get('/:id/download', downloadUserResume);
router.delete('/:id', deleteUserResume);

module.exports = router;
