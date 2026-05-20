/**
 * 配方管理API路由
 * 第二阶段核心API
 */

const express = require('express');
const router = express.Router();
const recipeService = require('../services/recipeService');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// ============================================
// 食材管理
// ============================================

/**
 * 获取食材分类
 */
router.get('/ingredients/categories', async (req, res) => {
  try {
    const result = await recipeService.getIngredientCategories();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 获取食材列表
 */
router.get('/ingredients', async (req, res) => {
  try {
    const { categoryId } = req.query;
    const result = await recipeService.getIngredients(categoryId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 获取食材详情
 */
router.get('/ingredients/:id', async (req, res) => {
  try {
    const result = await recipeService.getIngredient(req.params.id);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 添加食材
 */
router.post('/ingredients', requireAdmin, async (req, res) => {
  try {
    const result = await recipeService.addIngredient(req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 更新食材
 */
router.put('/ingredients/:id', requireAdmin, async (req, res) => {
  try {
    const result = await recipeService.updateIngredient(req.params.id, req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 更新食材价格
 */
router.post('/ingredients/:id/price', requireAdmin, async (req, res) => {
  try {
    const { price, reason, operator } = req.body;
    const result = await recipeService.updateIngredientPrice(
      req.params.id,
      price,
      reason || '',
      operator || 'admin'
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 获取食材价格历史
 */
router.get('/ingredients/:id/price-history', async (req, res) => {
  try {
    const { limit } = req.query;
    const result = await recipeService.getIngredientPriceHistory(
      req.params.id,
      parseInt(limit) || 30
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// 菜品管理
// ============================================

/**
 * 获取菜品分类
 */
router.get('/dishes/categories', async (req, res) => {
  try {
    const result = await recipeService.getDishCategories();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 获取菜品列表
 */
router.get('/dishes', async (req, res) => {
  try {
    const { categoryId } = req.query;
    const result = await recipeService.getDishes(categoryId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 获取菜品详情
 */
router.get('/dishes/:id', async (req, res) => {
  try {
    const result = await recipeService.getDish(req.params.id);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 添加菜品
 */
router.post('/dishes', requireAdmin, async (req, res) => {
  try {
    const result = await recipeService.addDish(req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 更新菜品
 */
router.put('/dishes/:id', requireAdmin, async (req, res) => {
  try {
    const result = await recipeService.updateDish(req.params.id, req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// 配方管理
// ============================================

/**
 * 保存配方
 */
router.post('/dishes/:id/recipe', requireAdmin, async (req, res) => {
  try {
    const { recipe, ingredients } = req.body;
    const result = await recipeService.saveRecipe(req.params.id, recipe, ingredients);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 计算菜品成本
 */
router.post('/dishes/:id/calculate-cost', async (req, res) => {
  try {
    const result = await recipeService.calculateDishCost(req.params.id);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 批量计算成本
 */
router.post('/dishes/calculate-all-costs', async (req, res) => {
  try {
    const result = await recipeService.calculateAllDishCosts();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// 成本分析
// ============================================

/**
 * 获取成本分析报表
 */
router.get('/cost-analysis', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const result = await recipeService.getCostAnalysis(startDate, endDate);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
