import express from 'express';
import {
    addProduct,
    deleteProduct,
    getDiscountProducts,
    getProducts,
    getProductsByCategory,
    getProductsById,
    getRelatedProductsByCategory,
    incrementProductClicks,
    updateProduct,
    updateProductOrder
} from "../../controllers/products.controller.js";
import upload from "../../middleware/multerConfig.js";
import { requireAdmin, requireAuth } from "../../middleware/authMiddleware.js";

const router = express.Router();

// ✅ Specific routes FIRST — before any /:id catch-all
router.get('/products', getProducts);
router.get('/products/discount', getDiscountProducts);
router.get('/products/category/:categoryId', getProductsByCategory);
router.get('/related-products/category/:categoryId', getRelatedProductsByCategory);

// ✅ PATCH specific sub-routes before /:id
router.patch('/products/:id/order', updateProductOrder);        // 👈 fixed slash, moved up
router.patch('/products/:id/click', incrementProductClicks);

// ✅ /:id routes AFTER all specific ones
router.get('/products/:id', getProductsById);
router.post('/products', requireAuth, requireAdmin, upload.array("images", 10), addProduct);
router.put('/products/:id', requireAuth, requireAdmin, upload.array("images", 10), updateProduct);
router.delete('/products/:id', requireAuth, requireAdmin, deleteProduct);

export default router;