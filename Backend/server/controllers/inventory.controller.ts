import { Response } from 'express';
import prisma from '../config/db.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

export const createItem = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name, sku, description, category, quantity, price, minStockLevel, supplier } = req.body;

    if (!name || !sku || !category) {
       res.status(400).json({ error: 'Name, SKU, and Category are required' });
       return;
    }

    if (!req.user) {
       res.status(401).json({ error: 'Unauthorized' });
       return;
    }

    const existingItem = await prisma.inventoryItem.findFirst({
      where: { sku }
    });

    if (existingItem) {
       res.status(400).json({ error: `An item with SKU ${sku} already exists` });
       return;
    }

    const item = await prisma.inventoryItem.create({
      data: {
        name,
        sku,
        description,
        category,
        quantity: quantity !== undefined ? parseInt(quantity) : 0,
        price: price !== undefined ? parseFloat(price) : 0.0,
        minStockLevel: minStockLevel !== undefined ? parseInt(minStockLevel) : 5,
        supplier,
        userId: req.user.id,
      }
    });

    if (item.quantity > 0) {
      await prisma.inventoryTransaction.create({
        data: {
          type: 'IN',
          quantity: item.quantity,
          note: 'Initial stock intake',
          itemId: item.id,
          userId: req.user.id,
        }
      });
    }

    res.status(201).json({
      message: 'Inventory item created successfully',
      item
    });
  } catch (error) {
    console.error('Create item error:', error);
    res.status(500).json({ error: 'Something went wrong while creating the item' });
  }
};

export const getItems = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
       res.status(401).json({ error: 'Unauthorized' });
       return;
    }

    const { search, category, status, sortBy } = req.query;

    const whereClause: any = {
      userId: req.user.id
    };

    if (search) {
      whereClause.OR = [
        { name: { contains: search as string } },
        { sku: { contains: search as string } },
        { description: { contains: search as string } }
      ];
    }

    if (category && category !== 'All') {
      whereClause.category = category as string;
    }

    if (status) {
      if (status === 'low') {
        whereClause.quantity = {
          gt: 0,
          lte: prisma.inventoryItem.fields.minStockLevel
        };
      } else if (status === 'out') {
        whereClause.quantity = 0;
      } else if (status === 'ok') {
        whereClause.quantity = {
          gt: prisma.inventoryItem.fields.minStockLevel
        };
      }
    }

    let orderBy: any = { updatedAt: 'desc' };
    if (sortBy) {
      if (sortBy === 'name_asc') orderBy = { name: 'asc' };
      else if (sortBy === 'name_desc') orderBy = { name: 'desc' };
      else if (sortBy === 'quantity_asc') orderBy = { quantity: 'asc' };
      else if (sortBy === 'quantity_desc') orderBy = { quantity: 'desc' };
      else if (sortBy === 'price_asc') orderBy = { price: 'asc' };
      else if (sortBy === 'price_desc') orderBy = { price: 'desc' };
    }

    const items = await prisma.inventoryItem.findMany({
      where: whereClause,
      orderBy
    });

    res.json({ items });
  } catch (error) {
    console.error('Get items error:', error);
    res.status(500).json({ error: 'Something went wrong while fetching inventory items' });
  }
};

export const getItemById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
       res.status(400).json({ error: 'Invalid item ID' });
       return;
    }

    if (!req.user) {
       res.status(401).json({ error: 'Unauthorized' });
       return;
    }

    const item = await prisma.inventoryItem.findFirst({
      where: {
        id,
        userId: req.user.id
      },
      include: {
        transactions: {
          orderBy: {
            createdAt: 'desc'
          }
        }
      }
    });

    if (!item) {
       res.status(404).json({ error: 'Inventory item not found' });
       return;
    }

    res.json({ item });
  } catch (error) {
    console.error('Get item by ID error:', error);
    res.status(500).json({ error: 'Something went wrong while fetching the item' });
  }
};

export const updateItem = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
       res.status(400).json({ error: 'Invalid item ID' });
       return;
    }

    if (!req.user) {
       res.status(401).json({ error: 'Unauthorized' });
       return;
    }

    const { name, sku, description, category, price, minStockLevel, supplier } = req.body;

    const existingItem = await prisma.inventoryItem.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!existingItem) {
       res.status(404).json({ error: 'Item not found' });
       return;
    }

    if (sku && sku !== existingItem.sku) {
      const skuCheck = await prisma.inventoryItem.findFirst({
        where: { sku }
      });
      if (skuCheck) {
         res.status(400).json({ error: `An item with SKU ${sku} already exists` });
         return;
      }
    }

    const updatedItem = await prisma.inventoryItem.update({
      where: { id },
      data: {
        name: name !== undefined ? name : existingItem.name,
        sku: sku !== undefined ? sku : existingItem.sku,
        description: description !== undefined ? description : existingItem.description,
        category: category !== undefined ? category : existingItem.category,
        price: price !== undefined ? parseFloat(price) : existingItem.price,
        minStockLevel: minStockLevel !== undefined ? parseInt(minStockLevel) : existingItem.minStockLevel,
        supplier: supplier !== undefined ? supplier : existingItem.supplier,
      }
    });

    res.json({
      message: 'Item details updated successfully',
      item: updatedItem
    });
  } catch (error) {
    console.error('Update item error:', error);
    res.status(500).json({ error: 'Something went wrong while updating the item' });
  }
};

export const updateStock = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
       res.status(400).json({ error: 'Invalid item ID' });
       return;
    }

    if (!req.user) {
       res.status(401).json({ error: 'Unauthorized' });
       return;
    }

    const { type, quantity, note } = req.body;

    if (!type || quantity === undefined) {
       res.status(400).json({ error: 'Transaction type and quantity are required' });
       return;
    }

    const item = await prisma.inventoryItem.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!item) {
       res.status(404).json({ error: 'Item not found' });
       return;
    }

    const qtyChange = parseInt(quantity);
    let newQty = item.quantity;

    if (type === 'IN') {
      newQty += qtyChange;
    } else if (type === 'OUT') {
      if (item.quantity < qtyChange) {
         res.status(400).json({ error: `Insufficient stock. Current: ${item.quantity}, Requested: ${qtyChange}` });
         return;
      }
      newQty -= qtyChange;
    } else if (type === 'ADJUSTMENT') {
      newQty = qtyChange;
      if (newQty < 0) {
         res.status(400).json({ error: 'Stock quantity cannot be negative' });
         return;
      }
    } else {
       res.status(400).json({ error: 'Invalid transaction type' });
       return;
    }

    const [updatedItem, transaction] = await prisma.$transaction([
      prisma.inventoryItem.update({
        where: { id },
        data: { quantity: newQty }
      }),
      prisma.inventoryTransaction.create({
        data: {
          type,
          quantity: qtyChange,
          note: note || `Stock adjustment (${type})`,
          itemId: id,
          userId: req.user.id
        }
      })
    ]);

    res.json({
      message: 'Stock updated successfully',
      item: updatedItem,
      transaction
    });
  } catch (error) {
    console.error('Update stock error:', error);
    res.status(500).json({ error: 'Something went wrong while updating stock' });
  }
};

export const deleteItem = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
       res.status(400).json({ error: 'Invalid item ID' });
       return;
    }

    if (!req.user) {
       res.status(401).json({ error: 'Unauthorized' });
       return;
    }

    const item = await prisma.inventoryItem.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!item) {
       res.status(404).json({ error: 'Item not found' });
       return;
    }

    await prisma.inventoryItem.delete({
      where: { id }
    });

    res.json({ message: 'Inventory item and all transaction history deleted successfully' });
  } catch (error) {
    console.error('Delete item error:', error);
    res.status(500).json({ error: 'Something went wrong while deleting the item' });
  }
};

export const getDashboardStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
       res.status(401).json({ error: 'Unauthorized' });
       return;
    }

    const items = await prisma.inventoryItem.findMany({
      where: { userId: req.user.id }
    });

    const totalItems = items.length;
    const totalStock = items.reduce((sum, item) => sum + item.quantity, 0);
    const totalValue = items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    
    const lowStockCount = items.filter(item => item.quantity > 0 && item.quantity <= item.minStockLevel).length;
    const outOfStockCount = items.filter(item => item.quantity === 0).length;

    const recentTransactions = await prisma.inventoryTransaction.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 6,
      include: {
        item: {
          select: {
            name: true,
            sku: true
          }
        }
      }
    });

    const categoryStatsMap = items.reduce((acc: any, item) => {
      if (!acc[item.category]) {
        acc[item.category] = { category: item.category, count: 0, totalQty: 0, totalValue: 0 };
      }
      acc[item.category].count += 1;
      acc[item.category].totalQty += item.quantity;
      acc[item.category].totalValue += (item.quantity * item.price);
      return acc;
    }, {});

    const categoryStats = Object.values(categoryStatsMap);

    res.json({
      totalItems,
      totalStock,
      totalValue,
      lowStockCount,
      outOfStockCount,
      recentTransactions,
      categoryStats
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ error: 'Something went wrong while fetching stats' });
  }
};

export const getTransactions = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
       res.status(401).json({ error: 'Unauthorized' });
       return;
    }

    const transactions = await prisma.inventoryTransaction.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        item: {
          select: {
            name: true,
            sku: true
          }
        }
      }
    });

    res.json({ transactions });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Something went wrong while fetching transactions' });
  }
};
