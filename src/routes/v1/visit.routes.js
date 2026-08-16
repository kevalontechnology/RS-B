const express = require('express');
const router = express.Router();
const visitController = require('../../controllers/visit.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/role');
const { validate } = require('../../middleware/validation');
const { ROLES } = require('../../constants/roles');
const { startVisitSchema, completeVisitSchema } = require('../../validators/visit.validator');

router.use(authenticate);

router.post('/start', authorize(ROLES.ADMIN, ROLES.SALESMAN), validate(startVisitSchema), visitController.startVisit);
router.patch('/:id/complete', authorize(ROLES.ADMIN, ROLES.SALESMAN), validate(completeVisitSchema), visitController.completeVisit);
router.get('/today', authorize(ROLES.ADMIN, ROLES.SALESMAN), visitController.getTodayVisits);
router.get('/history', authorize(ROLES.ADMIN, ROLES.SALESMAN), visitController.getVisitHistory);

module.exports = router;
