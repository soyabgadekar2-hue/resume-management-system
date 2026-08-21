const express = require('express');
const { getAllUsers, getAllUsersAdmin } = require('../controllers/adminController');
const { getAllResumesAdmin, getSingleResumeAdmin, downloadResumeAdmin, deleteResumeAdmin, zipDownloadAdmin } = require('../controllers/resumeController');
const authMiddleware = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(authMiddleware, authorizeRoles('admin'));

router.get('/users', getAllUsersAdmin);
router.get('/resumes', getAllResumesAdmin);
router.get('/resumes/:id', getSingleResumeAdmin);
router.get('/resumes/:id/download', downloadResumeAdmin);
router.delete('/resumes/:id', deleteResumeAdmin);
router.post('/resumes/zip', zipDownloadAdmin);

module.exports = router;
