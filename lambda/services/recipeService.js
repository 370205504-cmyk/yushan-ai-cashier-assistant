/**
 * 配方管理系统
 * 第二阶段核心服务：菜品配方、食材、成本计算
 */

const db = require('../database/db');
const logger = require('../utils/logger');

class RecipeService {
  /**
   * 获取所有食材分类
   */
  async getIngredientCategories() {
    try {
      const categories = await db.query(
        'SELECT * FROM ingredient_categories ORDER BY sort_order ASC'
      );
      return { success: true, categories };
    } catch (error) {
      logger.error('获取食材分类失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取所有食材
   */
  async getIngredients(categoryId = null) {
    try {
      let query = `
        SELECT i.*, ic.name as category_name, ic.icon as category_icon
        FROM ingredients i
        LEFT JOIN ingredient_categories ic ON i.category_id = ic.id
      `;
      const params = [];
      
      if (categoryId) {
        query += ' WHERE i.category_id = ?';
        params.push(categoryId);
      }
      
      query += ' ORDER BY i.category_id, i.name';
      
      const ingredients = await db.query(query, params);
      return { success: true, ingredients };
    } catch (error) {
      logger.error('获取食材列表失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取单个食材详情
   */
  async getIngredient(id) {
    try {
      const ingredient = await db.query(
        `SELECT i.*, ic.name as category_name
         FROM ingredients i
         LEFT JOIN ingredient_categories ic ON i.category_id = ic.id
         WHERE i.id = ?`,
        [id]
      );
      
      if (ingredient.length === 0) {
        return { success: false, message: '食材不存在' };
      }
      
      return { success: true, ingredient: ingredient[0] };
    } catch (error) {
      logger.error('获取食材详情失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 添加食材
   */
  async addIngredient(data) {
    try {
      const result = await db.query(
        `INSERT INTO ingredients (
          name, name_en, category_id, unit, unit_price,
          supplier, min_order, shelf_life_days, storage_method,
          specification, barcode, status, remarks
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.name, data.name_en || '', data.category_id || null,
          data.unit || 'g', data.unit_price || 0,
          data.supplier || '', data.min_order || 0,
          data.shelf_life_days || 0, data.storage_method || '',
          data.specification || '', data.barcode || '',
          data.status || 'active', data.remarks || ''
        ]
      );
      
      logger.info(`添加食材: ${data.name}`);
      return { success: true, id: result.insertId };
    } catch (error) {
      logger.error('添加食材失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 更新食材
   */
  async updateIngredient(id, data) {
    try {
      const fields = [];
      const values = [];
      
      const allowedFields = [
        'name', 'name_en', 'category_id', 'unit', 'unit_price',
        'supplier', 'min_order', 'shelf_life_days', 'storage_method',
        'specification', 'barcode', 'status', 'remarks'
      ];
      
      for (const field of allowedFields) {
        if (data[field] !== undefined) {
          fields.push(`${field} = ?`);
          values.push(data[field]);
        }
      }
      
      if (fields.length === 0) {
        return { success: false, message: '没有可更新的字段' };
      }
      
      values.push(id);
      await db.query(
        `UPDATE ingredients SET ${fields.join(', ')} WHERE id = ?`,
        values
      );
      
      logger.info(`更新食材: ${id}`);
      return { success: true };
    } catch (error) {
      logger.error('更新食材失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 更新食材价格
   */
  async updateIngredientPrice(id, newPrice, reason = '', operator = 'system') {
    try {
      // 获取当前价格
      const ingredient = await db.query(
        'SELECT * FROM ingredients WHERE id = ?',
        [id]
      );
      
      if (ingredient.length === 0) {
        return { success: false, message: '食材不存在' };
      }
      
      const oldPrice = ingredient[0].unit_price;
      const changeAmount = newPrice - oldPrice;
      const changePercent = oldPrice > 0 ? (changeAmount / oldPrice * 100) : 0;
      
      // 更新食材价格
      await db.query(
        'UPDATE ingredients SET unit_price = ? WHERE id = ?',
        [newPrice, id]
      );
      
      // 记录价格历史
      await db.query(
        `INSERT INTO ingredient_price_history (
          ingredient_id, old_price, new_price, change_amount,
          change_percent, change_reason, operator
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, oldPrice, newPrice, changeAmount, changePercent, reason, operator]
      );
      
      logger.info(`更新食材价格: ${ingredient[0].name} ${oldPrice} -> ${newPrice}`);
      return { 
        success: true, 
        message: '价格已更新',
        oldPrice, 
        newPrice, 
        changeAmount, 
        changePercent 
      };
    } catch (error) {
      logger.error('更新食材价格失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取食材价格历史
   */
  async getIngredientPriceHistory(ingredientId, limit = 30) {
    try {
      const history = await db.query(
        `SELECT * FROM ingredient_price_history 
         WHERE ingredient_id = ? 
         ORDER BY created_at DESC 
         LIMIT ?`,
        [ingredientId, limit]
      );
      
      return { success: true, history };
    } catch (error) {
      logger.error('获取价格历史失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取所有菜品分类
   */
  async getDishCategories() {
    try {
      const categories = await db.query(
        'SELECT * FROM dish_categories ORDER BY sort_order ASC'
      );
      return { success: true, categories };
    } catch (error) {
      logger.error('获取菜品分类失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取所有菜品
   */
  async getDishes(categoryId = null) {
    try {
      let query = `
        SELECT d.*, dc.name as category_name, dc.icon as category_icon,
               r.id as recipe_id
        FROM dishes d
        LEFT JOIN dish_categories dc ON d.category_id = dc.id
        LEFT JOIN recipes r ON d.id = r.dish_id
      `;
      const params = [];
      
      if (categoryId) {
        query += ' WHERE d.category_id = ?';
        params.push(categoryId);
      }
      
      query += ' ORDER BY d.category_id, d.name';
      
      const dishes = await db.query(query, params);
      return { success: true, dishes };
    } catch (error) {
      logger.error('获取菜品列表失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取菜品详情（含配方）
   */
  async getDish(id) {
    try {
      const dish = await db.query(
        `SELECT d.*, dc.name as category_name
         FROM dishes d
         LEFT JOIN dish_categories dc ON d.category_id = dc.id
         WHERE d.id = ?`,
        [id]
      );
      
      if (dish.length === 0) {
        return { success: false, message: '菜品不存在' };
      }
      
      // 获取配方
      const recipe = await db.query(
        'SELECT * FROM recipes WHERE dish_id = ?',
        [id]
      );
      
      let recipeIngredients = [];
      if (recipe.length > 0) {
        recipeIngredients = await db.query(
          `SELECT ri.*, i.name as ingredient_name, i.unit as base_unit, i.unit_price as current_price
           FROM recipe_ingredients ri
           LEFT JOIN ingredients i ON ri.ingredient_id = i.id
           WHERE ri.recipe_id = ?`,
          [recipe[0].id]
        );
      }
      
      return { 
        success: true, 
        dish: dish[0],
        recipe: recipe.length > 0 ? recipe[0] : null,
        recipeIngredients 
      };
    } catch (error) {
      logger.error('获取菜品详情失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 添加菜品
   */
  async addDish(data) {
    try {
      const result = await db.query(
        `INSERT INTO dishes (
          name, name_en, category_id, code, description, image_url,
          unit, selling_price, cost_price, gross_margin,
          prep_time, cook_time, difficulty, tags,
          is_recommended, is_signature, status, remarks
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.name, data.name_en || '', data.category_id || null,
          data.code || '', data.description || '', data.image_url || '',
          data.unit || '份', data.selling_price || 0, data.cost_price || 0,
          data.gross_margin || 0, data.prep_time || 15, data.cook_time || 10,
          data.difficulty || 'easy', data.tags || '',
          data.is_recommended ? 1 : 0, data.is_signature ? 1 : 0,
          data.status || 'active', data.remarks || ''
        ]
      );
      
      logger.info(`添加菜品: ${data.name}`);
      return { success: true, id: result.insertId };
    } catch (error) {
      logger.error('添加菜品失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 更新菜品
   */
  async updateDish(id, data) {
    try {
      const fields = [];
      const values = [];
      
      const allowedFields = [
        'name', 'name_en', 'category_id', 'code', 'description', 'image_url',
        'unit', 'selling_price', 'cost_price', 'gross_margin',
        'prep_time', 'cook_time', 'difficulty', 'tags',
        'is_recommended', 'is_signature', 'status', 'remarks'
      ];
      
      for (const field of allowedFields) {
        if (data[field] !== undefined) {
          fields.push(`${field} = ?`);
          if (field === 'is_recommended' || field === 'is_signature') {
            values.push(data[field] ? 1 : 0);
          } else {
            values.push(data[field]);
          }
        }
      }
      
      if (fields.length === 0) {
        return { success: false, message: '没有可更新的字段' };
      }
      
      values.push(id);
      await db.query(
        `UPDATE dishes SET ${fields.join(', ')} WHERE id = ?`,
        values
      );
      
      logger.info(`更新菜品: ${id}`);
      return { success: true };
    } catch (error) {
      logger.error('更新菜品失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 创建或更新配方
   */
  async saveRecipe(dishId, recipeData, ingredients) {
    try {
      // 检查配方是否存在
      const existing = await db.query(
        'SELECT * FROM recipes WHERE dish_id = ?',
        [dishId]
      );
      
      let recipeId;
      
      if (existing.length > 0) {
        // 更新配方
        recipeId = existing[0].id;
        await db.query(
          `UPDATE recipes SET 
            name = ?, description = ?, servings = ?,
            prep_method = ?, cook_method = ?, tips = ?,
            image_url = ?, video_url = ?, difficulty = ?,
            version = version + 1,
            updated_at = datetime('now', 'localtime')
           WHERE id = ?`,
          [
            recipeData.name || '', recipeData.description || '',
            recipeData.servings || 1, recipeData.prep_method || '',
            recipeData.cook_method || '', recipeData.tips || '',
            recipeData.image_url || '', recipeData.video_url || '',
            recipeData.difficulty || 'easy', recipeId
          ]
        );
        
        // 删除旧的配方食材
        await db.query('DELETE FROM recipe_ingredients WHERE recipe_id = ?', [recipeId]);
      } else {
        // 创建新配方
        const result = await db.query(
          `INSERT INTO recipes (
            dish_id, name, description, servings,
            prep_method, cook_method, tips,
            image_url, video_url, difficulty, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            dishId, recipeData.name || '', recipeData.description || '',
            recipeData.servings || 1, recipeData.prep_method || '',
            recipeData.cook_method || '', recipeData.tips || '',
            recipeData.image_url || '', recipeData.video_url || '',
            recipeData.difficulty || 'easy', 'active'
          ]
        );
        recipeId = result.insertId;
      }
      
      // 添加配方食材
      let totalCost = 0;
      for (const ing of ingredients) {
        const cost = ing.quantity * (ing.unit_price || 0);
        totalCost += cost;
        
        await db.query(
          `INSERT INTO recipe_ingredients (
            recipe_id, ingredient_id, quantity, unit,
            unit_price, cost, is_optional, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            recipeId, ing.ingredient_id, ing.quantity, ing.unit,
            ing.unit_price || 0, cost, ing.is_optional ? 1 : 0, ing.notes || ''
          ]
        );
      }
      
      // 更新配方的估算成本
      await db.query(
        'UPDATE recipes SET estimated_cost = ? WHERE id = ?',
        [totalCost, recipeId]
      );
      
      // 自动计算菜品成本和毛利率
      await this.calculateDishCost(dishId, totalCost);
      
      logger.info(`保存配方: 菜品ID ${dishId}, 成本 ${totalCost}`);
      return { success: true, recipeId, totalCost };
    } catch (error) {
      logger.error('保存配方失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 计算菜品成本
   */
  async calculateDishCost(dishId, recipeCost = null) {
    try {
      // 获取菜品信息
      const dish = await db.query(
        'SELECT * FROM dishes WHERE id = ?',
        [dishId]
      );
      
      if (dish.length === 0) {
        return { success: false, message: '菜品不存在' };
      }
      
      let cost = recipeCost;
      
      // 如果没有传入配方成本，从配方计算
      if (cost === null) {
        const recipe = await db.query(
          `SELECT SUM(ri.quantity * ri.unit_price) as total_cost
           FROM recipe_ingredients ri
           JOIN recipes r ON ri.recipe_id = r.id
           WHERE r.dish_id = ?`,
          [dishId]
        );
        cost = recipe[0]?.total_cost || 0;
      }
      
      const sellingPrice = dish[0].selling_price;
      const grossMargin = sellingPrice > 0 ? ((sellingPrice - cost) / sellingPrice * 100) : 0;
      
      // 更新菜品成本
      await db.query(
        `UPDATE dishes SET 
          cost_price = ?, 
          gross_margin = ?,
          gross_margin_percent = ?
         WHERE id = ?`,
        [cost, sellingPrice - cost, grossMargin, dishId]
      );
      
      // 记录成本计算
      await db.query(
        `INSERT INTO cost_calculations (
          dish_id, calculation_type, total_cost, suggested_price,
          selling_price, gross_margin, is_auto_calculated
        ) VALUES (?, 'calculated', ?, ?, ?, ?, 1)`,
        [dishId, cost, sellingPrice, grossMargin]
      );
      
      return { 
        success: true, 
        costPrice: cost, 
        sellingPrice, 
        grossMargin 
      };
    } catch (error) {
      logger.error('计算菜品成本失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 批量计算成本
   */
  async calculateAllDishCosts() {
    try {
      const dishes = await db.query('SELECT id FROM dishes');
      
      const results = [];
      for (const dish of dishes) {
        const result = await this.calculateDishCost(dish.id);
        results.push({
          dishId: dish.id,
          ...result
        });
      }
      
      return { success: true, results };
    } catch (error) {
      logger.error('批量计算成本失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取成本分析报表
   */
  async getCostAnalysis(startDate, endDate) {
    try {
      const dishes = await db.query(
        `SELECT d.*, dc.name as category_name
         FROM dishes d
         LEFT JOIN dish_categories dc ON d.category_id = dc.id
         WHERE d.status = 'active'
         ORDER BY d.cost_price DESC`
      );
      
      // 按分类统计
      const categoryStats = await db.query(
        `SELECT dc.name, dc.icon, 
                COUNT(d.id) as dish_count,
                SUM(d.cost_price) as total_cost,
                AVG(d.gross_margin_percent) as avg_margin
         FROM dishes d
         LEFT JOIN dish_categories dc ON d.category_id = dc.id
         WHERE d.status = 'active'
         GROUP BY dc.id
         ORDER BY total_cost DESC`
      );
      
      // 成本分布
      const costDistribution = await db.query(
        `SELECT 
          CASE 
            WHEN cost_price < 5 THEN '0-5元'
            WHEN cost_price < 10 THEN '5-10元'
            WHEN cost_price < 20 THEN '10-20元'
            WHEN cost_price < 50 THEN '20-50元'
            ELSE '50元以上'
          END as cost_range,
          COUNT(*) as count
         FROM dishes
         WHERE status = 'active'
         GROUP BY cost_range
         ORDER BY MIN(cost_price)`
      );
      
      return {
        success: true,
        dishes,
        categoryStats,
        costDistribution,
        summary: {
          totalDishes: dishes.length,
          avgCost: dishes.reduce((sum, d) => sum + d.cost_price, 0) / dishes.length || 0,
          avgMargin: dishes.reduce((sum, d) => sum + d.gross_margin_percent, 0) / dishes.length || 0
        }
      };
    } catch (error) {
      logger.error('获取成本分析失败:', error);
      return { success: false, message: error.message };
    }
  }
}

module.exports = new RecipeService();
