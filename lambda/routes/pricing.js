/**
 * AI智能定价API路由
 * 第二阶段核心API
 */

const express = require('express');
const router = express.Router();
const pricingService = require('../services/pricingService');
const { requireAuth, requireAdmin } = require('../middleware/auth');

/**
 * 获取单个菜品定价建议
 */
router.post('/suggestion/:dishId', requireAuth, async (req, res) => {
  try {
    const { competitorPrices } = req.body;
    const result = await pricingService.getPricingSuggestion(
      req.params.dishId,
      competitorPrices
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 批量获取定价建议
 */
router.post('/suggestions/batch', requireAuth, async (req, res) => {
  try {
    const { dishIds } = req.body;
    const result = await pricingService.batchGetSuggestions(dishIds);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 应用定价建议
 */
router.post('/apply/:dishId', requireAdmin, async (req, res) => {
  try {
    const { newPrice, reason } = req.body;
    
    if (!newPrice) {
      return res.status(400).json({ success: false, message: '请提供新价格' });
    }
    
    const result = await pricingService.applySuggestion(
      req.params.dishId,
      newPrice,
      reason || ''
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 获取菜品价格历史
 */
router.get('/history/:dishId', async (req, res) => {
  try {
    const { limit } = req.query;
    const result = await pricingService.getPriceHistory(
      req.params.dishId,
      parseInt(limit) || 20
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 获取定价分析报告
 */
router.get('/report', requireAuth, async (req, res) => {
  try {
    const result = await pricingService.getPricingReport();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
