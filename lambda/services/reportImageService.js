/**
 * 日报图片生成服务
 * 生成可分享的日报图片
 */

class ReportImageGenerator {
  /**
   * 生成日报图片数据URL
   */
  generateImageData(data) {
    // 返回图片数据对象，供前端Canvas渲染
    return {
      storeName: data.storeName || '我的餐厅',
      date: this.formatDate(data.date),
      revenue: this.formatMoney(data.revenue),
      customers: data.customerCount || 0,
      avgTicket: this.formatMoney(data.avgTicket),
      grossMargin: data.grossMargin || 0,
      trend: data.trend || 0, // 环比变化百分比
      topDishes: data.topDishes || [],
      analysis: data.analysis || '',
      generatedAt: new Date().toLocaleString('zh-CN')
    };
  }

  /**
   * 格式化日期
   */
  formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }

  /**
   * 格式化金额
   */
  formatMoney(amount) {
    if (!amount && amount !== 0) return '0';
    return Number(amount).toLocaleString('zh-CN');
  }

  /**
   * 生成HTML模板（用于截图）
   */
  generateHTML(data) {
    const trendClass = data.trend >= 0 ? 'up' : 'down';
    const trendIcon = data.trend >= 0 ? '↑' : '↓';
    const topDishesHTML = (data.topDishes || []).slice(0, 5).map(d => 
      `<span class="dish-tag">${typeof d === 'string' ? d : d.name}</span>`
    ).join('');

    return `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { 
  font-family: -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
  min-height: 100vh;
}
.container {
  max-width: 400px;
  margin: 0 auto;
  background: white;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 10px 40px rgba(0,0,0,0.2);
}
.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 24px;
  text-align: center;
}
.header h1 { font-size: 20px; margin-bottom: 4px; }
.header .date { opacity: 0.9; font-size: 14px; }
.store-name { font-size: 16px; margin-top: 8px; opacity: 0.9; }
.stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1px;
  background: #eee;
}
.stat {
  background: white;
  padding: 20px;
  text-align: center;
}
.stat-value { font-size: 28px; font-weight: 700; color: #667eea; }
.stat-value.green { color: #10b981; }
.stat-value.red { color: #ef4444; }
.stat-label { font-size: 12px; color: #888; margin-top: 4px; }
.trend {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
  margin-top: 4px;
}
.trend.up { background: #d1fae5; color: #10b981; }
.trend.down { background: #fee2e2; color: #ef4444; }
.section { padding: 20px; border-top: 1px solid #eee; }
.section-title { font-size: 14px; font-weight: 600; color: #333; margin-bottom: 12px; }
.dish-tags { display: flex; flex-wrap: wrap; gap: 8px; }
.dish-tag {
  background: #e0e7ff;
  color: #4338ca;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 13px;
}
.analysis {
  background: #f8f9fa;
  padding: 16px;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.6;
  color: #444;
  white-space: pre-wrap;
}
.footer {
  padding: 16px 20px;
  background: #f8f9fa;
  text-align: center;
  font-size: 12px;
  color: #888;
}
.brand { color: #667eea; font-weight: 600; }
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <h1>📊 AI经营日报</h1>
    <div class="date">${data.date}</div>
    <div class="store-name">${data.storeName}</div>
  </div>
  
  <div class="stats">
    <div class="stat">
      <div class="stat-value">¥${data.revenue}</div>
      <div class="stat-label">营业额</div>
    </div>
    <div class="stat">
      <div class="stat-value">${data.customers}人</div>
      <div class="stat-label">客流量</div>
    </div>
    <div class="stat">
      <div class="stat-value">¥${data.avgTicket}</div>
      <div class="stat-label">客单价</div>
    </div>
    <div class="stat">
      <div class="stat-value ${trendClass}">${data.grossMargin}%</div>
      <div class="stat-label">毛利率</div>
    </div>
  </div>
  
  <div class="section">
    <div class="section-title">📈 环比变化</div>
    <span class="trend ${trendClass}">${trendIcon} ${Math.abs(data.trend)}%</span>
  </div>
  
  ${topDishesHTML ? `
  <div class="section">
    <div class="section-title">🔥 热销菜品</div>
    <div class="dish-tags">${topDishesHTML}</div>
  </div>
  ` : ''}
  
  ${data.analysis ? `
  <div class="section">
    <div class="section-title">🤖 AI分析</div>
    <div class="analysis">${data.analysis}</div>
  </div>
  ` : ''}
  
  <div class="footer">
    由 <span class="brand">AI餐饮经营日报</span> 生成 · ${data.generatedAt}
  </div>
</div>
</body>
</html>`;
  }
}

module.exports = new ReportImageGenerator();
