/**
 * 配方管理系统 - 增强版（安全+错误处理完善）
 */
const db = require('../database/db');
// 模拟logger，避免缺少依赖
const logger = {
    info: (msg) => console.log('[INFO]', msg),
    error: (msg, err) => console.error('[ERROR]', msg, err?.message || err),
    warn: (msg) => console.warn('[WARN]', msg)
};

// 验证工具函数
const validators = {
    isNonEmptyString: (value) => typeof value === 'string' && value.trim().length > 0,
    isPositiveNumber: (value) => !isNaN(value) && parseFloat(value) >= 0,
    isInteger: (value) => Number.isInteger(Number(value)),
    isInList: (value, list) => list.includes(value),
    
    sanitize: (str) => {
        if (typeof str !== 'string') return str;
        return str.trim()
            .replace(/[^\w\s\u4e00-\u9fa5.,!?()-]/g, '') // 保留中文和基本字符
            .substring(0, 500); // 限制长度
    },
    
    sanitizePrice: (price) => {
        const num = parseFloat(price);
        if (isNaN(num)) return 0;
        return Math.max(0, Math.min(1000000, num)); // 限制在合理范围
    }
};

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
            return { success: false, message: '获取食材分类失败，请稍后重试' };
        }
    }

    /**
     * 获取所有食材
     */
    async getIngredients(categoryId = null) {
        try {
            let sql = `
                SELECT i.*, ic.name as category_name, ic.icon as category_icon
                FROM ingredients i
                LEFT JOIN ingredient_categories ic ON i.category_id = ic.id
            `;
            const params = [];
            
            if (categoryId !== null && categoryId !== '' && !isNaN(categoryId)) {
                sql += ' WHERE i.category_id = ?';
                params.push(parseInt(categoryId));
            }
            
            sql += ' ORDER BY i.category_id, i.name';
            
            const ingredients = await db.query(sql, params);
            return { success: true, ingredients };
        } catch (error) {
            logger.error('获取食材列表失败:', error);
            return { success: false, message: '获取食材列表失败，请稍后重试' };
        }
    }

    /**
     * 获取单个食材详情
     */
    async getIngredient(id) {
        try {
            if (!validators.isInteger(id)) {
                return { success: false, message: '无效的食材ID' };
            }
            
            const ingredient = await db.query(
                `SELECT i.*, ic.name as category_name
                 FROM ingredients i
                 LEFT JOIN ingredient_categories ic ON i.category_id = ic.id
                 WHERE i.id = ?`,
                [parseInt(id)]
            );
            
            if (ingredient.length === 0) {
                return { success: false, message: '食材不存在' };
            }
            
            return { success: true, ingredient: ingredient[0] };
        } catch (error) {
            logger.error('获取食材详情失败:', error);
            return { success: false, message: '获取食材详情失败，请稍后重试' };
        }
    }

    /**
     * 添加食材（安全校验版）
     */
    async addIngredient(data) {
        try {
            // 数据验证
            if (!validators.isNonEmptyString(data.name)) {
                return { success: false, message: '食材名称不能为空' };
            }
            
            if (!validators.isNonEmptyString(data.unit)) {
                return { success: false, message: '请选择计量单位' };
            }
            
            // 数据清理
            const cleanData = {
                name: validators.sanitize(data.name).substring(0, 100),
                name_en: validators.sanitize(data.name_en || '').substring(0, 100),
                category_id: validators.isInteger(data.category_id) ? parseInt(data.category_id) : null,
                unit: data.unit.substring(0, 20),
                unit_price: validators.sanitizePrice(data.unit_price),
                supplier: validators.sanitize(data.supplier || '').substring(0, 200),
                min_order: validators.sanitizePrice(data.min_order),
                shelf_life_days: parseInt(data.shelf_life_days) || 0,
                storage_method: validators.sanitize(data.storage_method || '').substring(0, 100),
                specification: validators.sanitize(data.specification || '').substring(0, 100),
                barcode: data.barcode?.substring(0, 50) || '',
                status: validators.isInList(data.status, ['active', 'inactive']) ? data.status : 'active',
                remarks: validators.sanitize(data.remarks || '').substring(0, 500)
            };
            
            const result = await db.query(
                `INSERT INTO ingredients (
                    name, name_en, category_id, unit, unit_price,
                    supplier, min_order, shelf_life_days, storage_method,
                    specification, barcode, status, remarks
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    cleanData.name,
                    cleanData.name_en,
                    cleanData.category_id,
                    cleanData.unit,
                    cleanData.unit_price,
                    cleanData.supplier,
                    cleanData.min_order,
                    cleanData.shelf_life_days,
                    cleanData.storage_method,
                    cleanData.specification,
                    cleanData.barcode,
                    cleanData.status,
                    cleanData.remarks
                ]
            );
            
            logger.info(`添加食材成功: ${cleanData.name}`);
            return { success: true, id: result.insertId, message: '食材添加成功' };
        } catch (error) {
            logger.error('添加食材失败:', error);
            return { 
                success: false, 
                message: error.code === 'SQLITE_CONSTRAINT' 
                    ? '食材信息有误，请检查后重试' 
                    : '添加食材失败，请稍后重试'
            };
        }
    }

    /**
     * 更新食材
     */
    async updateIngredient(id, data) {
        try {
            if (!validators.isInteger(id)) {
                return { success: false, message: '无效的食材ID' };
            }
            
            // 检查食材是否存在
            const existing = await db.query('SELECT id FROM ingredients WHERE id = ?', [parseInt(id)]);
            if (existing.length === 0) {
                return { success: false, message: '食材不存在' };
            }
            
            const fields = [];
            const params = [];
            
            // 允许更新的字段
            const allowedFields = {
                name: (val) => {
                    if (!validators.isNonEmptyString(val)) return false;
                    fields.push('name = ?');
                    params.push(validators.sanitize(val).substring(0, 100));
                    return true;
                },
                category_id: (val) => {
                    if (val === null || val === '') {
                        fields.push('category_id = NULL');
                        return true;
                    }
                    if (!validators.isInteger(val)) return false;
                    fields.push('category_id = ?');
                    params.push(parseInt(val));
                    return true;
                },
                unit: (val) => {
                    if (!validators.isNonEmptyString(val)) return false;
                    fields.push('unit = ?');
                    params.push(val.substring(0, 20));
                    return true;
                },
                unit_price: (val) => {
                    fields.push('unit_price = ?');
                    params.push(validators.sanitizePrice(val));
                    return true;
                },
                supplier: (val) => {
                    fields.push('supplier = ?');
                    params.push(validators.sanitize(val || '').substring(0, 200));
                    return true;
                },
                status: (val) => {
                    if (!validators.isInList(val, ['active', 'inactive'])) return false;
                    fields.push('status = ?');
                    params.push(val);
                    return true;
                },
                remarks: (val) => {
                    fields.push('remarks = ?');
                    params.push(validators.sanitize(val || '').substring(0, 500));
                    return true;
                }
            };
            
            for (const [key, handler] of Object.entries(allowedFields)) {
                if (data[key] !== undefined) {
                    handler(data[key]);
                }
            }
            
            if (fields.length === 0) {
                return { success: false, message: '没有可更新的字段' };
            }
            
            params.push(parseInt(id));
            await db.query(
                `UPDATE ingredients SET ${fields.join(', ')} WHERE id = ?`,
                params
            );
            
            logger.info(`更新食材成功: ID=${id}`);
            return { success: true, message: '食材更新成功' };
        } catch (error) {
            logger.error('更新食材失败:', error);
            return { success: false, message: '更新食材失败，请稍后重试' };
        }
    }

    /**
     * 更新食材价格（带历史记录）
     */
    async updateIngredientPrice(id, newPrice, reason = '', operator = 'system') {
        try {
            if (!validators.isInteger(id)) {
                return { success: false, message: '无效的食材ID' };
            }
            
            if (!validators.isPositiveNumber(newPrice)) {
                return { success: false, message: '请输入有效的价格' };
            }
            
            const cleanPrice = validators.sanitizePrice(newPrice);
            
            // 获取当前价格
            const ingredient = await db.query(
                'SELECT id, name, unit_price FROM ingredients WHERE id = ?',
                [parseInt(id)]
            );
            
            if (ingredient.length === 0) {
                return { success: false, message: '食材不存在' };
            }
            
            const oldPrice = ingredient[0].unit_price || 0;
            const changeAmount = cleanPrice - oldPrice;
            const changePercent = oldPrice > 0 ? (changeAmount / oldPrice * 100) : 0;
            
            // 更新食材价格
            await db.query(
                'UPDATE ingredients SET unit_price = ? WHERE id = ?',
                [cleanPrice, parseInt(id)]
            );
            
            // 记录价格历史
            await db.query(
                `INSERT INTO ingredient_price_history (
                    ingredient_id, old_price, new_price, change_amount,
                    change_percent, change_reason, operator
                ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    parseInt(id),
                    oldPrice,
                    cleanPrice,
                    changeAmount,
                    Math.round(changePercent * 100) / 100,
                    validators.sanitize(reason).substring(0, 200),
                    validators.sanitize(operator).substring(0, 100)
                ]
            );
            
            logger.info(`更新食材价格: ${ingredient[0].name} ${oldPrice}→${cleanPrice}`);
            return { 
                success: true, 
                message: '价格已更新',
                oldPrice,
                newPrice: cleanPrice,
                changeAmount,
                changePercent
            };
        } catch (error) {
            logger.error('更新食材价格失败:', error);
            return { success: false, message: '更新价格失败，请稍后重试' };
        }
    }

    /**
     * 获取食材价格历史
     */
    async getIngredientPriceHistory(ingredientId, limit = 30) {
        try {
            if (!validators.isInteger(ingredientId)) {
                return { success: false, message: '无效的食材ID' };
            }
            
            const safeLimit = Math.min(100, Math.max(1, parseInt(limit) || 30));
            
            const history = await db.query(
                `SELECT * FROM ingredient_price_history 
                 WHERE ingredient_id = ? 
                 ORDER BY created_at DESC 
                 LIMIT ?`,
                [parseInt(ingredientId), safeLimit]
            );
            
            return { success: true, history };
        } catch (error) {
            logger.error('获取价格历史失败:', error);
            return { success: false, message: '获取价格历史失败' };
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
            return { success: false, message: '获取菜品分类失败' };
        }
    }

    /**
     * 获取所有菜品
     */
    async getDishes(categoryId = null) {
        try {
            let sql = `
                SELECT d.*, dc.name as category_name, dc.icon as category_icon,
                       r.id as recipe_id
                FROM dishes d
                LEFT JOIN dish_categories dc ON d.category_id = dc.id
                LEFT JOIN recipes r ON d.id = r.dish_id
            `;
            const params = [];
            
            if (categoryId !== null && categoryId !== '' && !isNaN(categoryId)) {
                sql += ' WHERE d.category_id = ?';
                params.push(parseInt(categoryId));
            }
            
            sql += ' ORDER BY d.category_id, d.name';
            
            const dishes = await db.query(sql, params);
            return { success: true, dishes };
        } catch (error) {
            logger.error('获取菜品列表失败:', error);
            return { success: false, message: '获取菜品列表失败' };
        }
    }

    /**
     * 获取菜品详情（含配方）
     */
    async getDish(id) {
        try {
            if (!validators.isInteger(id)) {
                return { success: false, message: '无效的菜品ID' };
            }
            
            const dish = await db.query(
                `SELECT d.*, dc.name as category_name
                 FROM dishes d
                 LEFT JOIN dish_categories dc ON d.category_id = dc.id
                 WHERE d.id = ?`,
                [parseInt(id)]
            );
            
            if (dish.length === 0) {
                return { success: false, message: '菜品不存在' };
            }
            
            // 获取配方
            const recipe = await db.query(
                'SELECT * FROM recipes WHERE dish_id = ?',
                [parseInt(id)]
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
            return { success: false, message: '获取菜品详情失败' };
        }
    }

    /**
     * 添加菜品
     */
    async addDish(data) {
        try {
            if (!validators.isNonEmptyString(data.name)) {
                return { success: false, message: '菜品名称不能为空' };
            }
            
            const cleanData = {
                name: validators.sanitize(data.name).substring(0, 100),
                name_en: validators.sanitize(data.name_en || '').substring(0, 100),
                category_id: validators.isInteger(data.category_id) ? parseInt(data.category_id) : null,
                unit: data.unit || '份',
                selling_price: validators.sanitizePrice(data.selling_price),
                cost_price: validators.sanitizePrice(data.cost_price),
                difficulty: validators.isInList(data.difficulty, ['easy', 'medium', 'hard']) ? data.difficulty : 'easy',
                status: validators.isInList(data.status, ['active', 'inactive', 'sold_out']) ? data.status : 'active',
                description: validators.sanitize(data.description || '').substring(0, 1000)
            };
            
            const result = await db.query(
                `INSERT INTO dishes (
                    name, name_en, category_id, unit, selling_price, 
                    cost_price, difficulty, status, description
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    cleanData.name,
                    cleanData.name_en,
                    cleanData.category_id,
                    cleanData.unit,
                    cleanData.selling_price,
                    cleanData.cost_price,
                    cleanData.difficulty,
                    cleanData.status,
                    cleanData.description
                ]
            );
            
            logger.info(`添加菜品成功: ${cleanData.name}`);
            return { success: true, id: result.insertId, message: '菜品添加成功' };
        } catch (error) {
            logger.error('添加菜品失败:', error);
            return { success: false, message: '添加菜品失败，请稍后重试' };
        }
    }

    /**
     * 更新菜品
     */
    async updateDish(id, data) {
        try {
            if (!validators.isInteger(id)) {
                return { success: false, message: '无效的菜品ID' };
            }
            
            const fields = [];
            const params = [];
            
            if (data.name !== undefined) {
                if (!validators.isNonEmptyString(data.name)) {
                    return { success: false, message: '菜品名称不能为空' };
                }
                fields.push('name = ?');
                params.push(validators.sanitize(data.name).substring(0, 100));
            }
            
            if (data.category_id !== undefined) {
                if (data.category_id === null || data.category_id === '') {
                    fields.push('category_id = NULL');
                } else if (validators.isInteger(data.category_id)) {
                    fields.push('category_id = ?');
                    params.push(parseInt(data.category_id));
                }
            }
            
            if (data.selling_price !== undefined) {
                fields.push('selling_price = ?');
                params.push(validators.sanitizePrice(data.selling_price));
            }
            
            if (data.status !== undefined) {
                if (validators.isInList(data.status, ['active', 'inactive', 'sold_out'])) {
                    fields.push('status = ?');
                    params.push(data.status);
                }
            }
            
            if (data.description !== undefined) {
                fields.push('description = ?');
                params.push(validators.sanitize(data.description || '').substring(0, 1000));
            }
            
            if (fields.length === 0) {
                return { success: false, message: '没有可更新的字段' };
            }
            
            params.push(parseInt(id));
            await db.query(
                `UPDATE dishes SET ${fields.join(', ')} WHERE id = ?`,
                params
            );
            
            logger.info(`更新菜品成功: ID=${id}`);
            return { success: true, message: '菜品更新成功' };
        } catch (error) {
            logger.error('更新菜品失败:', error);
            return { success: false, message: '更新菜品失败，请稍后重试' };
        }
    }

    /**
     * 保存配方（安全校验版）
     */
    async saveRecipe(dishId, recipeData, ingredients) {
        try {
            if (!validators.isInteger(dishId)) {
                return { success: false, message: '无效的菜品ID' };
            }
            
            // 检查菜品是否存在
            const dish = await db.query('SELECT id, name FROM dishes WHERE id = ?', [parseInt(dishId)]);
            if (dish.length === 0) {
                return { success: false, message: '菜品不存在' };
            }
            
            let recipeId;
            let totalCost = 0;
            
            // 清理配方食材数据
            const cleanIngredients = [];
            if (ingredients && Array.isArray(ingredients)) {
                for (let i = 0; i < Math.min(ingredients.length, 100); i++) {
                    const ing = ingredients[i];
                    if (!validators.isInteger(ing.ingredient_id) || !validators.isPositiveNumber(ing.quantity)) {
                        continue; // 跳过无效数据
                    }
                    
                    const ingredientId = parseInt(ing.ingredient_id);
                    const quantity = Math.max(0, Math.min(1000, parseFloat(ing.quantity)));
                    
                    // 获取食材当前价格
                    const ingredientInfo = await db.query(
                        'SELECT unit_price, unit FROM ingredients WHERE id = ?',
                        [ingredientId]
                    );
                    
                    if (ingredientInfo.length > 0) {
                        const unitPrice = ingredientInfo[0].unit_price || 0;
                        const cost = quantity * unitPrice;
                        totalCost += cost;
                        
                        cleanIngredients.push({
                            ingredientId,
                            quantity,
                            unit: ing.unit || ingredientInfo[0].unit || 'kg',
                            unitPrice,
                            cost,
                            notes: validators.sanitize(ing.notes || '').substring(0, 200)
                        });
                    }
                }
            }
            
            // 检查配方是否存在
            const existing = await db.query(
                'SELECT id FROM recipes WHERE dish_id = ?',
                [parseInt(dishId)]
            );
            
            if (existing.length > 0) {
                recipeId = existing[0].id;
                
                // 更新配方
                await db.query(
                    `UPDATE recipes SET 
                        cook_method = ?, tips = ?, estimated_cost = ?
                     WHERE id = ?`,
                    [
                        validators.sanitize(recipeData?.cook_method || '').substring(0, 2000),
                        validators.sanitize(recipeData?.tips || '').substring(0, 1000),
                        Math.round(totalCost * 100) / 100,
                        recipeId
                    ]
                );
                
                // 删除旧的配方食材
                await db.query('DELETE FROM recipe_ingredients WHERE recipe_id = ?', [recipeId]);
            } else {
                // 创建新配方
                const result = await db.query(
                    `INSERT INTO recipes (
                        dish_id, cook_method, tips, estimated_cost
                    ) VALUES (?, ?, ?, ?)`,
                    [
                        parseInt(dishId),
                        validators.sanitize(recipeData?.cook_method || '').substring(0, 2000),
                        validators.sanitize(recipeData?.tips || '').substring(0, 1000),
                        Math.round(totalCost * 100) / 100
                    ]
                );
                recipeId = result.insertId;
            }
            
            // 添加配方食材
            for (const ing of cleanIngredients) {
                await db.query(
                    `INSERT INTO recipe_ingredients (
                        recipe_id, ingredient_id, quantity, unit,
                        unit_price, cost, notes
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [
                        recipeId,
                        ing.ingredientId,
                        ing.quantity,
                        ing.unit,
                        ing.unitPrice,
                        Math.round(ing.cost * 100) / 100,
                        ing.notes
                    ]
                );
            }
            
            // 自动计算菜品成本和毛利率
            await this.calculateDishCost(parseInt(dishId), totalCost);
            
            logger.info(`保存配方成功: ${dish[0].name}, 成本=${totalCost}`);
            return { 
                success: true, 
                recipeId, 
                totalCost: Math.round(totalCost * 100) / 100,
                message: '配方保存成功'
            };
        } catch (error) {
            logger.error('保存配方失败:', error);
            return { success: false, message: '保存配方失败，请稍后重试' };
        }
    }

    /**
     * 计算菜品成本
     */
    async calculateDishCost(dishId, recipeCost = null) {
        try {
            if (!validators.isInteger(dishId)) {
                return { success: false, message: '无效的菜品ID' };
            }
            
            // 获取菜品信息
            const dish = await db.query(
                'SELECT id, name, selling_price FROM dishes WHERE id = ?',
                [parseInt(dishId)]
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
                    [parseInt(dishId)]
                );
                cost = recipe[0]?.total_cost || 0;
            }
            
            cost = Math.round(cost * 100) / 100;
            
            const sellingPrice = dish[0].selling_price || 0;
            const grossMargin = sellingPrice > 0 
                ? Math.round(((sellingPrice - cost) / sellingPrice * 100) * 100) / 100 
                : 0;
            
            // 更新菜品成本
            await db.query(
                `UPDATE dishes SET 
                    cost_price = ?, 
                    gross_margin = ?,
                    gross_margin_percent = ?
                 WHERE id = ?`,
                [cost, Math.round((sellingPrice - cost) * 100) / 100, grossMargin, parseInt(dishId)]
            );
            
            // 记录成本计算
            await db.query(
                `INSERT INTO cost_calculations (
                    dish_id, calculation_type, total_cost, suggested_price,
                    selling_price, gross_margin, is_auto_calculated
                ) VALUES (?, 'calculated', ?, ?, ?, ?, ?)`,
                [
                    parseInt(dishId),
                    cost,
                    cost / 0.4, // 建议售价：成本加成
                    sellingPrice,
                    grossMargin,
                    true
                ]
            );
            
            return { 
                success: true, 
                costPrice: cost, 
                sellingPrice, 
                grossMargin,
                dishName: dish[0].name
            };
        } catch (error) {
            logger.error('计算菜品成本失败:', error);
            return { success: false, message: '计算成本失败' };
        }
    }

    /**
     * 批量计算成本
     */
    async calculateAllDishCosts() {
        try {
            const dishes = await db.query('SELECT id FROM dishes');
            
            const results = [];
            let successCount = 0;
            let failCount = 0;
            
            for (const dish of dishes) {
                const result = await this.calculateDishCost(dish.id);
                results.push({
                    dishId: dish.id,
                    ...result
                });
                if (result.success) successCount++;
                else failCount++;
            }
            
            return { 
                success: true, 
                results,
                summary: { total: dishes.length, success: successCount, failed: failCount },
                message: `批量计算完成：成功${successCount}个，失败${failCount}个`
            };
        } catch (error) {
            logger.error('批量计算成本失败:', error);
            return { success: false, message: '批量计算失败' };
        }
    }

    /**
     * 获取成本分析报表
     */
    async getCostAnalysis() {
        try {
            const dishes = await db.query(
                `SELECT d.*, dc.name as category_name
                 FROM dishes d
                 LEFT JOIN dish_categories dc ON d.category_id = dc.id
                 WHERE d.status = 'active'
                 ORDER BY d.cost_price DESC`
            );
            
            // 简单统计
            const totalDishes = dishes.length;
            const totalCost = dishes.reduce((sum, d) => sum + (d.cost_price || 0), 0);
            const avgCost = totalDishes > 0 ? Math.round((totalCost / totalDishes) * 100) / 100 : 0;
            const avgMargin = totalDishes > 0 
                ? Math.round((dishes.reduce((sum, d) => sum + (d.gross_margin_percent || 0), 0) / totalDishes) * 100) / 100 
                : 0;
            
            // 统计需要调价的菜品
            const needAdjust = dishes.filter(d => 
                (d.gross_margin_percent !== null && d.gross_margin_percent < 30) || 
                (d.gross_margin_percent !== null && d.gross_margin_percent > 80)
            );
            
            return {
                success: true,
                dishes: dishes.slice(0, 100), // 限制返回数量
                summary: {
                    totalDishes,
                    avgCost,
                    avgMargin,
                    needAdjustCount: needAdjust.length
                },
                needAdjust: needAdjust.slice(0, 20)
            };
        } catch (error) {
            logger.error('获取成本分析失败:', error);
            return { success: false, message: '获取成本分析失败' };
        }
    }
}

module.exports = new RecipeService();
