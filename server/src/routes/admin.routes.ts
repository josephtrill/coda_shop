import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../utils/http';
import { blockDemoWrites, readUser, requireAdmin } from '../middleware/auth';
import { discountSchema, discountToggleSchema, productFormSchema, restockSchema, storeSchema } from '../validators/schemas';
import { removeUpload, uploadImage } from '../middleware/upload';
import * as admin from '../services/admin.service';
import { publicStore } from '../services/shop.service';

const router = Router();
// Every admin route: read cookie → must be admin → demo can only read
router.use(readUser, requireAdmin, blockDemoWrites);

const idParam = z.coerce.number().int().positive();

// If saving a product fails after its photo was uploaded, delete the photo so it doesn't pile up.
async function cleanupOnError<T>(file: Express.Multer.File | undefined, fn: () => Promise<T>) {
  try {
    return await fn();
  } catch (err) {
    if (file) removeUpload(`/api/uploads/${file.filename}`);
    throw err;
  }
}

// Overview + Analytics  (?range=7d or 30d)
router.get('/stats', asyncHandler(async (req, res) => {
  const range = z.enum(['7d', '30d']).catch('7d').parse(req.query.range);
  res.json(await admin.stats(range));
}));

// Orders  (?status=all | to_fulfill | pending | fulfilled)
router.get('/orders', asyncHandler(async (req, res) => {
  const status = z.enum(['all', 'to_fulfill', 'pending', 'fulfilled']).catch('all').parse(req.query.status);
  res.json(await admin.listOrders(status));
}));
router.patch('/orders/:id/fulfill', asyncHandler(async (req, res) => {
  res.json(await admin.fulfillOrder(idParam.parse(req.params.id)));
}));

// Products
router.get('/products', asyncHandler(async (_req, res) => res.json(await admin.listAdminProducts())));
router.post('/products', uploadImage, asyncHandler(async (req, res) => {
  const result = await cleanupOnError(req.file, async () => {
    const p = productFormSchema.parse(req.body);
    return admin.createProduct(p, req.file ? `/api/uploads/${req.file.filename}` : null);
  });
  res.status(201).json(result);
}));
router.patch('/products/:id', uploadImage, asyncHandler(async (req, res) => {
  const result = await cleanupOnError(req.file, async () => {
    const p = productFormSchema.parse(req.body);
    return admin.updateProduct(idParam.parse(req.params.id), p, req.file ? `/api/uploads/${req.file.filename}` : null, p.removeImage === 'true');
  });
  res.json(result);
}));
router.delete('/products/:id', asyncHandler(async (req, res) => {
  res.json(await admin.removeProduct(idParam.parse(req.params.id)));
}));
router.patch('/products/:id/restock', asyncHandler(async (req, res) => {
  const { amount } = restockSchema.parse(req.body);
  res.json(await admin.restock(idParam.parse(req.params.id), amount));
}));

// Customers  (?q=search)
router.get('/customers', asyncHandler(async (req, res) => {
  res.json(await admin.listCustomers(typeof req.query.q === 'string' ? req.query.q : ''));
}));

// Discounts
router.get('/discounts', asyncHandler(async (_req, res) => res.json(await admin.listDiscounts())));
router.post('/discounts', asyncHandler(async (req, res) => {
  res.status(201).json(await admin.createDiscount(discountSchema.parse(req.body)));
}));
router.patch('/discounts/:id', asyncHandler(async (req, res) => {
  const id = idParam.parse(req.params.id);
  if (req.body && typeof req.body === 'object' && 'active' in req.body) {
    const { active } = discountToggleSchema.parse(req.body);
    return res.json(await admin.setDiscountActive(id, active));
  }
  res.json(await admin.updateDiscount(id, discountSchema.parse(req.body)));
}));
router.delete('/discounts/:id', asyncHandler(async (req, res) => {
  res.json(await admin.removeDiscount(idParam.parse(req.params.id)));
}));

// Online store + Store settings
router.get('/store', asyncHandler(async (_req, res) => res.json(await publicStore())));
router.patch('/store', asyncHandler(async (req, res) => {
  await admin.updateStore(storeSchema.parse(req.body));
  res.json(await publicStore());
}));

export default router;
