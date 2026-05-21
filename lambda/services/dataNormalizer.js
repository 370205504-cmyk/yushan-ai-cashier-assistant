/**
 * 通用数据格式转换器
 * 将不同系统的数据格式统一转换为标准格式
 */

const logger = require('../utils/logger');

class DataNormalizer {
  /**
   * 统一数据格式版本
   */
  static VERSION = '1.0.0';

  /**
   * 统一门店数据格式
   * @param {Object} store - 原始门店数据
   * @param {string} source - 数据来源 ('yinbao' | 'meituan' | 'manual')
   */
  static normalizeStore(store, source = 'manual') {
    const sourceNormalizers = {
      yinbao: this.normalizeYinbaoStore.bind(this),
      meituan: this.normalizeMeituanStore.bind(this),
      manual: this.normalizeManualStore.bind(this)
    };

    const normalizer = sourceNormalizers[source] || sourceNormalizers.manual;
    return normalizer(store);
  }

  /**
   * 银豹门店数据标准化
   */
  static normalizeYinbaoStore(store) {
    return {
      source: 'yinbao',
      sourceId: store.customerId || store.storeId,
      name: store.name || store.storeName,
      code: store.code || store.branchId,
      address: store.address || '',
      phone: store.phone || store.mobile || '',
      status: store.status === 1 ? 'active' : 'inactive',
      metadata: {
        originalData: store
      }
    };
  }

  /**
   * 美团门店数据标准化
   */
  static normalizeMeituanStore(store) {
    return {
      source: 'meituan',
      sourceId: store.storeId || store.wmPoiId,
      name: store.name || store.poiName,
      code: store.platformStoreId || store.mtPoiId,
      address: store.address || '',
      phone: store.phone || '',
      status: store.status === 1 ? 'active' : 'inactive',
      metadata: {
        originalData: store
      }
    };
  }

  /**
   * 手动录入门店数据标准化
   */
  static normalizeManualStore(store) {
    return {
      source: 'manual',
      sourceId: store.id || store.sourceId,
      name: store.name,
      code: store.code || '',
      address: store.address || '',
      phone: store.phone || '',
      status: store.status || 'active',
      metadata: {}
    };
  }

  /**
   * 统一订单数据格式
   * @param {Object} order - 原始订单数据
   * @param {string} source - 数据来源
   */
  static normalizeOrder(order, source = 'manual') {
    const sourceNormalizers = {
      yinbao: this.normalizeYinbaoOrder.bind(this),
      meituan: this.normalizeMeituanOrder.bind(this),
      manual: this.normalizeManualOrder.bind(this)
    };

    const normalizer = sourceNormalizers[source] || sourceNormalizers.manual;
    return normalizer(order);
  }

  /**
   * 银豹订单数据标准化
   */
  static normalizeYinbaoOrder(order) {
    return {
      source: 'yinbao',
      sourceId: order.orderId || order.serialNo,
      orderNo: order.serialNo || order.orderId,
      orderType: this.mapOrderType(order.orderType),
      status: this.mapOrderStatus(order.status, 'yinbao'),
      storeId: order.branchId || order.storeId,
      storeName: order.branchName || '',

      // 时间信息
      createdAt: order.createTime || order.orderTime,
      paidAt: order.payTime || order.paidTime,
      completedAt: order.finishTime || order.completeTime,
      cancelledAt: order.cancelTime || null,

      // 金额信息（单位：元）
      amounts: {
        subtotal: parseFloat(order.totalAmount || order.productAmount || 0),
        discount: parseFloat(order.discountAmount || 0),
        serviceFee: parseFloat(order.serviceFee || 0),
        deliveryFee: parseFloat(order.deliveryFee || 0),
        packagingFee: parseFloat(order.packageFee || order.packAmount || 0),
        total: parseFloat(order.actualAmount || order.payAmount || order.totalAmount || 0),
        received: parseFloat(order.receivedAmount || order.actualAmount || 0)
      },

      // 支付方式
      paymentMethod: this.mapPaymentMethod(order.payMethod, 'yinbao'),
      paymentDetails: order.payDetail || {},

      // 商品明细
      items: (order.items || order.productList || []).map(item => ({
        productId: item.productId || item.goodsId,
        productName: item.productName || item.goodsName,
        quantity: parseFloat(item.quantity || 1),
        unitPrice: parseFloat(item.unitPrice || item.price || 0),
        subtotal: parseFloat(item.subtotal || item.amount || 0),
        discount: parseFloat(item.discountAmount || 0),
        specs: item.specs || item.measureUnit || ''
      })),

      // 客户信息
      customer: {
        id: order.customerId || null,
        name: order.customerName || '',
        phone: order.customerPhone || order.phone || ''
      },

      // 备注
      remark: order.remark || order.note || '',

      metadata: {
        originalData: order,
        platform: 'yinbao'
      }
    };
  }

  /**
   * 美团订单数据标准化
   */
  static normalizeMeituanOrder(order) {
    return {
      source: 'meituan',
      sourceId: order.orderId || order.mtOrderId,
      orderNo: order.mtOrderId || order.orderId,
      orderType: 'takeout', // 美团外卖默认为外卖订单
      status: this.mapOrderStatus(order.status, 'meituan'),
      storeId: order.storeId || order.poiId,
      storeName: order.poiName || '',

      // 时间信息
      createdAt: new Date(parseInt(order.orderTime) * 1000).toISOString(),
      paidAt: new Date(parseInt(order.payTime) * 1000).toISOString(),
      completedAt: order.status === 6 ? new Date(parseInt(order.deliveryTime) * 1000).toISOString() : null,
      cancelledAt: [7, 8, 9].includes(order.status) ? new Date(parseInt(order.cancelTime) * 1000).toISOString() : null,

      // 金额信息（单位：元）
      amounts: {
        subtotal: parseFloat(order.originalPrice || order.goodsPrice || 0) / 100,
        discount: parseFloat(order.shopDiscount || order.discountPrice || 0) / 100,
        platformDiscount: parseFloat(order.mtDiscount || order.poiDiscount || 0) / 100,
        serviceFee: parseFloat(order.commission || 0) / 100,
        deliveryFee: parseFloat(order.deliveryDistance > 0 ? order.deliveryFee : 0) / 100,
        packagingFee: parseFloat(order.packageFee || 0) / 100,
        total: parseFloat(order.totalPrice || order.actualPrice || 0) / 100,
        received: parseFloat(order.settlementPrice || 0) / 100
      },

      // 支付方式
      paymentMethod: this.mapPaymentMethod(order.payType, 'meituan'),
      paymentDetails: {
        onlinePaid: order.onlinePaid === 1,
        userPaid: parseFloat(order.userPrice || 0) / 100
      },

      // 商品明细
      items: (order.goodsList || order.items || []).map(item => ({
        productId: item.goodsId || item.productId,
        productName: item.goodsName || item.productName,
        quantity: parseInt(item.quantity || 1),
        unitPrice: parseFloat(item.price || 0) / 100,
        subtotal: parseFloat(item.amount || 0) / 100,
        discount: 0,
        specs: item.spec || item.unit || ''
      })),

      // 客户信息
      customer: {
        id: order.userId || null,
        name: order.consignee || '',
        phone: order.phone || order.mobile || ''
      },

      // 配送信息
      delivery: {
        address: order.address || '',
        distance: parseFloat(order.deliveryDistance || 0),
        deliveryTime: order.deliveryTime || '',
        riderName: order.riderName || '',
        riderPhone: order.riderPhone || ''
      },

      // 备注
      remark: order.remark || order.orderRemark || '',

      metadata: {
        originalData: order,
        platform: 'meituan',
        orderId: order.mtOrderId
      }
    };
  }

  /**
   * 手动录入订单数据标准化
   */
  static normalizeManualOrder(order) {
    return {
      source: 'manual',
      sourceId: order.id || order.orderId,
      orderNo: order.orderNo || order.orderId,
      orderType: order.orderType || 'dine-in',
      status: order.status || 'completed',
      storeId: order.storeId,
      storeName: order.storeName || '',

      createdAt: order.createdAt || order.date,
      paidAt: order.paidAt || null,
      completedAt: order.completedAt || null,
      cancelledAt: null,

      amounts: {
        subtotal: parseFloat(order.subtotal || 0),
        discount: parseFloat(order.discount || 0),
        serviceFee: parseFloat(order.serviceFee || 0),
        deliveryFee: 0,
        packagingFee: parseFloat(order.packagingFee || 0),
        total: parseFloat(order.total || order.amount || 0),
        received: parseFloat(order.received || order.total || 0)
      },

      paymentMethod: order.paymentMethod || 'cash',
      paymentDetails: {},

      items: (order.items || []).map(item => ({
        productId: item.productId || null,
        productName: item.name || item.productName,
        quantity: parseFloat(item.quantity || 1),
        unitPrice: parseFloat(item.unitPrice || 0),
        subtotal: parseFloat(item.subtotal || 0),
        discount: parseFloat(item.discount || 0),
        specs: item.specs || ''
      })),

      customer: {
        id: null,
        name: order.customerName || '',
        phone: order.customerPhone || ''
      },

      remark: order.remark || '',

      metadata: {}
    };
  }

  /**
   * 统一日报数据格式
   * @param {Object} report - 原始日报数据
   * @param {string} source - 数据来源
   */
  static normalizeDailyReport(report, source = 'manual') {
    const sourceNormalizers = {
      yinbao: this.normalizeYinbaoReport.bind(this),
      meituan: this.normalizeMeituanReport.bind(this),
      manual: this.normalizeManualReport.bind(this)
    };

    const normalizer = sourceNormalizers[source] || sourceNormalizers.manual;
    return normalizer(report);
  }

  /**
   * 银豹日报数据标准化
   */
  static normalizeYinbaoReport(report) {
    return {
      source: 'yinbao',
      storeId: report.branchId || report.storeId,
      date: report.reportDate || report.date,
      
      // 基础统计
      summary: {
        totalOrders: parseInt(report.totalOrders || report.orderCount || 0),
        totalRevenue: parseFloat(report.totalAmount || report.revenue || 0),
        totalCustomers: parseInt(report.customerCount || report.personCount || 0),
        avgOrderValue: parseFloat(report.avgAmount || report.avgTicket || 0),
        avgCustomerSpend: parseFloat(report.avgCustomerAmount || 0)
      },

      // 支付方式统计
      payments: (report.payMethodDetails || []).map(p => ({
        method: this.mapPaymentMethod(p.payMethod, 'yinbao'),
        count: parseInt(p.count || 0),
        amount: parseFloat(p.amount || 0)
      })),

      // 商品销售排行
      topProducts: (report.topProducts || report.productRanking || []).map(p => ({
        productId: p.productId,
        productName: p.productName,
        quantity: parseInt(p.quantity || 0),
        revenue: parseFloat(p.revenue || 0),
        percentage: parseFloat(p.percentage || 0)
      })),

      // 时段分析
      timeSlots: this.normalizeTimeSlots(report.timeSlots || report.hourlyData || []),

      // 退单和优惠
      refunds: {
        count: parseInt(report.refundCount || 0),
        amount: parseFloat(report.refundAmount || 0)
      },
      discounts: {
        count: parseInt(report.discountCount || 0),
        amount: parseFloat(report.discountAmount || 0)
      },

      metadata: {
        originalData: report,
        platform: 'yinbao'
      }
    };
  }

  /**
   * 美团日报数据标准化
   */
  static normalizeMeituanReport(report) {
    return {
      source: 'meituan',
      storeId: report.storeId || report.poiId,
      date: report.date,
      
      summary: {
        totalOrders: parseInt(report.orderCount || 0),
        totalRevenue: parseFloat(report.gmv || report.revenue || 0) / 100,
        totalCustomers: parseInt(report.orderCount || 0),
        avgOrderValue: parseFloat(report.avgOrderValue || 0) / 100,
        avgCustomerSpend: parseFloat(report.avgOrderValue || 0) / 100
      },

      payments: [
        {
          method: 'wechat',
          count: parseInt(report.wechatPayCount || 0),
          amount: parseFloat(report.wechatPayAmount || 0) / 100
        },
        {
          method: 'alipay',
          count: parseInt(report.aliPayCount || 0),
          amount: parseFloat(report.aliPayAmount || 0) / 100
        }
      ],

      topProducts: (report.productRanking || []).map(p => ({
        productId: p.goodsId,
        productName: p.goodsName,
        quantity: parseInt(p.sellCount || 0),
        revenue: parseFloat(p.sellPrice || 0) / 100,
        percentage: parseFloat(p.percentage || 0)
      })),

      timeSlots: [],

      refunds: {
        count: parseInt(report.refundCount || 0),
        amount: parseFloat(report.refundAmount || 0) / 100
      },
      discounts: {
        count: parseInt(report.discountCount || 0),
        amount: parseFloat(report.discountAmount || 0) / 100
      },

      metadata: {
        originalData: report,
        platform: 'meituan'
      }
    };
  }

  /**
   * 手动日报数据标准化
   */
  static normalizeManualReport(report) {
    return {
      source: 'manual',
      storeId: report.storeId,
      date: report.date,
      
      summary: {
        totalOrders: parseInt(report.totalOrders || report.orderCount || 0),
        totalRevenue: parseFloat(report.totalRevenue || report.revenue || 0),
        totalCustomers: parseInt(report.totalCustomers || report.customerCount || 0),
        avgOrderValue: parseFloat(report.avgOrderValue || report.avgTicket || 0),
        avgCustomerSpend: parseFloat(report.avgCustomerSpend || 0)
      },

      payments: report.payments || [],
      topProducts: report.topProducts || [],
      timeSlots: report.timeSlots || [],

      refunds: {
        count: parseInt(report.refundCount || 0),
        amount: parseFloat(report.refundAmount || 0)
      },
      discounts: {
        count: parseInt(report.discountCount || 0),
        amount: parseFloat(report.discountAmount || 0)
      },

      weather: report.weather || '',
      events: report.events || [],
      remark: report.remark || '',

      metadata: {}
    };
  }

  /**
   * 时段数据标准化
   */
  static normalizeTimeSlots(timeSlots) {
    return timeSlots.map(slot => ({
      period: slot.period || slot.hour || '00:00-01:00',
      orderCount: parseInt(slot.orderCount || 0),
      revenue: parseFloat(slot.revenue || slot.amount || 0),
      customerCount: parseInt(slot.customerCount || 0)
    }));
  }

  /**
   * 订单类型映射
   */
  static mapOrderType(type) {
    const typeMap = {
      '1': 'dine-in',
      '2': 'takeout',
      '3': 'delivery',
      '4': 'self-pickup',
      'pos': 'dine-in',
      'waimai': 'takeout',
      'takeout': 'takeout',
      'delivery': 'delivery',
      'dine-in': 'dine-in'
    };
    return typeMap[type] || 'other';
  }

  /**
   * 订单状态映射
   */
  static mapOrderStatus(status, source) {
    const statusMaps = {
      yinbao: {
        0: 'pending',
        1: 'paid',
        2: 'preparing',
        3: 'completed',
        4: 'cancelled',
        5: 'refunded'
      },
      meituan: {
        1: 'pending',
        2: 'paid',
        3: 'confirmed',
        4: 'preparing',
        5: 'delivering',
        6: 'completed',
        7: 'cancelled',
        8: 'refunded',
        9: 'refunding'
      }
    };

    const map = statusMaps[source] || statusMaps.yinbao;
    return map[status] || 'unknown';
  }

  /**
   * 支付方式映射
   */
  static mapPaymentMethod(method, source) {
    const methodMaps = {
      yinbao: {
        'cash': 'cash',
        'wechat': 'wechat',
        'alipay': 'alipay',
        'member': 'member',
        'card': 'card',
        'vipcard': 'member',
        '1': 'cash',
        '2': 'wechat',
        '3': 'alipay',
        '4': 'member',
        '5': 'card'
      },
      meituan: {
        1: 'wechat',
        2: 'alipay',
        3: 'meituan',
        4: 'credit',
        5: 'member'
      }
    };

    const map = methodMaps[source] || methodMaps.yinbao;
    return map[method] || method || 'other';
  }

  /**
   * 数据验证
   */
  static validate(data, schema) {
    const errors = [];
    
    for (const [field, rules] of Object.entries(schema)) {
      const value = data[field];
      
      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`字段 ${field} 为必填项`);
        continue;
      }
      
      if (value !== undefined && value !== null && value !== '') {
        if (rules.type === 'number' && typeof value !== 'number') {
          errors.push(`字段 ${field} 必须为数字`);
        }
        if (rules.type === 'string' && typeof value !== 'string') {
          errors.push(`字段 ${field} 必须为字符串`);
        }
        if (rules.type === 'array' && !Array.isArray(value)) {
          errors.push(`字段 ${field} 必须为数组`);
        }
        if (rules.min !== undefined && value < rules.min) {
          errors.push(`字段 ${field} 不能小于 ${rules.min}`);
        }
        if (rules.max !== undefined && value > rules.max) {
          errors.push(`字段 ${field} 不能大于 ${rules.max}`);
        }
        if (rules.pattern && !rules.pattern.test(value)) {
          errors.push(`字段 ${field} 格式不正确`);
        }
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
}

module.exports = DataNormalizer;
