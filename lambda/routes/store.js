/**
 * 门店管理路由
 */

const express = require('express');
const router = express.Router();
const storeService = require('../services/storeService');
const authService = require('../services/authService');

// 获取当前门店
router.get('/current', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ success: false, message: '未登录' });

    const decoded = authService.verifyToken(token);
    if (!decoded) return res.status(401).json({ success: false, message: '登录过期' });

    const result = await storeService.getStoreStats(decoded.storeId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 创建门店
router.post('/', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ success: false, message: '未登录' });

    const decoded = authService.verifyToken(token);
    if (!decoded) return res.status(401).json({ success: false, message: '登录过期' });

    const result = await storeService.createStore(decoded.userId, req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 更新门店
router.put('/:storeId', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ success: false, message: '未登录' });

    const decoded = authService.verifyToken(token);
    if (!decoded) return res.status(401).json({ success: false, message: '登录过期' });

    const result = await storeService.updateStore(req.params.storeId, decoded.userId, req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
