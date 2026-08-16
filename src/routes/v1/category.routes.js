const express = require('express');
const router = express.Router();
const categoryController = require('../../controllers/category.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/role');
const { validate } = require('../../middleware/validation');
const { ROLES } = require('../../constants/roles');
const {
  createCategorySchema,
  updateCategorySchema
} = require('../../validators/category.validator');

router.use(authenticate);

router.post('/', authorize(ROLES.ADMIN), validate(createCategorySchema), categoryController.createCategory);
router.get('/', authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER), categoryController.getCategories);
router.get('/:id', authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER), categoryController.getCategoryById);
router.patch('/:id', authorize(ROLES.ADMIN), validate(updateCategorySchema), categoryController.updateCategory);
router.delete('/:id', authorize(ROLES.ADMIN), categoryController.deleteCategory);

module.exports = router;
