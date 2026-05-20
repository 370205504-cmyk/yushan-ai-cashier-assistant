/**
 * 门店管理路由 - 完整功能版
 */

const express = require('express');
const router = express.Router();
const storeService = require('../services/storeService');
const { requireAuth, requireAdmin } = require('../middleware/auth');

/**
 * 获取门店列表
 */
router.get('/list', requireAuth, async (req, res) => {
  try {
    const result = await storeService.getStores();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 获取用户的门店列表
 */
router.get('/my', requireAuth, async (req, res) => {
  try {
    const result = await storeService.getStoresByUser(req.user?.userId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 获取默认门店
 */
router.get('/default', requireAuth, async (req, res) => {
  try {
    const result = await storeService.getDefaultStore();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 获取门店详情
 */
router.get('/:storeId', requireAuth, async (req, res) => {
  try {
    const result = await storeService.getStoreInfo(req.params.storeId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 创建门店
 */
router.post('/create', requireAdmin, async (req, res) => {
  try {
    const result = await storeService.createStore(req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 更新门店
 */
router.put('/:storeId', requireAdmin, async (req, res) => {
  try {
    const result = await storeService.updateStore(req.params.storeId, req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 设置默认门店
 */
router.put('/:storeId/default', requireAdmin, async (req, res) => {
  try {
    const result = await storeService.setDefaultStore(req.params.storeId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 删除门店（软删除）
 */
router.delete('/:storeId', requireAdmin, async (req, res) => {
  try {
    await storeService.updateStore(req.params.storeId, { status: 'inactive' });
    res.json({ success: true, message: '门店已禁用' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 获取门店设置
 */
router.get('/:storeId/settings', requireAuth, async (req, res) => {
  try {
    const result = await storeService.getStoreSettings(req.params.storeId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 更新门店设置
 */
router.put('/:storeId/settings', requireAdmin, async (req, res) => {
  try {
    const result = await storeService.updateStoreSettings(req.params.storeId, req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 获取门店统计
 */
router.get('/:storeId/stats', requireAuth, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const result = await storeService.getStoreStats(req.params.storeId, startDate, endDate);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
