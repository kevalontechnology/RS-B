const express = require('express');
const router = express.Router();
const routeController = require('../../controllers/route.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/role');
const { validate } = require('../../middleware/validation');
const { ROLES } = require('../../constants/roles');
const {
  createRouteSchema,
  updateRouteSchema,
  assignRouteSalesmanSchema,
  updateRouteCustomersSchema
} = require('../../validators/route.validator');

router.use(authenticate);

router.post('/', authorize(ROLES.ADMIN), validate(createRouteSchema), routeController.createRoute);
router.get('/', authorize(ROLES.ADMIN, ROLES.SALESMAN), routeController.getRoutes);
router.get('/:id', authorize(ROLES.ADMIN, ROLES.SALESMAN), routeController.getRouteById);
router.patch('/:id', authorize(ROLES.ADMIN), validate(updateRouteSchema), routeController.updateRoute);
router.delete('/:id', authorize(ROLES.ADMIN), routeController.deleteRoute);

router.patch('/:id/assign-salesman', authorize(ROLES.ADMIN), validate(assignRouteSalesmanSchema), routeController.assignSalesman);
router.patch('/:id/customers', authorize(ROLES.ADMIN), validate(updateRouteCustomersSchema), routeController.updateRouteCustomers);
router.get('/:id/performance', authorize(ROLES.ADMIN, ROLES.SALESMAN), routeController.getRoutePerformance);

module.exports = router;
