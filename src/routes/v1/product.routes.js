const express = require('express');
const router = express.Router();
const productController = require('../../controllers/product.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/role');
const { validate } = require('../../middleware/validation');
const { ROLES } = require('../../constants/roles');
const {
  createProductSchema,
  updateProductSchema,
  updateProductStockSchema
} = require('../../validators/product.validator');

router.use(authenticate);

router.post('/', authorize(ROLES.ADMIN), validate(createProductSchema), productController.createProduct);
router.get('/', authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER), productController.getProducts);
router.get('/:id', authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER), productController.getProductById);
router.patch('/:id', authorize(ROLES.ADMIN), validate(updateProductSchema), productController.updateProduct);
router.delete('/:id', authorize(ROLES.ADMIN), productController.deleteProduct);

router.patch('/:id/stock', authorize(ROLES.ADMIN), validate(updateProductStockSchema), productController.updateStock);

module.exports = router;
