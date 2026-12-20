import { Router } from 'express';
import { asyncHandler } from '../utils/http';
import { readUser, requireAuth } from '../middleware/auth';
import { checkoutSchema } from '../validators/schemas';
import * as shop from '../services/shop.service';

const router = Router();
router.use(readUser);

router.get('/store', asyncHandler(async (_req, res) => res.json(await shop.publicStore())));

router.get('/products', asyncHandler(async (_req, res) => res.json(await shop.listProducts())));

router.get('/products/top', asyncHandler(async (_req, res) => res.json(await shop.listTopProducts())));

router.get('/discounts', asyncHandler(async (_req, res) => res.json(await shop.listDiscounts())));

// Checkout works signed in or as a guest (guest must send name + email)
router.post('/orders', asyncHandler(async (req, res) => {
  const input = checkoutSchema.parse(req.body);
  res.status(201).json(await shop.createOrder(input, req.user));
}));

router.get('/orders/mine', requireAuth, asyncHandler(async (req, res) => {
  res.json(await shop.myOrders(req.user!.id));
}));

export default router;
