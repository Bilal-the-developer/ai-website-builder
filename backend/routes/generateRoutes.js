const express = require('express');
const {
  generateWebsite,
  listProjects,
  getProject,
  downloadProject,
} = require('../controllers/generateController');

const router = express.Router();

router.post('/generate', generateWebsite);
router.get('/projects', listProjects);
router.get('/projects/:id', getProject);
router.get('/projects/:id/download', downloadProject);

module.exports = router;
