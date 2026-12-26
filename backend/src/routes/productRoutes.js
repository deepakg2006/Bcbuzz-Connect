const express = require('express');
const productController = require('../controllers/productController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createProductSchema, updateProductSchema } = require('../validators/productValidator');

const router = express.Router();

router.get('/', productController.listProducts);
router.get('/:identifier', productController.getProductBySlugOrId);
router.post('/', authenticate, authorize('admin'), validate(createProductSchema), productController.createProduct);
router.put('/:id', authenticate, authorize('admin'), validate(updateProductSchema), productController.updateProduct);

module.exports = router;
