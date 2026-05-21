/**
 * 同步服务管理路由
 */

const express = require('express');
const router = express.Router();
const { getSyncService, SyncService } = require('../services/syncService');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// 获取同步服务状态
router.get('/status', requireAuth, async (req, res) => {
  try {
    const service = getSyncService();
    
    if (!service) {
      return res.json({
        success: false,
        message: '同步服务未启用'
      });
    }

    const status = service.getStatus();
    res.json({
      success: true,
      ...status
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// 手动触发同步
router.post('/trigger', requireAuth, async (req, res) => {
  try {
    const service = getSyncService();
    
    if (!service) {
      return res.json({
        success: false,
        message: '同步服务未启用'
      });
    }

    // 异步执行，不阻塞响应
    service.triggerSync().catch(error => {
      console.error('手动同步失败:', error.message);
    });

    res.json({
      success: true,
      message: '同步任务已触发'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// 启动同步服务
router.post('/start', requireAdmin, async (req, res) => {
  try {
    let service = getSyncService();
    
    if (!service) {
      // 从环境变量或配置文件加载配置
      const config = loadSyncConfig();
      service = new SyncService(config);
    }

    if (service.isRunning) {
      return res.json({
        success: false,
        message: '同步服务已在运行'
      });
    }

    service.start();
    res.json({
      success: true,
      message: '同步服务已启动'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// 停止同步服务
router.post('/stop', requireAdmin, async (req, res) => {
  try {
    const service = getSyncService();
    
    if (!service) {
      return res.json({
        success: false,
        message: '同步服务未启用'
      });
    }

    if (!service.isRunning) {
      return res.json({
        success: false,
        message: '同步服务已停止'
      });
    }

    service.stop();
    res.json({
      success: true,
      message: '同步服务已停止'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// 获取同步历史
router.get('/history', requireAuth, async (req, res) => {
  try {
    const service = getSyncService();
    
    if (!service) {
      return res.json({
        success: false,
        message: '同步服务未启用'
      });
    }

    const limit = parseInt(req.query.limit) || 20;
    const history = service.syncHistory.slice(-limit);

    res.json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// 配置同步服务
router.post('/config', requireAdmin, async (req, res) => {
  try {
    const { yinbao, meituan, syncInterval } = req.body;
    
    const config = {};
    
    if (yinbao) {
      config.yinbao = yinbao;
    }
    
    if (meituan) {
      config.meituan = meituan;
    }
    
    if (syncInterval) {
      config.syncInterval = syncInterval;
    }

    // 创建新的服务实例
    const service = new SyncService(config);
    
    res.json({
      success: true,
      message: '配置已更新，需要重启同步服务生效'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// 健康检查
router.get('/health', async (req, res) => {
  try {
    const service = getSyncService();
    
    const result = {
      serviceEnabled: !!service,
      isRunning: service?.isRunning || false,
      checks: []
    };

    if (service?.yinbao) {
      const yinbaoHealth = await service.yinbao.healthCheck();
      result.checks.push(yinbaoHealth);
    }

    if (service?.meituan) {
      const meituanHealth = await service.meituan.healthCheck();
      result.checks.push(meituanHealth);
    }

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// 加载同步配置
function loadSyncConfig() {
  return {
    yinbao: {
      appId: process.env.YINBAO_APP_ID,
      appKey: process.env.YINBAO_APP_KEY,
      baseUrl: process.env.YINBAO_BASE_URL
    },
    meituan: {
      appId: process.env.MEITUAN_APP_ID,
      appSecret: process.env.MEITUAN_APP_SECRET,
      token: process.env.MEITUAN_TOKEN,
      baseUrl: process.env.MEITUAN_BASE_URL
    },
    syncInterval: parseInt(process.env.SYNC_INTERVAL) || 3600000
  };
}

module.exports = router;
