/**
 * 第二阶段：配方管理与成本计算 Demo数据导入
 * 安全版本
 */
const db = require('../database/db');

async function importRecipeDemoData() {
    console.log('🍳 开始导入配方管理Demo数据...\n');
    
    try {
        // 确保数据库已初始化
        await db.initialize();
        
        // 1. 先导入分类
        console.log('📋 导入食材和菜品分类...');
        const ingredientCategories = [
            { id: 1, name: '肉类', icon: '🥩', sort_order: 1 },
            { id: 2, name: '蔬菜', icon: '🥬', sort_order: 2 },
            { id: 3, name: '水产', icon: '🐟', sort_order: 3 },
            { id: 4, name: '禽蛋', icon: '🥚', sort_order: 4 },
            { id: 5, name: '粮油调料', icon: '🧂', sort_order: 5 },
            { id: 6, name: '豆制品', icon: '🫘', sort_order: 6 },
            { id: 7, name: '菌菇类', icon: '🍄', sort_order: 7 },
            { id: 8, name: '米面主食', icon: '🍚', sort_order: 8 }
        ];
        
        const dishCategories = [
            { id: 1, name: '招牌菜', icon: '⭐', sort_order: 1 },
            { id: 2, name: '凉菜', icon: '🥗', sort_order: 2 },
            { id: 3, name: '热菜', icon: '🍳', sort_order: 3 },
            { id: 4, name: '汤羹', icon: '🍲', sort_order: 4 },
            { id: 5, name: '主食', icon: '🍚', sort_order: 5 },
            { id: 6, name: '饮品', icon: '🥤', sort_order: 6 }
        ];
        
        for (const cat of ingredientCategories) {
            await db.query(`INSERT OR IGNORE INTO ingredient_categories (id, name, icon, sort_order) VALUES (?, ?, ?, ?)`,
                [cat.id, cat.name, cat.icon, cat.sort_order]);
        }
        
        for (const cat of dishCategories) {
            await db.query(`INSERT OR IGNORE INTO dish_categories (id, name, icon, sort_order) VALUES (?, ?, ?, ?)`,
                [cat.id, cat.name, cat.icon, cat.sort_order]);
        }
        console.log('✅ 分类导入完成\n');
        
        // 2. 导入常用食材
        console.log('🥬 导入常用食材...');
        const ingredients = [
            // 肉类
            { name: '五花肉', category_id: 1, unit: 'kg', unit_price: 28.00, supplier: '本地市场' },
            { name: '里脊肉', category_id: 1, unit: 'kg', unit_price: 35.00, supplier: '本地市场' },
            { name: '排骨', category_id: 1, unit: 'kg', unit_price: 42.00, supplier: '本地市场' },
            { name: '鸡胸肉', category_id: 1, unit: 'kg', unit_price: 18.00, supplier: '本地市场' },
            { name: '鸡腿肉', category_id: 1, unit: 'kg', unit_price: 22.00, supplier: '本地市场' },
            // 蔬菜
            { name: '土豆', category_id: 2, unit: 'kg', unit_price: 4.00, supplier: '本地市场' },
            { name: '西红柿', category_id: 2, unit: 'kg', unit_price: 6.00, supplier: '本地市场' },
            { name: '黄瓜', category_id: 2, unit: 'kg', unit_price: 5.00, supplier: '本地市场' },
            { name: '青椒', category_id: 2, unit: 'kg', unit_price: 7.00, supplier: '本地市场' },
            { name: '葱', category_id: 2, unit: 'kg', unit_price: 8.00, supplier: '本地市场' },
            { name: '姜', category_id: 2, unit: 'kg', unit_price: 12.00, supplier: '本地市场' },
            { name: '蒜', category_id: 2, unit: 'kg', unit_price: 15.00, supplier: '本地市场' },
            { name: '洋葱', category_id: 2, unit: 'kg', unit_price: 5.00, supplier: '本地市场' },
            // 禽蛋
            { name: '鸡蛋', category_id: 4, unit: '个', unit_price: 0.80, supplier: '本地市场' },
            // 调料
            { name: '食用油', category_id: 5, unit: 'L', unit_price: 12.00, supplier: '超市' },
            { name: '酱油', category_id: 5, unit: 'L', unit_price: 8.00, supplier: '超市' },
            { name: '盐', category_id: 5, unit: 'kg', unit_price: 3.00, supplier: '超市' },
            { name: '糖', category_id: 5, unit: 'kg', unit_price: 7.00, supplier: '超市' },
            { name: '醋', category_id: 5, unit: 'L', unit_price: 6.00, supplier: '超市' },
            { name: '料酒', category_id: 5, unit: 'L', unit_price: 10.00, supplier: '超市' },
            { name: '豆瓣酱', category_id: 5, unit: 'kg', unit_price: 15.00, supplier: '超市' },
            { name: '生粉', category_id: 5, unit: 'kg', unit_price: 8.00, supplier: '超市' },
            // 豆制品
            { name: '豆腐', category_id: 6, unit: 'kg', unit_price: 6.00, supplier: '本地市场' },
            // 水产
            { name: '草鱼', category_id: 3, unit: 'kg', unit_price: 16.00, supplier: '水产市场' }
        ];
        
        const ingredientIds = {};
        for (const ing of ingredients) {
            const existing = await db.query('SELECT id FROM ingredients WHERE name = ? LIMIT 1', [ing.name]);
            if (existing.length === 0) {
                const result = await db.query(
                    `INSERT INTO ingredients (name, category_id, unit, unit_price, supplier, status) VALUES (?, ?, ?, ?, ?, ?)`,
                    [ing.name, ing.category_id, ing.unit, ing.unit_price, ing.supplier, 'active']
                );
                ingredientIds[ing.name] = result.insertId;
            } else {
                ingredientIds[ing.name] = existing[0].id;
            }
        }
        console.log(`✅ 食材导入完成 (${Object.keys(ingredientIds).length}种)\n`);
        
        // 3. 导入菜品
        console.log('🍳 导入菜品数据...');
        const dishes = [
            { name: '宫保鸡丁', category_id: 3, unit: '份', selling_price: 38.00, difficulty: 'easy', status: 'active', description: '经典川菜，香辣可口' },
            { name: '鱼香肉丝', category_id: 3, unit: '份', selling_price: 32.00, difficulty: 'easy', status: 'active', description: '酸甜适口，下饭好菜' },
            { name: '麻婆豆腐', category_id: 3, unit: '份', selling_price: 26.00, difficulty: 'easy', status: 'active', description: '麻辣鲜香，豆腐入味' },
            { name: '红烧肉', category_id: 1, unit: '份', selling_price: 48.00, difficulty: 'medium', status: 'active', description: '肥而不腻，入口即化' },
            { name: '糖醋里脊', category_id: 1, unit: '份', selling_price: 42.00, difficulty: 'medium', status: 'active', description: '酸甜可口，外酥里嫩' },
            { name: '西红柿炒鸡蛋', category_id: 3, unit: '份', selling_price: 18.00, difficulty: 'easy', status: 'active', description: '家常美味，老少皆宜' },
            { name: '酸辣土豆丝', category_id: 3, unit: '份', selling_price: 16.00, difficulty: 'easy', status: 'active', description: '开胃下饭，爽脆可口' }
        ];
        
        const dishIds = {};
        for (const dish of dishes) {
            const existing = await db.query('SELECT id FROM dishes WHERE name = ? LIMIT 1', [dish.name]);
            if (existing.length === 0) {
                const result = await db.query(
                    `INSERT INTO dishes (name, category_id, unit, selling_price, difficulty, status, description) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [dish.name, dish.category_id, dish.unit, dish.selling_price, dish.difficulty, dish.status, dish.description]
                );
                dishIds[dish.name] = result.insertId;
            } else {
                dishIds[dish.name] = existing[0].id;
            }
        }
        console.log(`✅ 菜品导入完成 (${Object.keys(dishIds).length}个)\n`);
        
        // 4. 创建示例配方
        console.log('📝 创建示例配方...');
        const recipes = [
            {
                dishName: '宫保鸡丁',
                ingredients: [
                    { name: '鸡胸肉', quantity: 0.3 },
                    { name: '青椒', quantity: 0.1 },
                    { name: '葱', quantity: 0.03 },
                    { name: '姜', quantity: 0.02 },
                    { name: '蒜', quantity: 0.02 },
                    { name: '食用油', quantity: 0.05 },
                    { name: '酱油', quantity: 0.02 },
                    { name: '糖', quantity: 0.01 },
                    { name: '醋', quantity: 0.015 },
                    { name: '生粉', quantity: 0.01 }
                ],
                cookMethod: '1. 鸡胸肉切丁，加生抽料酒腌制15分钟\n2. 青椒切块，葱姜蒜切末\n3. 热锅凉油，滑炒鸡丁至变色盛出\n4. 锅中留底油，爆香花椒辣椒\n5. 加入葱姜蒜炒香\n6. 加入鸡丁翻炒\n7. 调入料汁翻炒均匀即可'
            },
            {
                dishName: '西红柿炒鸡蛋',
                ingredients: [
                    { name: '鸡蛋', quantity: 3 },
                    { name: '西红柿', quantity: 0.3 },
                    { name: '食用油', quantity: 0.03 },
                    { name: '盐', quantity: 0.005 },
                    { name: '糖', quantity: 0.01 }
                ],
                cookMethod: '1. 鸡蛋打散，西红柿切块\n2. 热锅下油，炒散鸡蛋盛出\n3. 留底油，炒西红柿\n4. 加入鸡蛋，加盐糖调味\n5. 翻炒均匀即可'
            },
            {
                dishName: '红烧肉',
                ingredients: [
                    { name: '五花肉', quantity: 0.5 },
                    { name: '葱', quantity: 0.05 },
                    { name: '姜', quantity: 0.03 },
                    { name: '蒜', quantity: 0.02 },
                    { name: '酱油', quantity: 0.05 },
                    { name: '糖', quantity: 0.08 },
                    { name: '料酒', quantity: 0.03 }
                ],
                cookMethod: '1. 五花肉切块焯水\n2. 锅中放少许油，放白糖炒出糖色\n3. 加入五花肉翻炒上色\n4. 加葱姜蒜、酱油、料酒\n5. 加水炖煮40分钟\n6. 大火收汁即可'
            }
        ];
        
        let recipeCount = 0;
        for (const recipe of recipes) {
            const dishId = dishIds[recipe.dishName];
            if (!dishId) continue;
            
            // 计算配方成本
            let totalCost = 0;
            const recipeIngredients = [];
            for (const ing of recipe.ingredients) {
                const ingredientId = ingredientIds[ing.name];
                const ingredient = await db.query('SELECT unit_price, unit FROM ingredients WHERE id = ?', [ingredientId]);
                if (ingredient.length > 0) {
                    const cost = ing.quantity * ingredient[0].unit_price;
                    totalCost += cost;
                    recipeIngredients.push({
                        ingredientId,
                        quantity: ing.quantity,
                        unit: ingredient[0].unit,
                        unitPrice: ingredient[0].unit_price,
                        cost
                    });
                }
            }
            
            // 插入配方
            let recipeId;
            const existingRecipe = await db.query('SELECT id FROM recipes WHERE dish_id = ? LIMIT 1', [dishId]);
            if (existingRecipe.length > 0) {
                recipeId = existingRecipe[0].id;
                await db.query('UPDATE recipes SET cook_method = ?, estimated_cost = ? WHERE id = ?',
                    [recipe.cookMethod, totalCost, recipeId]);
                await db.query('DELETE FROM recipe_ingredients WHERE recipe_id = ?', [recipeId]);
            } else {
                const result = await db.query(
                    `INSERT INTO recipes (dish_id, cook_method, estimated_cost) VALUES (?, ?, ?)`,
                    [dishId, recipe.cookMethod, totalCost]
                );
                recipeId = result.insertId;
            }
            
            // 插入配方食材
            for (const ing of recipeIngredients) {
                await db.query(
                    `INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit, unit_price, cost) VALUES (?, ?, ?, ?, ?, ?)`,
                    [recipeId, ing.ingredientId, ing.quantity, ing.unit, ing.unitPrice, ing.cost]
                );
            }
            
            // 更新菜品成本
            const dish = await db.query('SELECT selling_price FROM dishes WHERE id = ?', [dishId]);
            if (dish.length > 0) {
                const sellingPrice = dish[0].selling_price;
                const grossMargin = sellingPrice > 0 ? ((sellingPrice - totalCost) / sellingPrice * 100) : 0;
                await db.query(
                    'UPDATE dishes SET cost_price = ?, gross_margin_percent = ?, gross_margin = ? WHERE id = ?',
                    [totalCost, grossMargin, sellingPrice - totalCost, dishId]
                );
            }
            
            recipeCount++;
            console.log(`  ✅ ${recipe.dishName} 配方创建完成 (成本: ¥${totalCost.toFixed(2)})`);
        }
        console.log(`\n✅ 配方创建完成 (${recipeCount}个)\n`);
        
        console.log('🎉 Demo数据导入完成！');
        console.log('\n📊 快速开始:');
        console.log('  1. 访问 /recipe-management 打开配方管理');
        console.log('  2. 尝试添加新食材和菜品');
        console.log('  3. 为菜品创建配方，系统会自动计算成本');
        console.log('  4. 查看AI定价建议');
        
    } catch (error) {
        console.error('❌ 导入Demo数据失败:', error.message);
        console.error('堆栈:', error.stack);
    }
}

if (require.main === module) {
    importRecipeDemoData().then(() => {
        process.exit(0);
    }).catch(err => {
        console.error(err);
        process.exit(1);
    });
}

module.exports = { importRecipeDemoData };
