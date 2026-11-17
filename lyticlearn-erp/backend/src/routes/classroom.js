const express = require('express');
const {
  getCourses,
  getPosts,
  createPost,
  submitAssignment,
  getPostSubmissions,
  gradeSubmission,
  getPeople,
} = require('../controllers/classroomController');
const { authenticate } = require('../middleware/authenticate');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/courses', getCourses);
router.get('/posts', getPosts);
router.post('/posts', createPost);
router.post('/posts/:postId/submit', submitAssignment);
router.get('/posts/:postId/submissions', getPostSubmissions);
router.post('/submissions/:submissionId/grade', gradeSubmission);
router.get('/people', getPeople);

module.exports = router;
