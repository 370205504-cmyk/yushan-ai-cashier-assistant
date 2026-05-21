/**
 * 银豹收银系统 API 适配器
 * 官方文档：https://www.pospal.cn/helpfiles/docs/DeveloperDocuments/OpenApi.html
 */

const axios = require('axios');
const logger = require('../utils/logger');

class YinbaoAdapter {
  constructor(config) {
    this.appId = config.appId;
    this.appKey = config.appKey;
    this.baseUrl = config.baseUrl || 'https://api.pospal.cn';
    this.timeout = config.timeout || 30000;
    this.retryCount = config.retryCount || 3;
    this.retryDelay = config.retryDelay || 5000;
  }

  /**
   * 生成签名
   */
  generateSignature(params) {
    const crypto = require('crypto');
    const sortedParams = Object.keys(params)
      .sort()
      .map(key => `${key}=${params[key]}`)
      .join('&');
    return crypto
      .createHash('sha256')
      .update(`${sortedParams}&appKey=${this.appKey}`)
      .digest('hex');
  }

  /**
   * 通用API请求（带重试）
   */
  async request(method, path, data = {}) {
    const timestamp = new Date().toISOString();
    const params = {
      appId: this.appId,
      ...data,
      timestamp
    };
    
    const signature = this.generateSignature(params);
    params.signature = signature;

    for (let attempt = 1; attempt <= this.retryCount; attempt++) {
      try {
        const response = await axios({
          method,
          url: `${this.baseUrl}${path}`,
          data: params,
          timeout: this.timeout,
          headers: {
            'Content-Type': 'application/json'
          }
        });

        if (response.data && response.data.success) {
          return {
            success: true,
            data: response.data.data
          };
        } else {
          throw new Error(response.data?.message || 'API调用失败');
        }
      } catch (error) {
        logger.error(`银豹API请求失败 (尝试 ${attempt}/${this.retryCount}):`, error.message);
        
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
   * 获取所有门店列表
   */
  async getStores() {
    return await this.request('POST', '/OpenApi/V1/Store/query');
  }

  /**
   * 获取营业日报
   * @param {Object} params - 查询参数
   * @param {string} params.branchId - 门店ID
   * @param {string} params.startDate - 开始日期 (YYYY-MM-DD)
   * @param {string} params.endDate - 结束日期 (YYYY-MM-DD)
   */
  async getDailyReport(params) {
    return await this.request('POST', '/OpenApi/V1/Report/queryDailySell', params);
  }

  /**
   * 获取销售订单列表
   * @param {Object} params - 查询参数
   * @param {string} params.branchId - 门店ID
   * @param {string} params.startDateTime - 开始时间
   * @param {string} params.endDateTime - 结束时间
   * @param {number} params.pageSize - 每页数量
   * @param {string} params.lastId - 上次查询的最后ID
   */
  async getOrders(params) {
    return await this.request('POST', '/OpenApi/V1/ProductSales/queryProductSalesHistory', params);
  }

  /**
   * 获取商品销售报表
   * @param {Object} params - 查询参数
   * @param {string} params.branchId - 门店ID
   * @param {string} params.startDate - 开始日期
   * @param {string} params.endDate - 结束日期
   */
  async getProductSalesReport(params) {
    return await this.request('POST', '/OpenApi/V1/Report/queryProductSellDetail', params);
  }

  /**
   * 获取支付方式销售统计
   * @param {Object} params - 查询参数
   * @param {string} params.branchId - 门店ID
   * @param {string} params.startDate - 开始日期
   * @param {string} params.endDate - 结束日期
   */
  async getPaymentMethodsReport(params) {
    return await this.request('POST', '/OpenApi/V1/Report/queryPayMethodSellDetail', params);
  }

  /**
   * 获取会员信息
   * @param {string} customerId - 会员ID
   */
  async getCustomer(customerId) {
    return await this.request('POST', '/OpenApi/V1/Customer/query', {
      customerId
    });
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
        message: '银豹API连接正常'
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

module.exports = YinbaoAdapter;
