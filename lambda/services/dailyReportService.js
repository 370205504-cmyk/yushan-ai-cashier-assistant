/**
 * AI餐饮经营日报服务
 * 第一阶段核心功能：数据录入 -> AI分析 -> 日报生成
 */

const db = require('../database/db');
const llmService = require('./llm-service');
const logger = require('../utils/logger');
const validator = require('./dataValidator');

class DailyReportService {
  constructor() {
    this.reportCache = new Map();
  }

  /**
   * 录入每日经营数据
   * @param {Object} data - 经营数据
   * @param {string} data.storeId - 门店ID
   * @param {string} data.date - 日期 YYYY-MM-DD
   * @param {number} data.revenue - 营业额
   * @param {number} data.customerCount - 客流量
   * @param {number} data.avgTicket - 客单价（可选，自动计算）
   * @param {Array} data.topDishes - 热销菜品TOP5
   * @param {number} data.foodCost - 食材成本（可选）
   * @param {number} data.laborCost - 人工成本（可选）
   * @param {number} data.otherCost - 其他成本（可选）
   * @param {string} data.weather - 天气（可选）
   * @param {string} data.events - 特殊事件（可选，如节假日、促销活动）
   */
  async saveDailyData(data) {
    try {
      // 数据校验
      const validation = validator.validateDailyReport(data);
      if (!validation.valid) {
        return { success: false, message: validation.errors[0], errors: validation.errors };
      }

      const {
        storeId = 'default',
        date,
        revenue,
        customerCount,
        avgTicket,
        topDishes = [],
        foodCost = 0,
        laborCost = 0,
        otherCost = 0,
        weather = '',
        events = ''
      } = data;

      // 参数验证
      if (!date || !revenue || !customerCount) {
        return { success: false, message: '日期、营业额、客流量为必填项' };
      }

      // 计算客单价
      const calculatedAvgTicket = avgTicket || Math.round(revenue / customerCount * 100) / 100;
      
      // 计算总成本和毛利率
      const totalCost = foodCost + laborCost + otherCost;
      const grossProfit = revenue - totalCost;
      const grossMargin = revenue > 0 ? (grossProfit / revenue * 100).toFixed(2) : 0;

      // 检查是否已存在该日期数据
      const existing = await db.query(
        'SELECT id FROM daily_reports WHERE store_id = ? AND date = ?',
        [storeId, date]
      );

      if (existing.length > 0) {
        // 更新现有数据
        await db.query(
          `UPDATE daily_reports SET 
            revenue = ?, customer_count = ?, avg_ticket = ?,
            top_dishes = ?, food_cost = ?, labor_cost = ?, other_cost = ?,
            total_cost = ?, gross_profit = ?, gross_margin = ?,
            weather = ?, events = ?, updated_at = datetime('now', 'localtime')
          WHERE store_id = ? AND date = ?`,
          [
            revenue, customerCount, calculatedAvgTicket,
            JSON.stringify(topDishes), foodCost, laborCost, otherCost,
            totalCost, grossProfit, grossMargin,
            weather, events, storeId, date
          ]
        );
        return { success: true, message: '数据已更新', isUpdate: true };
      }

      // 插入新数据
      const result = await db.query(
        `INSERT INTO daily_reports (
          store_id, date, revenue, customer_count, avg_ticket,
          top_dishes, food_cost, labor_cost, other_cost,
          total_cost, gross_profit, gross_margin, weather, events
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          storeId, date, revenue, customerCount, calculatedAvgTicket,
          JSON.stringify(topDishes), foodCost, laborCost, otherCost,
          totalCost, grossProfit, grossMargin, weather, events
        ]
      );

      return { success: true, message: '数据录入成功', insertId: result.insertId };
    } catch (error) {
      logger.error('保存日报数据失败:', error);
      return { success: false, message: '保存失败: ' + error.message };
    }
  }

  /**
   * 获取历史数据
   * @param {string} storeId - 门店ID
   * @param {number} days - 天数
   */
  async getHistory(storeId = 'default', days = 30) {
    try {
      const rows = await db.query(
        `SELECT * FROM daily_reports 
         WHERE store_id = ? 
         ORDER BY date DESC 
         LIMIT ?`,
        [storeId, days]
      );

      return rows.map(row => ({
        ...row,
        top_dishes: this.parseJSON(row.top_dishes, [])
      }));
    } catch (error) {
      logger.error('获取历史数据失败:', error);
      return [];
    }
  }

  /**
   * AI分析经营数据
   * @param {string} storeId - 门店ID
   * @param {string} date - 分析日期
   */
  async analyzeDaily(storeId = 'default', date) {
    try {
      // 获取当日数据
      const todayData = await db.query(
        'SELECT * FROM daily_reports WHERE store_id = ? AND date = ?',
        [storeId, date]
      );

      if (todayData.length === 0) {
        return { success: false, message: '当日数据不存在，请先录入' };
      }

      const today = todayData[0];

      // 获取过去7天数据用于对比
      const history = await this.getHistory(storeId, 7);
      
      // 计算同比和环比
      const analysis = this.calculateTrends(today, history);

      // 构建AI分析提示词
      const systemPrompt = `你是一位专业的餐饮经营分析师，擅长从数据中发现问题并给出可落地的建议。
你的分析要简洁、实用、直击要点，用老板能听懂的大白话。

分析维度：
1. 营业额趋势（同比、环比）
2. 客流分析（客单价变化）
3. 成本分析（毛利率、成本结构）
4. 热销菜品分析
5. 异常预警（如果有）
6. 明日经营建议

输出格式要求：
- 每个要点用一句话说清楚
- 数字用具体数值，不要用"大约"、"左右"
- 建议要具体可执行，不要说"优化XX"，要说"建议XX"`;

      const userPrompt = `请分析以下餐饮门店的经营数据：

【今日数据】
日期：${today.date}
营业额：${today.revenue}元
客流量：${today.customer_count}人
客单价：${today.avg_ticket}元
食材成本：${today.food_cost}元
人工成本：${today.labor_cost}元
其他成本：${today.other_cost}元
总成本：${today.total_cost}元
毛利润：${today.gross_profit}元
毛利率：${today.gross_margin}%
天气：${today.weather || '未记录'}
特殊事件：${today.events || '无'}
热销菜品：${today.top_dishes ? JSON.stringify(today.top_dishes) : '未记录'}

【趋势对比】
环比（vs昨日）：${analysis.dayOverDay}
同比（vs上周同日）：${analysis.weekOverWeek}
近7日平均营业额：${analysis.avgRevenue7Days}元
近7日平均客流：${analysis.avgCustomer7Days}人

【历史数据参考】
${JSON.stringify(history.slice(0, 3).map(h => ({
  date: h.date,
  revenue: h.revenue,
  customer_count: h.customer_count
})))}

请给出简洁的分析报告。`;

      // 调用LLM分析
      const result = await llmService.chat({
        messages: [{ role: 'user', content: userPrompt }],
        systemPrompt
      });

      if (!result.success) {
        return { success: false, message: 'AI分析失败: ' + result.message };
      }

      // 保存分析结果
      await db.query(
        `UPDATE daily_reports SET ai_analysis = ?, analyzed_at = datetime('now', 'localtime') 
         WHERE store_id = ? AND date = ?`,
        [result.reply, storeId, date]
      );

      return {
        success: true,
        analysis: result.reply,
        data: {
          ...today,
          top_dishes: this.parseJSON(today.top_dishes, []),
          trends: analysis
        }
      };
    } catch (error) {
      logger.error('AI分析失败:', error);
      return { success: false, message: '分析失败: ' + error.message };
    }
  }

  /**
   * 计算趋势数据
   */
  calculateTrends(today, history) {
    const yesterday = history.find(h => {
      const hDate = new Date(h.date);
      const tDate = new Date(today.date);
      const diff = (tDate - hDate) / (1000 * 60 * 60 * 24);
      return diff === 1;
    });

    const lastWeek = history.find(h => {
      const hDate = new Date(h.date);
      const tDate = new Date(today.date);
      const diff = (tDate - hDate) / (1000 * 60 * 60 * 24);
      return diff === 7;
    });

    const avgRevenue7Days = history.length > 0 
      ? Math.round(history.reduce((sum, h) => sum + h.revenue, 0) / history.length)
      : today.revenue;

    const avgCustomer7Days = history.length > 0
      ? Math.round(history.reduce((sum, h) => sum + h.customer_count, 0) / history.length)
      : today.customer_count;

    return {
      dayOverDay: yesterday 
        ? `${((today.revenue - yesterday.revenue) / yesterday.revenue * 100).toFixed(1)}%`
        : '无对比数据',
      weekOverWeek: lastWeek
        ? `${((today.revenue - lastWeek.revenue) / lastWeek.revenue * 100).toFixed(1)}%`
        : '无对比数据',
      avgRevenue7Days,
      avgCustomer7Days
    };
  }

  /**
   * 生成日报图片（用于微信分享）
   */
  async generateReportImage(storeId, date) {
    try {
      const data = await this.analyzeDaily(storeId, date);
      if (!data.success) {
        return data;
      }

      // 生成简单的文本报告（后续可扩展为图片生成）
      const report = this.formatReportText(data.data, data.analysis);
      
      return {
        success: true,
        report,
        text: report
      };
    } catch (error) {
      logger.error('生成日报失败:', error);
      return { success: false, message: '生成失败: ' + error.message };
    }
  }

  /**
   * 格式化日报文本
   */
  formatReportText(data, analysis) {
    const date = new Date(data.date);
    const dateStr = `${date.getMonth() + 1}月${date.getDate()}日`;

    return `
━━━━━━━━━━━━━━━━━━
📊 ${dateStr} 经营日报
━━━━━━━━━━━━━━━━━━

💰 营业额：${data.revenue}元
👥 客流量：${data.customer_count}人
💵 客单价：${data.avg_ticket}元

📈 环比：${data.trends.dayOverDay}
📉 同比：${data.trends.weekOverWeek}

━━━━━━━━━━━━━━━━━━
🤖 AI分析
━━━━━━━━━━━━━━━━━━

${analysis}

━━━━━━━━━━━━━━━━━━
📅 生成时间：${new Date().toLocaleString('zh-CN')}
`;
  }

  /**
   * 获取经营概览（仪表盘数据）
   */
  async getOverview(storeId = 'default') {
    try {
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

      // 今日数据
      const todayData = await db.query(
        'SELECT * FROM daily_reports WHERE store_id = ? AND date = ?',
        [storeId, today]
      );

      // 昨日数据
      const yesterdayData = await db.query(
        'SELECT * FROM daily_reports WHERE store_id = ? AND date = ?',
        [storeId, yesterday]
      );

      // 本月累计
      const monthStart = today.substring(0, 7) + '-01';
      const monthData = await db.query(
        `SELECT 
          SUM(revenue) as total_revenue,
          SUM(customer_count) as total_customers,
          AVG(gross_margin) as avg_margin
        FROM daily_reports 
        WHERE store_id = ? AND date >= ?`,
        [storeId, monthStart]
      );

      // 近7日趋势
      const trend = await db.query(
        `SELECT date, revenue, customer_count FROM daily_reports 
         WHERE store_id = ? 
         ORDER BY date DESC LIMIT 7`,
        [storeId]
      );

      return {
        success: true,
        today: todayData[0] || null,
        yesterday: yesterdayData[0] || null,
        month: monthData[0] || { total_revenue: 0, total_customers: 0, avg_margin: 0 },
        trend: trend.reverse()
      };
    } catch (error) {
      logger.error('获取概览失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 安全解析JSON
   */
  parseJSON(str, defaultValue) {
    if (!str) return defaultValue;
    try {
      return typeof str === 'string' ? JSON.parse(str) : str;
    } catch {
      return defaultValue;
    }
  }
}

module.exports = new DailyReportService();
