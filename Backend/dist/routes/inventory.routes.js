import { Router } from 'express';
import { createItem, getItems, getItemById, updateItem, updateStock, deleteItem, getDashboardStats, getTransactions } from '../controllers/inventory.controller.js';
import { authenticateToken } from '../middleware/auth.js';
const router = Router();
// Apply auth middleware to all inventory routes
router.use(authenticateToken);
router.get('/', getItems);
router.get('/stats', getDashboardStats);
router.get('/transactions', getTransactions);
router.get('/:id', getItemById);
router.post('/', createItem);
router.put('/:id', updateItem);
router.post('/:id/stock', updateStock);
router.delete('/:id', deleteItem);
export default router;
