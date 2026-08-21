const fs = require('fs');
const { body } = require('express-validator');
const { listMyResumes, getResumeByIdForUser, createResumeRecord, deleteResumeById, getResumeForDownload, listAllResumesForAdmin, getAdminResumeById, deleteAdminResumeById, zipResumes } = require('../services/resumeService');
const { AppError } = require('../middleware/errorMiddleware');

const uploadResumeValidation = [
  body('resume').optional()
];

const getUserResumes = async (req, res, next) => {
  try {
    const resumes = await listMyResumes(req.user.id);
    res.json({ success: true, data: resumes });
  } catch (error) {
    next(error);
  }
};

const getSingleUserResume = async (req, res, next) => {
  try {
    const resume = await getResumeByIdForUser(req.params.id, req.user.id);
    res.json({ success: true, data: resume });
  } catch (error) {
    next(error);
  }
};

const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError(400, 'Please upload a resume file.');
    }

    const resume = await createResumeRecord({ userId: req.user.id, file: req.file });

    res.status(201).json({
      success: true,
      message: 'Resume uploaded successfully.',
      data: resume
    });
  } catch (error) {
    next(error);
  }
};

const downloadUserResume = async (req, res, next) => {
  try {
    const { resume, absolutePath } = await getResumeForDownload(req.params.id, req.user.id);
    res.download(absolutePath, resume.original_name);
  } catch (error) {
    next(error);
  }
};

const deleteUserResume = async (req, res, next) => {
  try {
    const resume = await deleteResumeById(req.params.id, req.user.id);
    res.json({
      success: true,
      message: 'Resume deleted successfully.',
      data: resume
    });
  } catch (error) {
    next(error);
  }
};

const getAllResumesAdmin = async (req, res, next) => {
  try {
    const page = req.query.page || 1;
    const limit = req.query.limit || 20;
    const data = await listAllResumesForAdmin({ page, limit });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getSingleResumeAdmin = async (req, res, next) => {
  try {
    const resume = await getAdminResumeById(req.params.id);
    res.json({ success: true, data: resume });
  } catch (error) {
    next(error);
  }
};

const downloadResumeAdmin = async (req, res, next) => {
  try {
    const resume = await getAdminResumeById(req.params.id);
    const fullPath = require('../utils/fileUtils').resolveAbsoluteFilePath(resume.file_path);

    if (!fs.existsSync(fullPath)) {
      throw new AppError(404, 'Resume file not found.');
    }

    res.download(fullPath, resume.original_name);
  } catch (error) {
    next(error);
  }
};

const deleteResumeAdmin = async (req, res, next) => {
  try {
    const resume = await deleteAdminResumeById(req.params.id);
    res.json({
      success: true,
      message: 'Resume deleted by admin successfully.',
      data: resume
    });
  } catch (error) {
    next(error);
  }
};

const zipDownloadAdmin = async (req, res, next) => {
  try {
    const { resumeIds } = req.body || {};

    if (!Array.isArray(resumeIds) || resumeIds.length === 0) {
      throw new AppError(400, 'resumeIds array is required.');
    }

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="resumes.zip"');

    await zipResumes(resumeIds, res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadResume,
  getUserResumes,
  getSingleUserResume,
  downloadUserResume,
  deleteUserResume,
  getAllResumesAdmin,
  getSingleResumeAdmin,
  downloadResumeAdmin,
  deleteResumeAdmin,
  zipDownloadAdmin,
  uploadResumeValidation
};
