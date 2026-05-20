/**
 * AI智能定价服务
 * 第二阶段核心功能：根据成本、市场、竞品提供定价建议
 */

const db = require('../database/db');
const llmService = require('./llm-service');
const logger = require('../utils/logger');

class PricingService {
  constructor() {
    this.defaultMargin = 0.6; // 默认毛利率60%
    this.minMargin = 0.3;    // 最低毛利率30%
    this.maxMargin = 0.8;    // 最高毛利率80%
  }

  /**
   * 获取菜品定价建议
   */
  async getPricingSuggestion(dishId, competitorPrices = null) {
    try {
      // 获取菜品信息
      const dish = await db.query(
        `SELECT d.*, dc.name as category_name, r.id as recipe_id
         FROM dishes d
         LEFT JOIN dish_categories dc ON d.category_id = dc.id
         LEFT JOIN recipes r ON d.id = r.dish_id
         WHERE d.id = ?`,
        [dishId]
      );
      
      if (dish.length === 0) {
        return { success: false, message: '菜品不存在' };
      }
      
      const dishInfo = dish[0];
      
      // 获取配方成本
      const recipeCost = await this.getRecipeCost(dishId);
      
      // 计算基础定价
      const basePrice = this.calculateBasePrice(recipeCost);
      
      // 市场调整
      const marketAdjustedPrice = await this.adjustForMarket(dishInfo, basePrice, competitorPrices);
      
      // AI深度分析
      const aiAnalysis = await this.getAIAnalysis(dishInfo, recipeCost, marketAdjustedPrice, competitorPrices);
      
      // 生成最终建议
      const finalSuggestion = {
        dishId,
        dishName: dishInfo.name,
        category: dishInfo.category_name,
        costPrice: recipeCost,
        currentPrice: dishInfo.selling_price,
        basePrice,
        suggestedPrice: marketAdjustedPrice,
        priceRange: {
          min: Math.round(basePrice * 0.9 * 100) / 100,
          max: Math.round(basePrice * 1.3 * 100) / 100
        },
        grossMargin: {
          current: dishInfo.gross_margin_percent,
          suggested: ((marketAdjustedPrice - recipeCost) / marketAdjustedPrice * 100).toFixed(2)
        },
        aiAnalysis,
        confidence: aiAnalysis.confidence,
        factors: aiAnalysis.factors,
        reasoning: aiAnalysis.reasoning,
        recommendations: aiAnalysis.recommendations,
        risks: aiAnalysis.risks,
        createdAt: new Date().toISOString()
      };
      
      // 保存建议记录
      await this.saveSuggestion(finalSuggestion);
      
      return { success: true, suggestion: finalSuggestion };
    } catch (error) {
      logger.error('获取定价建议失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取配方成本
   */
  async getRecipeCost(dishId) {
    const recipe = await db.query(
      `SELECT SUM(ri.quantity * ri.unit_price) as total_cost
       FROM recipe_ingredients ri
       JOIN recipes r ON ri.recipe_id = r.id
       WHERE r.dish_id = ?`,
      [dishId]
    );
    
    return recipe[0]?.total_cost || 0;
  }

  /**
   * 计算基础定价（成本加成法）
   */
  calculateBasePrice(costPrice, targetMargin = null) {
    const margin = targetMargin || this.defaultMargin;
    return costPrice / (1 - margin);
  }

  /**
   * 根据市场调整价格
   */
  async adjustForMarket(dishInfo, basePrice, competitorPrices) {
    let adjustedPrice = basePrice;
    
    if (competitorPrices && competitorPrices.length > 0) {
      const avgCompetitorPrice = competitorPrices.reduce((sum, p) => sum + p, 0) / competitorPrices.length;
      const minCompetitorPrice = Math.min(...competitorPrices);
      const maxCompetitorPrice = Math.max(...competitorPrices);
      
      // 市场权重（可以根据菜品分类调整）
      const marketWeight = 0.4; // 市场占40%权重
      
      // 如果竞品价格合理，在区间内采用竞品均值
      if (basePrice >= minCompetitorPrice * 0.8 && basePrice <= maxCompetitorPrice * 1.2) {
        adjustedPrice = basePrice * (1 - marketWeight) + avgCompetitorPrice * marketWeight;
      }
      // 如果成本加成价格低于市场最低价，提升到合理区间
      else if (basePrice < minCompetitorPrice * 0.7) {
        adjustedPrice = minCompetitorPrice * 0.95;
      }
      // 如果成本加成价格远高于市场最高价，降低定价
      else if (basePrice > maxCompetitorPrice * 1.3) {
        adjustedPrice = maxCompetitorPrice * 1.1;
      }
    }
    
    // 四舍五入到整数或0.5
    adjustedPrice = Math.round(adjustedPrice);
    if (adjustedPrice % 1 !== 0) {
      adjustedPrice = Math.round(adjustedPrice * 2) / 2;
    }
    
    return adjustedPrice;
  }

  /**
   * 获取AI深度分析
   */
  async getAIAnalysis(dishInfo, costPrice, suggestedPrice, competitorPrices) {
    // 构建分析提示词
    const systemPrompt = `你是一位专业的餐饮定价分析师。你的职责是根据菜品成本、市场行情和竞争环境，给出科学合理的定价建议。

分析要点：
1. 成本结构分析（食材成本占比）
2. 市场定位（高端/中端/大众）
3. 竞争策略（差异化/跟随/低价）
4. 利润空间评估
5. 风险提示

输出格式（JSON）：
{
  "confidence": 0.85,  // 置信度0-1
  "factors": ["成本优势", "市场认可", "品牌溢价"],  // 定价因素
  "reasoning": "详细分析理由...",  // 推理过程
  "recommendations": ["建议1", "建议2"],  // 具体建议
  "risks": ["风险1", "风险2"]  // 潜在风险
}`;

    const userPrompt = `请分析以下菜品的定价策略：

【菜品信息】
名称：${dishInfo.name}
分类：${dishInfo.category_name || '未分类'}
描述：${dishInfo.description || '无'}

【成本分析】
食材成本：${costPrice.toFixed(2)}元
当前售价：${dishInfo.selling_price}元
当前毛利率：${dishInfo.gross_margin_percent.toFixed(2)}%

【建议售价】
基础定价：${this.calculateBasePrice(costPrice).toFixed(2)}元
市场调整后：${suggestedPrice.toFixed(2)}元

${competitorPrices ? `【竞品价格】\n${competitorPrices.map((p, i) => `竞品${i + 1}：${p}元`).join('\n')}` : ''}

请给出详细的定价分析和最优建议。`;

    try {
      const result = await llmService.chat({
        messages: [{ role: 'user', content: userPrompt }],
        systemPrompt
      });
      
      if (result.success) {
        // 解析AI返回的JSON
        let analysis;
        try {
          const jsonMatch = result.reply.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            analysis = JSON.parse(jsonMatch[0]);
          } else {
            analysis = {
              confidence: 0.7,
              factors: ['成本加成', '市场调整'],
              reasoning: result.reply,
              recommendations: ['保持建议售价'],
              risks: ['市场波动风险']
            };
          }
        } catch (e) {
          logger.error('解析AI分析结果失败:', e);
          analysis = {
            confidence: 0.6,
            factors: ['成本加成', '市场调整'],
            reasoning: result.reply,
            recommendations: ['保持建议售价'],
            risks: ['市场波动风险']
          };
        }
        
        return analysis;
      } else {
        // LLM调用失败，返回默认分析
        return this.getDefaultAnalysis(dishInfo, costPrice, suggestedPrice);
      }
    } catch (error) {
      logger.error('AI分析失败:', error);
      return this.getDefaultAnalysis(dishInfo, costPrice, suggestedPrice);
    }
  }

  /**
   * 获取默认分析（当LLM不可用时）
   */
  getDefaultAnalysis(dishInfo, costPrice, suggestedPrice) {
    const margin = ((suggestedPrice - costPrice) / suggestedPrice * 100).toFixed(2);
    
    return {
      confidence: 0.7,
      factors: [
        '食材成本',
        '人工成本',
        '店铺运营成本',
        '合理利润'
      ],
      reasoning: `基于成本加成法，建议售价${suggestedPrice}元，可获得约${margin}%的毛利率。${suggestedPrice > dishInfo.selling_price ? '相比当前售价，建议提价以提升利润。' : '定价合理。'}`,
      recommendations: [
        `建议售价：${suggestedPrice}元`,
        `目标毛利率：${margin}%`,
        '定期更新食材价格以保持成本准确',
        '关注竞品价格动态'
      ],
      risks: [
        '食材价格波动',
        '市场竞争加剧',
        '消费者价格敏感度'
      ]
    };
  }

  /**
   * 保存定价建议记录
   */
  async saveSuggestion(suggestion) {
    try {
      await db.query(
        `INSERT INTO price_suggestions (
          dish_id, cost_price, current_price, suggested_price,
          price_range_min, price_range_max, confidence,
          factors, reasoning, status, ai_model
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          suggestion.dishId,
          suggestion.costPrice,
          suggestion.currentPrice,
          suggestion.suggestedPrice,
          suggestion.priceRange.min,
          suggestion.priceRange.max,
          suggestion.confidence,
          JSON.stringify(suggestion.factors),
          suggestion.reasoning,
          'pending',
          'deepseek-chat'
        ]
      );
    } catch (error) {
      logger.error('保存定价建议失败:', error);
    }
  }

  /**
   * 批量获取定价建议
   */
  async batchGetSuggestions(dishIds = null) {
    try {
      let query = `
        SELECT d.id, d.name, d.selling_price, d.cost_price,
               dc.name as category_name
        FROM dishes d
        LEFT JOIN dish_categories dc ON d.category_id = dc.id
        WHERE d.status = 'active'
      `;
      const params = [];
      
      if (dishIds && dishIds.length > 0) {
        query += ` AND d.id IN (${dishIds.map(() => '?').join(',')})`;
        params.push(...dishIds);
      }
      
      const dishes = await db.query(query, params);
      
      const suggestions = [];
      for (const dish of dishes) {
        const result = await this.getPricingSuggestion(dish.id);
        if (result.success) {
          suggestions.push(result.suggestion);
        }
      }
      
      return { success: true, suggestions };
    } catch (error) {
      logger.error('批量获取定价建议失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 应用定价建议
   */
  async applySuggestion(dishId, newPrice, reason = '') {
    try {
      // 获取当前价格
      const dish = await db.query(
        'SELECT selling_price FROM dishes WHERE id = ?',
        [dishId]
      );
      
      if (dish.length === 0) {
        return { success: false, message: '菜品不存在' };
      }
      
      const oldPrice = dish[0].selling_price;
      
      // 更新菜品价格
      await db.query(
        'UPDATE dishes SET selling_price = ?, updated_at = datetime("now", "localtime") WHERE id = ?',
        [newPrice, dishId]
      );
      
      // 重新计算毛利率
      await db.query(
        `UPDATE dishes SET 
          gross_margin = selling_price - cost_price,
          gross_margin_percent = CASE WHEN selling_price > 0 
            THEN ((selling_price - cost_price) / selling_price * 100) 
            ELSE 0 END
         WHERE id = ?`,
        [newPrice, dishId]
      );
      
      // 记录价格变更
      await db.query(
        `INSERT INTO price_history (
          dish_id, old_price, new_price, change_reason, change_type
        ) VALUES (?, ?, ?, ?, ?)`,
        [dishId, oldPrice, newPrice, reason, 'ai_suggestion']
      );
      
      // 更新建议状态
      await db.query(
        `UPDATE price_suggestions SET 
          status = 'accepted',
          applied_price = ?,
          applied_at = datetime('now', 'localtime')
         WHERE dish_id = ? AND status = 'pending'`,
        [newPrice, dishId]
      );
      
      logger.info(`应用定价建议: 菜品${dishId} ${oldPrice} -> ${newPrice}`);
      
      return {
        success: true,
        message: '价格已更新',
        oldPrice,
        newPrice,
        changeAmount: newPrice - oldPrice
      };
    } catch (error) {
      logger.error('应用定价建议失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取定价历史
   */
  async getPriceHistory(dishId, limit = 20) {
    try {
      const history = await db.query(
        `SELECT * FROM price_history 
         WHERE dish_id = ? 
         ORDER BY created_at DESC 
         LIMIT ?`,
        [dishId, limit]
      );
      
      return { success: true, history };
    } catch (error) {
      logger.error('获取价格历史失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取定价分析报告
   */
  async getPricingReport() {
    try {
      const dishes = await db.query(
        `SELECT d.*, dc.name as category_name,
                (SELECT suggested_price FROM price_suggestions WHERE dish_id = d.id ORDER BY created_at DESC LIMIT 1) as latest_suggestion
         FROM dishes d
         LEFT JOIN dish_categories dc ON d.category_id = dc.id
         WHERE d.status = 'active'
         ORDER BY d.gross_margin_percent ASC`
      );
      
      // 统计信息
      const stats = {
        totalDishes: dishes.length,
        avgPrice: dishes.reduce((sum, d) => sum + d.selling_price, 0) / dishes.length,
        avgCost: dishes.reduce((sum, d) => sum + d.cost_price, 0) / dishes.length,
        avgMargin: dishes.reduce((sum, d) => sum + d.gross_margin_percent, 0) / dishes.length,
        lowMarginCount: dishes.filter(d => d.gross_margin_percent < 30).length,
        highMarginCount: dishes.filter(d => d.gross_margin_percent > 70).length,
        priceIncreaseCount: dishes.filter(d => d.latest_suggestion > d.selling_price).length,
        priceDecreaseCount: dishes.filter(d => d.latest_suggestion < d.selling_price).length
      };
      
      // 需要调价的菜品
      const needAdjustment = dishes.filter(d => {
        return d.latest_suggestion && Math.abs(d.latest_suggestion - d.selling_price) / d.selling_price > 0.1;
      });
      
      return {
        success: true,
        dishes,
        stats,
        needAdjustment
      };
    } catch (error) {
      logger.error('获取定价报告失败:', error);
      return { success: false, message: error.message };
    }
  }
}

module.exports = new PricingService();
