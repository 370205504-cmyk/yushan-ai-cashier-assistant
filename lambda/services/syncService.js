/**
 * 自动同步服务
 * 定时拉取各平台数据，自动生成日报
 */

const logger = require('../utils/logger');
const YinbaoAdapter = require('../adapters/yinbao-api');
const MeituanAdapter = require('../adapters/meituan-api');
const DataNormalizer = require('./dataNormalizer');
const dailyReportService = require('./dailyReportService');

class SyncService {
  constructor(config) {
    this.yinbao = config.yinbao ? new YinbaoAdapter(config.yinbao) : null;
    this.meituan = config.meituan ? new MeituanAdapter(config.meituan) : null;
    this.syncInterval = config.syncInterval || 3600000; // 默认1小时
    this.retryCount = config.retryCount || 3;
    this.retryDelay = config.retryDelay || 60000;
    this.isRunning = false;
    this.syncTimer = null;
    this.syncHistory = [];
    this.listeners = [];
  }

  /**
   * 启动同步服务
   */
  start() {
    if (this.isRunning) {
      logger.warn('同步服务已在运行中');
      return;
    }

    this.isRunning = true;
    logger.info('同步服务已启动');

    // 立即执行一次同步
    this.syncAll();

    // 设置定时同步
    this.syncTimer = setInterval(() => {
      this.syncAll();
    }, this.syncInterval);

    logger.info(`同步服务已启动，间隔: ${this.syncInterval / 1000}秒`);
  }

  /**
   * 停止同步服务
   */
  stop() {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }

    logger.info('同步服务已停止');
  }

  /**
   * 同步所有平台数据
   */
  async syncAll() {
    const syncResult = {
      startTime: new Date(),
      endTime: null,
      success: true,
      details: []
    };

    try {
      logger.info('开始同步所有平台数据...');

      // 并行同步各平台
      const promises = [];

      if (this.yinbao) {
        promises.push(this.syncYinbaoData());
      }

      if (this.meituan) {
        promises.push(this.syncMeituanData());
      }

      const results = await Promise.allSettled(promises);

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          syncResult.details.push(result.value);
        } else {
          syncResult.details.push({
            platform: index === 0 ? 'yinbao' : 'meituan',
            success: false,
            error: result.reason?.message || result.reason
          });
        }
      });

      // 检查是否有任何平台同步成功
      const hasSuccess = syncResult.details.some(d => d.success);
      if (!hasSuccess) {
        syncResult.success = false;
        logger.error('所有平台同步失败');
      } else {
        logger.info('数据同步完成');
      }

      // 生成日报
      await this.generateDailyReport();

    } catch (error) {
      syncResult.success = false;
      syncResult.error = error.message;
      logger.error('同步过程发生错误:', error.message);
    } finally {
      syncResult.endTime = new Date();
      this.syncHistory.push(syncResult);
      
      // 只保留最近100条记录
      if (this.syncHistory.length > 100) {
        this.syncHistory = this.syncHistory.slice(-100);
      }

      // 通知监听器
      this.notifyListeners(syncResult);
    }

    return syncResult;
  }

  /**
   * 同步银豹数据
   */
  async syncYinbaoData() {
    if (!this.yinbao) {
      return { platform: 'yinbao', success: false, message: '未配置银豹' };
    }

    const result = {
      platform: 'yinbao',
      startTime: new Date(),
      success: false,
      data: {}
    };

    try {
      // 获取昨天和今天的日期
      const today = this.formatDate(new Date());
      const yesterday = this.formatDate(new Date(Date.now() - 86400000));

      // 拉取昨日和今日的数据
      const yesterdayData = await this.retryRequest(() => 
        this.yinbao.getDailyReport({
          startDate: yesterday,
          endDate: yesterday
        })
      );

      const todayData = await this.retryRequest(() => 
        this.yinbao.getDailyReport({
          startDate: today,
          endDate: today
        })
      );

      if (yesterdayData.success) {
        result.data.yesterday = DataNormalizer.normalizeDailyReport(
          yesterdayData.data,
          'yinbao'
        );
      }

      if (todayData.success) {
        result.data.today = DataNormalizer.normalizeDailyReport(
          todayData.data,
          'yinbao'
        );
      }

      // 拉取订单数据
      const ordersResult = await this.retryRequest(() =>
        this.yinbao.getOrders({
          startDateTime: `${yesterday} 00:00:00`,
          endDateTime: `${today} 23:59:59`,
          pageSize: 100
        })
      );

      if (ordersResult.success && ordersResult.data?.length > 0) {
        result.data.orders = ordersResult.data.map(order =>
          DataNormalizer.normalizeOrder(order, 'yinbao')
        );
        result.data.orderCount = ordersResult.data.length;
      }

      result.success = true;
      result.endTime = new Date();

      logger.info(`银豹数据同步完成，获取 ${result.data.orderCount || 0} 条订单`);

    } catch (error) {
      result.success = false;
      result.error = error.message;
      logger.error(`银豹数据同步失败: ${error.message}`);
    }

    return result;
  }

  /**
   * 同步美团数据
   */
  async syncMeituanData() {
    if (!this.meituan) {
      return { platform: 'meituan', success: false, message: '未配置美团' };
    }

    const result = {
      platform: 'meituan',
      startTime: new Date(),
      success: false,
      data: {}
    };

    try {
      const now = Date.now();
      const todayStart = this.formatTimestamp(new Date(Date.now() - 86400000));
      const todayEnd = this.formatTimestamp(new Date());

      // 拉取昨日和今日的订单
      const ordersResult = await this.retryRequest(() =>
        this.meituan.getOrders({
          startTime: todayStart,
          endTime: todayEnd,
          page: 1,
          pageSize: 100
        })
      );

      if (ordersResult.success && ordersResult.data?.orders) {
        result.data.orders = ordersResult.data.orders.map(order =>
          DataNormalizer.normalizeOrder(order, 'meituan')
        );
        result.data.orderCount = result.data.orders.length;

        // 汇总统计
        result.data.summary = this.calculateSummary(result.data.orders);
      }

      // 拉取账单数据
      const billResult = await this.retryRequest(() =>
        this.meituan.getDailyBill({
          startDate: this.formatDate(new Date(Date.now() - 86400000)),
          endDate: this.formatDate(new Date())
        })
      );

      if (billResult.success && billResult.data) {
        result.data.bill = DataNormalizer.normalizeDailyReport(
          billResult.data,
          'meituan'
        );
      }

      result.success = true;
      result.endTime = new Date();

      logger.info(`美团数据同步完成，获取 ${result.data.orderCount || 0} 条订单`);

    } catch (error) {
      result.success = false;
      result.error = error.message;
      logger.error(`美团数据同步失败: ${error.message}`);
    }

    return result;
  }

  /**
   * 生成日报
   */
  async generateDailyReport() {
    try {
      const today = this.formatDate(new Date());
      const storeId = 'store_001'; // 默认门店

      // 从同步历史中获取今日数据
      const todayData = this.syncHistory
        .slice(-1)[0]?.details
        ?.flatMap(d => d.data?.orders || [])
        || [];

      if (todayData.length === 0) {
        logger.info('今日无新数据，跳过日报生成');
        return;
      }

      // 计算汇总数据
      const summary = this.calculateSummary(todayData);

      // 保存到数据库
      const saveResult = await dailyReportService.saveReport({
        storeId,
        date: today,
        revenue: summary.totalRevenue,
        customerCount: summary.totalOrders,
        avgTicket: summary.avgOrderValue,
        grossMargin: 35, // 预估毛利率
        topDishes: summary.topProducts,
        weather: '',
        events: '',
        remark: `自动同步于 ${new Date().toLocaleString()}`
      });

      if (saveResult.success) {
        logger.info(`日报生成成功: ${today}`);
      }

      return saveResult;

    } catch (error) {
      logger.error(`日报生成失败: ${error.message}`);
    }
  }

  /**
   * 计算订单汇总
   */
  calculateSummary(orders) {
    if (!orders || orders.length === 0) {
      return {
        totalOrders: 0,
        totalRevenue: 0,
        avgOrderValue: 0,
        topProducts: [],
        paymentMethods: {}
      };
    }

    const totalRevenue = orders.reduce((sum, order) => 
      sum + (order.amounts?.total || order.total || 0), 0
    );

    const productMap = {};
    orders.forEach(order => {
      (order.items || []).forEach(item => {
        if (!productMap[item.productName]) {
          productMap[item.productName] = {
            name: item.productName,
            quantity: 0,
            revenue: 0
          };
        }
        productMap[item.productName].quantity += item.quantity;
        productMap[item.productName].revenue += item.subtotal;
      });
    });

    const topProducts = Object.values(productMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    return {
      totalOrders: orders.length,
      totalRevenue,
      avgOrderValue: totalRevenue / orders.length,
      topProducts
    };
  }

  /**
   * 带重试的请求
   */
  async retryRequest(requestFn) {
    for (let attempt = 1; attempt <= this.retryCount; attempt++) {
      try {
        return await requestFn();
      } catch (error) {
        logger.warn(`请求失败 (尝试 ${attempt}/${this.retryCount}): ${error.message}`);
        
        if (attempt === this.retryCount) {
          throw error;
        }
        
        await this.delay(this.retryDelay * attempt);
      }
    }
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  formatDate(date) {
    return date.toISOString().split('T')[0];
  }

  formatTimestamp(date) {
    return Math.floor(date.getTime() / 1000).toString();
  }

  /**
   * 添加同步监听器
   */
  addListener(callback) {
    this.listeners.push(callback);
  }

  /**
   * 移除同步监听器
   */
  removeListener(callback) {
    const index = this.listeners.indexOf(callback);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  /**
   * 通知监听器
   */
  notifyListeners(result) {
    this.listeners.forEach(callback => {
      try {
        callback(result);
      } catch (error) {
        logger.error('同步监听器执行失败:', error.message);
      }
    });
  }

  /**
   * 获取同步状态
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      syncInterval: this.syncInterval,
      lastSync: this.syncHistory[this.syncHistory.length - 1] || null,
      syncCount: this.syncHistory.length
    };
  }

  /**
   * 手动触发同步
   */
  async triggerSync() {
    return await this.syncAll();
  }
}

// 单例实例
let syncServiceInstance = null;

/**
 * 获取同步服务实例
 */
function getSyncService(config) {
  if (!syncServiceInstance && config) {
    syncServiceInstance = new SyncService(config);
  }
  return syncServiceInstance;
}

/**
 * 初始化同步服务
 */
async function initializeSyncService(appConfig) {
  const config = appConfig.sync || {};
  
  if (!config.enable) {
    logger.info('同步服务未启用');
    return null;
  }

  const service = getSyncService({
    yinbao: config.yinbao,
    meituan: config.meituan,
    syncInterval: config.interval || 3600000
  });

  if (config.autoStart !== false) {
    service.start();
  }

  return service;
}

module.exports = {
  SyncService,
  getSyncService,
  initializeSyncService
};
