/**
 * 美团外卖开放平台 API 适配器
 * 官方文档：https://open.meituan.com/
 */

const axios = require('axios');
const crypto = require('crypto');
const logger = require('../utils/logger');

class MeituanAdapter {
  constructor(config) {
    this.appId = config.appId;
    this.appSecret = config.appSecret;
    this.token = config.token;
    this.baseUrl = config.baseUrl || 'https://openapi-sandbox.dianping.com';
    this.timeout = config.timeout || 30000;
    this.retryCount = config.retryCount || 3;
    this.retryDelay = config.retryDelay || 5000;
  }

  /**
   * 生成签名
   */
  generateSignature(params, secret) {
    const sortedKeys = Object.keys(params).sort();
    const signStr = sortedKeys.map(key => `${key}=${params[key]}`).join('&');
    const sign = crypto
      .createHash('sha256')
      .update(`${signStr}&secret=${secret}`)
      .digest('hex');
    return sign;
  }

  /**
   * 通用API请求
   */
  async request(method, path, data = {}) {
    const timestamp = Date.now().toString();
    const params = {
      appId: this.appId,
      token: this.token,
      timestamp,
      ...data
    };
    
    const signature = this.generateSignature(params, this.appSecret);
    params.signature = signature;

    for (let attempt = 1; attempt <= this.retryCount; attempt++) {
      try {
        const response = await axios({
          method,
          url: `${this.baseUrl}${path}`,
          data: method === 'POST' ? params : null,
          params: method === 'GET' ? params : null,
          timeout: this.timeout,
          headers: {
            'Content-Type': 'application/json'
          }
        });

        if (response.data && response.data.code === 0) {
          return {
            success: true,
            data: response.data.data
          };
        } else {
          throw new Error(response.data?.message || 'API调用失败');
        }
      } catch (error) {
        logger.error(`美团API请求失败 (尝试 ${attempt}/${this.retryCount}):`, error.message);
        
        if (attempt === this.retryCount) {
          return {
            success: false,
            message: error.message,
            error: error.response?.data
          };
        }
        
        await this.delay(this.retryDelay * attempt);
      }
    }
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 获取外卖订单列表
   * @param {Object} params - 查询参数
   * @param {string} params.startTime - 开始时间戳（毫秒）
   * @param {string} params.endTime - 结束时间戳（毫秒）
   * @param {number} params.page - 页码
   * @param {number} params.pageSize - 每页数量
   */
  async getOrders(params) {
    return await this.request('POST', '/openapi/v1/order/getOrders', {
      pageSize: 100,
      ...params
    });
  }

  /**
   * 获取订单详情
   * @param {string} orderId - 订单ID
   */
  async getOrderDetail(orderId) {
    return await this.request('POST', '/openapi/v1/order/getDetail', {
      orderId
    });
  }

  /**
   * 获取账单日结
   * @param {Object} params - 查询参数
   * @param {string} params.startDate - 开始日期 (YYYY-MM-DD)
   * @param {string} params.endDate - 结束日期 (YYYY-MM-DD)
   * @param {string} params.storeId - 门店ID
   */
  async getDailyBill(params) {
    return await this.request('POST', '/openapi/v1/settlement/getDailyBill', params);
  }

  /**
   * 获取门店列表
   */
  async getStores() {
    return await this.request('POST', '/openapi/v1/store/list');
  }

  /**
   * 获取商品列表
   * @param {string} storeId - 门店ID
   */
  async getProducts(storeId) {
    return await this.request('POST', '/openapi/v1/product/list', {
      storeId
    });
  }

  /**
   * 获取评价列表
   * @param {Object} params - 查询参数
   * @param {string} params.startDate - 开始日期
   * @param {string} params.endDate - 结束日期
   */
  async getReviews(params) {
    return await this.request('POST', '/openapi/v1/review/list', params);
  }

  /**
   * 健康检查
   */
  async healthCheck() {
    try {
      const result = await this.getStores();
      return {
        success: true,
        status: 'healthy',
        message: '美团API连接正常'
      };
    } catch (error) {
      return {
        success: false,
        status: 'unhealthy',
        message: error.message
      };
    }
  }
}

module.exports = MeituanAdapter;
