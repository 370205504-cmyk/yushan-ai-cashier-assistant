/**
 * 第二阶段：配方管理与成本计算 Demo数据导入
 */

const db = require('../database/db');

async function importRecipeDemoData() {
  console.log('🍳 开始导入配方管理Demo数据...');
  
  try {
    // 1. 导入食材数据
    console.log('\n📦 导入食材数据...');
    const ingredients = [
      // 肉类
      { name: '五花肉', category_id: 1, unit: 'kg', unit_price: 28.00, supplier: '华润万家' },
      { name: '里脊肉', category_id: 1, unit: 'kg', unit_price: 35.00, supplier: '华润万家' },
      { name: '排骨', category_id: 1, unit: 'kg', unit_price: 42.00, supplier: '永辉超市' },
      { name: '牛肉', category_id: 1, unit: 'kg', unit_price: 68.00, supplier: '麦德龙' },
      { name: '羊肉', category_id: 1, unit: 'kg', unit_price: 72.00, supplier: '麦德龙' },
      { name: '鸡胸肉', category_id: 1, unit: 'kg', unit_price: 18.00, supplier: '华润万家' },
      { name: '鸡腿肉', category_id: 1, unit: 'kg', unit_price: 22.00, supplier: '华润万家' },
      
      // 蔬菜
      { name: '大白菜', category_id: 2, unit: 'kg', unit_price: 3.00, supplier: '菜市场' },
      { name: '土豆', category_id: 2, unit: 'kg', unit_price: 4.00, supplier: '菜市场' },
      { name: '西红柿', category_id: 2, unit: 'kg', unit_price: 6.00, supplier: '菜市场' },
      { name: '黄瓜', category_id: 2, unit: 'kg', unit_price: 5.00, supplier: '菜市场' },
      { name: '青椒', category_id: 2, unit: 'kg', unit_price: 7.00, supplier: '菜市场' },
      { name: '洋葱', category_id: 2, unit: 'kg', unit_price: 5.00, supplier: '菜市场' },
      { name: '大蒜', category_id: 2, unit: 'kg', unit_price: 15.00, supplier: '菜市场' },
      { name: '生姜', category_id: 2, unit: 'kg', unit_price: 12.00, supplier: '菜市场' },
      { name: '菠菜', category_id: 2, unit: 'kg', unit_price: 8.00, supplier: '菜市场' },
      { name: '豆腐', category_id: 2, unit: 'kg', unit_price: 6.00, supplier: '菜市场' },
      
      // 调料
      { name: '食用油', category_id: 5, unit: 'L', unit_price: 12.00, supplier: '华润万家' },
      { name: '酱油', category_id: 5, unit: 'L', unit_price: 8.00, supplier: '华润万家' },
      { name: '盐', category_id: 5, unit: 'kg', unit_price: 3.00, supplier: '华润万家' },
      { name: '糖', category_id: 5, unit: 'kg', unit_price: 7.00, supplier: '华润万家' },
      { name: '醋', category_id: 5, unit: 'L', unit_price: 6.00, supplier: '华润万家' },
      { name: '料酒', category_id: 5, unit: 'L', unit_price: 10.00, supplier: '华润万家' },
      { name: '豆瓣酱', category_id: 5, unit: 'kg', unit_price: 15.00, supplier: '华润万家' },
      { name: '鸡精', category_id: 5, unit: 'kg', unit_price: 20.00, supplier: '华润万家' },
      { name: '花椒', category_id: 5, unit: 'kg', unit_price: 45.00, supplier: '华润万家' },
      { name: '干辣椒', category_id: 5, unit: 'kg', unit_price: 35.00, supplier: '华润万家' },
      { name: '淀粉', category_id: 5, unit: 'kg', unit_price: 8.00, supplier: '华润万家' },
      { name: '蚝油', category_id: 5, unit: 'L', unit_price: 12.00, supplier: '华润万家' },
      
      // 禽蛋
      { name: '鸡蛋', category_id: 4, unit: '个', unit_price: 0.80, supplier: '华润万家' },
      { name: '鸭蛋', category_id: 4, unit: '个', unit_price: 1.50, supplier: '华润万家' },
      
      // 水产
      { name: '草鱼', category_id: 3, unit: 'kg', unit_price: 16.00, supplier: '海鲜市场' },
      { name: '鲫鱼', category_id: 3, unit: 'kg', unit_price: 18.00, supplier: '海鲜市场' },
      { name: '虾', category_id: 3, unit: 'kg', unit_price: 45.00, supplier: '海鲜市场' },
      
      // 米面
      { name: '大米', category_id: 8, unit: 'kg', unit_price: 6.00, supplier: '华润万家' },
      { name: '面粉', category_id: 8, unit: 'kg', unit_price: 5.00, supplier: '华润万家' },
    ];

    let ingredientIds = {};
    for (const ing of ingredients) {
      try {
        const existing = await db.query('SELECT id FROM ingredients WHERE name = ?', [ing.name]);
        if (existing.length === 0) {
          const result = await db.query(
            `INSERT INTO ingredients (name, category_id, unit, unit_price, supplier)
             VALUES (?, ?, ?, ?, ?)`,
            [ing.name, ing.category_id, ing.unit, ing.unit_price, ing.supplier]
          );
          ingredientIds[ing.name] = result.insertId;
          console.log(`  ✅ ${ing.name}`);
        } else {
          ingredientIds[ing.name] = existing[0].id;
          console.log(`  ℹ️  ${ing.name} 已存在`);
        }
      } catch (e) {
        console.error(`  ❌ ${ing.name}:`, e.message);
      }
    }

    // 2. 导入菜品数据
    console.log('\n🍳 导入菜品数据...');
    const dishes = [
      { name: '宫保鸡丁', category_id: 3, selling_price: 38.00, difficulty: 'easy' },
      { name: '鱼香肉丝', category_id: 3, selling_price: 32.00, difficulty: 'easy' },
      { name: '麻婆豆腐', category_id: 3, selling_price: 26.00, difficulty: 'easy' },
      { name: '红烧肉', category_id: 1, selling_price: 48.00, difficulty: 'medium' },
      { name: '糖醋里脊', category_id: 1, selling_price: 42.00, difficulty: 'medium' },
      { name: '回锅肉', category_id: 1, selling_price: 35.00, difficulty: 'easy' },
      { name: '水煮鱼', category_id: 3, selling_price: 68.00, difficulty: 'hard' },
      { name: '酸菜鱼', category_id: 3, selling_price: 58.00, difficulty: 'medium' },
      { name: '西红柿炒蛋', category_id: 3, selling_price: 18.00, difficulty: 'easy' },
      { name: '蒜蓉西兰花', category_id: 3, selling_price: 22.00, difficulty: 'easy' },
      { name: '凉拌黄瓜', category_id: 2, selling_price: 16.00, difficulty: 'easy' },
      { name: '拍黄瓜', category_id: 2, selling_price: 18.00, difficulty: 'easy' },
      { name: '土豆烧牛肉', category_id: 3, selling_price: 58.00, difficulty: 'medium' },
      { name: '家常豆腐', category_id: 3, selling_price: 28.00, difficulty: 'easy' },
      { name: '辣子鸡', category_id: 1, selling_price: 48.00, difficulty: 'medium' },
      { name: '干煸四季豆', category_id: 3, selling_price: 24.00, difficulty: 'easy' },
      { name: '地三鲜', category_id: 3, selling_price: 28.00, difficulty: 'easy' },
      { name: '农家小炒肉', category_id: 1, selling_price: 38.00, difficulty: 'easy' },
      { name: '酸辣土豆丝', category_id: 3, selling_price: 18.00, difficulty: 'easy' },
      { name: '红烧排骨', category_id: 1, selling_price: 68.00, difficulty: 'medium' },
    ];

    let dishIds = {};
    for (const dish of dishes) {
      try {
        const existing = await db.query('SELECT id FROM dishes WHERE name = ?', [dish.name]);
        if (existing.length === 0) {
          const result = await db.query(
            `INSERT INTO dishes (name, category_id, selling_price, difficulty, status)
             VALUES (?, ?, ?, ?, 'active')`,
            [dish.name, dish.category_id, dish.selling_price, dish.difficulty]
          );
          dishIds[dish.name] = result.insertId;
          console.log(`  ✅ ${dish.name}`);
        } else {
          dishIds[dish.name] = existing[0].id;
          console.log(`  ℹ️  ${dish.name} 已存在`);
        }
      } catch (e) {
        console.error(`  ❌ ${dish.name}:`, e.message);
      }
    }

    // 3. 创建配方
    console.log('\n📝 创建菜品配方...');
    const recipes = {
      '宫保鸡丁': [
        { name: '鸡胸肉', quantity: 0.3 },
        { name: '花生米', quantity: 0.05 },
        { name: '干辣椒', quantity: 0.02 },
        { name: '花椒', quantity: 0.005 },
        { name: '酱油', quantity: 0.02 },
        { name: '醋', quantity: 0.015 },
        { name: '糖', quantity: 0.01 },
        { name: '淀粉', quantity: 0.01 },
        { name: '食用油', quantity: 0.05 },
      ],
      '鱼香肉丝': [
        { name: '里脊肉', quantity: 0.25 },
        { name: '木耳', quantity: 0.05 },
        { name: '胡萝卜', quantity: 0.1 },
        { name: '青椒', quantity: 0.1 },
        { name: '豆瓣酱', quantity: 0.03 },
        { name: '酱油', quantity: 0.02 },
        { name: '醋', quantity: 0.02 },
        { name: '糖', quantity: 0.02 },
        { name: '淀粉', quantity: 0.01 },
        { name: '食用油', quantity: 0.05 },
      ],
      '麻婆豆腐': [
        { name: '豆腐', quantity: 0.4 },
        { name: '牛肉', quantity: 0.1 },
        { name: '豆瓣酱', quantity: 0.03 },
        { name: '花椒', quantity: 0.005 },
        { name: '蒜', quantity: 0.01 },
        { name: '生姜', quantity: 0.005 },
        { name: '酱油', quantity: 0.01 },
        { name: '食用油', quantity: 0.05 },
      ],
      '红烧肉': [
        { name: '五花肉', quantity: 0.4 },
        { name: '土豆', quantity: 0.15 },
        { name: '酱油', quantity: 0.05 },
        { name: '糖', quantity: 0.08 },
        { name: '料酒', quantity: 0.03 },
        { name: '生姜', quantity: 0.01 },
      ],
      '西红柿炒蛋': [
        { name: '鸡蛋', quantity: 3 },
        { name: '西红柿', quantity: 0.3 },
        { name: '糖', quantity: 0.02 },
        { name: '盐', quantity: 0.005 },
        { name: '食用油', quantity: 0.03 },
      ],
    };

    for (const [dishName, items] of Object.entries(recipes)) {
      const dishId = dishIds[dishName];
      if (!dishId) continue;

      try {
        // 创建配方
        const recipeResult = await db.query(
          `INSERT INTO recipes (dish_id, cook_method, difficulty, estimated_cost)
           VALUES (?, ?, 'easy', 0)`,
          [dishId, '热锅下油，加入主料翻炒...']
        );
        const recipeId = recipeResult.insertId;

        // 添加配方食材
        let totalCost = 0;
        for (const item of items) {
          const ingredientId = ingredientIds[item.name];
          if (!ingredientId) continue;

          const ingredient = ingredients.find(i => i.name === item.name);
          const cost = item.quantity * (ingredient?.unit_price || 0);
          totalCost += cost;

          await db.query(
            `INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit, unit_price, cost)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [recipeId, ingredientId, item.quantity, ingredient?.unit || 'kg', ingredient?.unit_price || 0, cost]
          );
        }

        // 更新配方成本
        await db.query('UPDATE recipes SET estimated_cost = ? WHERE id = ?', [totalCost, recipeId]);

        // 更新菜品成本和毛利率
        const dish = dishes.find(d => d.name === dishName);
        const grossMargin = dish ? ((dish.selling_price - totalCost) / dish.selling_price * 100) : 0;
        await db.query(
          'UPDATE dishes SET cost_price = ?, gross_margin_percent = ? WHERE id = ?',
          [totalCost, grossMargin, dishId]
        );

        console.log(`  ✅ ${dishName} 配方 (成本: ¥${totalCost.toFixed(2)})`);
      } catch (e) {
        console.error(`  ❌ ${dishName}:`, e.message);
      }
    }

    console.log('\n🎉 配方管理Demo数据导入完成！');
    console.log('\n📝 功能说明：');
    console.log('  🍳 菜品管理: /recipe-management');
    console.log('  🥬 食材库: 支持价格更新和历史记录');
    console.log('  📝 配方管理: 录入菜品配方，自动计算成本');
    console.log('  💰 AI定价: 根据成本和市场给出定价建议');
    console.log('  📊 成本分析: 多维度成本统计报表');

  } catch (error) {
    console.error('❌ 导入配方Demo数据失败:', error);
    process.exit(1);
  }
}

// 如果直接运行此文件，执行导入
if (require.main === module) {
  importRecipeDemoData().then(() => {
    process.exit(0);
  });
}

module.exports = { importRecipeDemoData };
