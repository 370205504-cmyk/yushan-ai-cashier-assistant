/**
 * AI经营日报路由
 * 第一阶段核心API
 */

const express = require('express');
const router = express.Router();
const dailyReportService = require('../services/dailyReportService');
const { requireAuth, requireAdmin } = require('../middleware/auth');

/**
 * GET /api/v1/daily-report/overview
 * 获取经营概览（仪表盘）
 */
router.get('/overview', async (req, res) => {
  try {
    const storeId = req.query.storeId || 'default';
    const result = await dailyReportService.getOverview(storeId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/v1/daily-report/save
 * 录入每日经营数据
 */
router.post('/save', async (req, res) => {
  try {
    const result = await dailyReportService.saveDailyData(req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/v1/daily-report/history
 * 获取历史数据
 */
router.get('/history', async (req, res) => {
  try {
    const storeId = req.query.storeId || 'default';
    const days = parseInt(req.query.days) || 30;
    const result = await dailyReportService.getHistory(storeId, days);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/v1/daily-report/analyze
 * AI分析经营数据
 */
router.post('/analyze', async (req, res) => {
  try {
    const { storeId = 'default', date } = req.body;
    
    if (!date) {
      return res.status(400).json({ success: false, message: '请提供日期参数' });
    }

    const result = await dailyReportService.analyzeDaily(storeId, date);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/v1/daily-report/report
 * 生成日报（用于分享）
 */
router.get('/report', async (req, res) => {
  try {
    const storeId = req.query.storeId || 'default';
    const date = req.query.date || new Date().toISOString().split('T')[0];
    
    const result = await dailyReportService.generateReportImage(storeId, date);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/v1/daily-report/detail/:date
 * 获取某日详情
 */
router.get('/detail/:date', async (req, res) => {
  try {
    const { date } = req.params;
    const storeId = req.query.storeId || 'default';
    
    const result = await dailyReportService.analyzeDaily(storeId, date);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/v1/daily-report/batch-import
 * 批量导入历史数据（Excel/CSV）
 */
router.post('/batch-import', async (req, res) => {
  try {
    const { data } = req.body;
    
    if (!Array.isArray(data) || data.length === 0) {
      return res.status(400).json({ success: false, message: '请提供有效的数据数组' });
    }

    let successCount = 0;
    let failCount = 0;
    const errors = [];

    for (const item of data) {
      const result = await dailyReportService.saveDailyData(item);
      if (result.success) {
        successCount++;
      } else {
        failCount++;
        errors.push({ date: item.date, message: result.message });
      }
    }

    res.json({
      success: true,
      message: `导入完成：成功${successCount}条，失败${failCount}条`,
      errors: errors.length > 0 ? errors.slice(0, 10) : undefined
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/v1/daily-report/export
 * 导出数据为CSV
 */
router.get('/export', async (req, res) => {
  try {
    const storeId = req.query.storeId || 'default';
    const days = parseInt(req.query.days) || 30;
    
    const data = await dailyReportService.getHistory(storeId, days);
    
    // 生成CSV
    const headers = ['日期', '营业额', '客流量', '客单价', '食材成本', '人工成本', '其他成本', '毛利率'];
    const csvRows = [headers.join(',')];
    
    for (const row of data) {
      csvRows.push([
        row.date,
        row.revenue,
        row.customer_count,
        row.avg_ticket,
        row.food_cost || 0,
        row.labor_cost || 0,
        row.other_cost || 0,
        row.gross_margin || 0
      ].join(','));
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=daily-report-${storeId}.csv`);
    res.send('\uFEFF' + csvRows.join('\n')); // BOM for Excel
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/v1/daily-report/share-html
 * 生成可分享的日报HTML（用于截图）
 */
router.get('/share-html', async (req, res) => {
  try {
    const storeId = req.query.storeId || 'default';
    const date = req.query.date || new Date().toISOString().split('T')[0];
    
    // 获取数据
    const result = await dailyReportService.analyzeDaily(storeId, date);
    if (!result.success) {
      return res.status(404).json({ success: false, message: result.message });
    }

    const data = result.data;
    const trend = data.trends?.dayOverDay;
    const trendValue = trend && trend !== '无对比数据' 
      ? parseFloat(trend.replace(/[+%]/g, ''))
      : 0;

    // 获取门店名称
    let storeName = '我的餐厅';
    try {
      const users = require('../services/authService');
      const userInfo = await users.getUserInfo(req.user?.userId);
      if (userInfo.success) {
        storeName = userInfo.user.storeName || storeName;
      }
    } catch (e) {}

    const imageData = {
      storeName,
      date: result.data.date,
      revenue: result.data.revenue,
      customerCount: result.data.customer_count,
      avgTicket: result.data.avg_ticket,
      grossMargin: result.data.gross_margin,
      trend: trendValue,
      topDishes: result.data.top_dishes || [],
      analysis: result.data.ai_analysis || '',
      generatedAt: new Date().toLocaleString('zh-CN')
    };

    const html = generateHTML(imageData);
    res.send(html);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

function generateHTML(data) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>经营日报 - ${data.storeName}</title>
  <style>
    body { font-family: 'Microsoft YaHei', sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; }
    .report { background: white; border-radius: 16px; padding: 24px; box-shadow: 0 10px 40px rgba(0,0,0,0.15); }
    .header { text-align: center; padding-bottom: 20px; border-bottom: 2px solid #f0f0f0; }
    .store-name { font-size: 20px; font-weight: bold; color: #333; }
    .date { color: #999; margin-top: 8px; }
    .stats { display: grid; grid-template-columns: 2fr 1fr; gap: 12px; margin-top: 20px; }
    .stat-item { background: #f8f9fa; border-radius: 12px; padding: 16px; text-align: center; }
    .stat-label { color: #666; font-size: 12px; margin-bottom: 4px; }
    .stat-value { font-size: 24px; font-weight: bold; color: #333; }
    .stat-value.revenue { color: #e74c3c; }
    .stat-value.trend.up { color: #27ae60; }
    .stat-value.trend.down { color: #e74c3c; }
    .trend-icon { font-size: 16px; }
    .top-dishes { margin-top: 20px; }
    .section-title { font-size: 16px; font-weight: bold; color: #333; margin-bottom: 12px; }
    .dish-item { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
    .dish-name { color: #333; }
    .dish-sales { color: #666; }
    .analysis { margin-top: 20px; background: #fff3cd; border-left: 4px solid #ffc107; padding: 12px 16px; border-radius: 0 8px 8px 0; }
    .analysis-title { font-weight: bold; color: #856404; margin-bottom: 8px; }
    .analysis-content { color: #856404; font-size: 13px; line-height: 1.6; }
    .footer { text-align: center; margin-top: 20px; color: #999; font-size: 12px; }
  </style>
</head>
<body>
  <div class="report">
    <div class="header">
      <div class="store-name">🍽️ ${data.storeName}</div>
      <div class="date">📅 ${data.date} 经营日报</div>
    </div>
    <div class="stats">
      <div class="stat-item">
        <div class="stat-label">当日营业额</div>
        <div class="stat-value revenue">¥${(data.revenue || 0).toLocaleString()}</div>
      </div>
      <div class="stat-item">
        <div class="stat-label">客流量</div>
        <div class="stat-value">${data.customerCount || 0}人</div>
      </div>
      <div class="stat-item">
        <div class="stat-label">客单价</div>
        <div class="stat-value">¥${(data.avgTicket || 0).toFixed(2)}</div>
      </div>
      <div class="stat-item">
        <div class="stat-label">环比趋势</div>
        <div class="stat-value trend ${(data.trend >= 0 ? 'up' : 'down')}">
          ${data.trend >= 0 ? '↑' : '↓'} ${Math.abs(data.trend || 0).toFixed(1)}%
        </div>
      </div>
    </div>
    <div class="top-dishes">
      <div class="section-title">🔥 热销菜品</div>
      ${(data.topDishes || []).slice(0, 5).map((dish, i) => `
      <div class="dish-item">
        <span class="dish-name">${i + 1}. ${dish.name || dish}</span>
        <span class="dish-sales">${dish.sales || '-'}</span>
      </div>
      `).join('')}
    </div>
    ${data.analysis ? `
    <div class="analysis">
      <div class="analysis-title">💡 AI分析建议</div>
      <div class="analysis-content">${data.analysis}</div>
    </div>
    ` : ''}
    <div class="footer">生成时间: ${data.generatedAt}</div>
  </div>
</body>
</html>`;
}

module.exports = router;
