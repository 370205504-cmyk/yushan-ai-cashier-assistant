
/**
 * 完整菜品配方初始化脚本
 * 为所有菜品添加详细配方
 */

const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'cashier.db');
const db = new Database(DB_PATH);

console.log('========================================');
console.log('  完整菜品配方初始化');
console.log('========================================\n');

try {
  // 添加缺失的食材
  console.log('📦 添加缺失的食材...');
  const additionalIngredients = [
    { name: '料酒', category_id: 5, unit: 'L', unit_price: 15, supplier: '超市' },
    { name: '淀粉', category_id: 5, unit: 'kg', unit_price: 8, supplier: '超市' },
    { name: '豆瓣酱', category_id: 5, unit: 'kg', unit_price: 12, supplier: '超市' },
    { name: '醋', category_id: 5, unit: 'L', unit_price: 6, supplier: '超市' },
    { name: '花椒', category_id: 5, unit: 'kg', unit_price: 40, supplier: '超市' },
    { name: '干辣椒', category_id: 5, unit: 'kg', unit_price: 30, supplier: '超市' },
    { name: '豆腐', category_id: 6, unit: '块', unit_price: 3, supplier: '本地市场' },
    { name: '土豆淀粉', category_id: 6, unit: 'kg', unit_price: 10, supplier: '超市' },
    { name: '小葱', category_id: 2, unit: 'kg', unit_price: 6, supplier: '本地市场' }
  ];
  
  const insertIng = db.prepare('INSERT OR IGNORE INTO ingredients (name, category_id, unit, unit_price, supplier) VALUES (?, ?, ?, ?, ?)');
  additionalIngredients.forEach(function(ing) {
    insertIng.run(ing.name, ing.category_id, ing.unit, ing.unit_price, ing.supplier);
  });
  console.log('   ✅ 完成！\n');
  
  // 获取所有数据
  const dishes = db.prepare('SELECT id, name, selling_price FROM dishes WHERE status = ?').all('active');
  const ingredients = db.prepare('SELECT id, name, unit_price, unit FROM ingredients WHERE status = ?').all('active');
  
  // 创建查找表
  const ingredientMap = {};
  ingredients.forEach(function(ing) {
    ingredientMap[ing.name] = ing;
  });

  // 菜品配方数据
  const recipes = [
    {
      dishName: '宫保鸡丁',
      cookMethod: '1. 鸡胸肉切丁，加料酒、盐、淀粉腌制10分钟\n2. 花生米炸至金黄捞出\n3. 锅中放油，爆香干辣椒和花椒\n4. 放入鸡丁翻炒至变色\n5. 加入葱、姜、蒜炒香\n6. 倒入调好的酱汁（生抽、醋、糖、淀粉水）\n7. 快速翻炒均匀，加入花生米即可',
      tips: '鸡肉要切大小一致的丁，这样受热均匀',
      ingredients: [
        { name: '鸡胸肉', quantity: 0.3 },
        { name: '花生米', quantity: 0.05 },
        { name: '葱', quantity: 0.02 },
        { name: '姜', quantity: 0.01 },
        { name: '蒜', quantity: 0.01 },
        { name: '酱油', quantity: 0.02 },
        { name: '食用油', quantity: 0.05 }
      ]
    },
    {
      dishName: '鱼香肉丝',
      cookMethod: '1. 里脊肉切丝，加料酒、盐、淀粉腌制10分钟\n2. 木耳泡发切丝，胡萝卜、青椒切丝\n3. 锅中放油，将肉丝滑炒至变色捞出\n4. 留底油，爆香蒜末、姜末\n5. 放入豆瓣酱炒出红油\n6. 加入蔬菜丝翻炒\n7. 倒入肉丝和调好的鱼香汁\n8. 快速翻炒均匀即可',
      tips: '鱼香汁比例：醋4勺、糖3勺、生抽2勺、淀粉1勺、水少许',
      ingredients: [
        { name: '里脊肉', quantity: 0.25 },
        { name: '木耳', quantity: 0.05 },
        { name: '胡萝卜', quantity: 0.1 },
        { name: '青椒', quantity: 0.1 },
        { name: '葱', quantity: 0.02 },
        { name: '姜', quantity: 0.01 },
        { name: '蒜', quantity: 0.01 },
        { name: '酱油', quantity: 0.03 },
        { name: '食用油', quantity: 0.05 },
        { name: '糖', quantity: 0.01 }
      ]
    },
    {
      dishName: '红烧肉',
      cookMethod: '1. 五花肉切块，冷水下锅焯水去血沫\n2. 锅中放少许油，放入冰糖炒出糖色\n3. 放入五花肉翻炒上色\n4. 加入葱、姜、八角、桂皮炒香\n5. 倒入料酒、生抽、老抽\n6. 加入开水没过肉，大火烧开转小火炖1小时\n7. 大火收汁即可',
      tips: '糖色要用小火慢慢炒，注意不要炒糊',
      ingredients: [
        { name: '五花肉', quantity: 0.5 },
        { name: '葱', quantity: 0.03 },
        { name: '姜', quantity: 0.02 },
        { name: '酱油', quantity: 0.05 },
        { name: '食用油', quantity: 0.03 },
        { name: '糖', quantity: 0.02 },
        { name: '八角', quantity: 0.005 },
        { name: '桂皮', quantity: 0.005 }
      ]
    },
    {
      dishName: '麻婆豆腐',
      cookMethod: '1. 豆腐切小块，放入加盐的开水中焯一下\n2. 肉末加料酒腌制\n3. 锅中放油，下肉末炒至变色\n4. 加入豆瓣酱、花椒粉炒出红油\n5. 加入高汤或水，放入豆腐\n6. 小火煮几分钟入味\n7. 加水淀粉勾芡\n8. 撒上葱花即可',
      tips: '豆腐要切大小均匀的小块，用盐水焯水可以去除豆腥味',
      ingredients: [
        { name: '豆腐', quantity: 0.4 },
        { name: '里脊肉', quantity: 0.15 },
        { name: '豆瓣酱', quantity: 0.03 },
        { name: '花椒', quantity: 0.005 },
        { name: '葱', quantity: 0.02 },
        { name: '食用油', quantity: 0.05 }
      ]
    },
    {
      dishName: '西红柿炒鸡蛋',
      cookMethod: '1. 鸡蛋打散，加少许盐搅匀\n2. 西红柿切块\n3. 锅中放油，炒鸡蛋至凝固盛出\n4. 锅中再放油，炒西红柿出汁\n5. 加入糖、盐调味\n6. 倒入炒好的鸡蛋翻炒均匀\n7. 出锅前撒上葱花',
      tips: '西红柿要炒出汁水才好吃，可以加一点糖中和酸味',
      ingredients: [
        { name: '鸡蛋', quantity: 3, unit: '个' },
        { name: '西红柿', quantity: 0.3 },
        { name: '葱', quantity: 0.02 },
        { name: '食用油', quantity: 0.03 },
        { name: '糖', quantity: 0.01 }
      ]
    },
    {
      dishName: '酸辣土豆丝',
      cookMethod: '1. 土豆去皮切细丝，用清水浸泡去淀粉\n2. 青椒切丝，干辣椒切段\n3. 锅中放油，爆香干辣椒和花椒\n4. 捞出土豆丝沥干水分，倒入锅中翻炒\n5. 加入醋、盐调味\n6. 放入青椒丝翻炒几下\n7. 出锅前淋少许醋即可',
      tips: '土豆丝要切得细一点，用水浸泡去除淀粉会更爽脆',
      ingredients: [
        { name: '土豆', quantity: 0.4 },
        { name: '青椒', quantity: 0.1 },
        { name: '干辣椒', quantity: 0.01 },
        { name: '花椒', quantity: 0.005 },
        { name: '醋', quantity: 0.02 },
        { name: '葱', quantity: 0.02 },
        { name: '食用油', quantity: 0.04 }
      ]
    }
  ];

  console.log('🍳 开始添加菜品配方...\n');
  
  recipes.forEach(function(recipe, index) {
    const dish = dishes.find(function(d) { return d.name === recipe.dishName; });
    
    if (!dish) {
      console.log('⚠️  未找到菜品：' + recipe.dishName);
      return;
    }
    
    // 检查配方是否已存在
    const existingRecipe = db.prepare('SELECT id FROM recipes WHERE dish_id = ?').get(dish.id);
    
    let recipeId;
    if (existingRecipe) {
      recipeId = existingRecipe.id;
      // 删除旧的配方食材
      db.prepare('DELETE FROM recipe_ingredients WHERE recipe_id = ?').run(recipeId);
      console.log('   更新配方：' + recipe.dishName);
    } else {
      // 创建新配方
      const result = db.prepare('INSERT INTO recipes (dish_id, name, cook_method, tips, estimated_cost) VALUES (?, ?, ?, ?, ?)').run(
        dish.id,
        recipe.dishName,
        recipe.cookMethod,
        recipe.tips,
        0
      );
      recipeId = result.lastInsertRowid;
      console.log('   添加配方：' + recipe.dishName);
    }
    
    // 添加配方食材
    let totalCost = 0;
    recipe.ingredients.forEach(function(ing) {
      const ingInfo = ingredientMap[ing.name];
      if (ingInfo) {
        const cost = ing.quantity * ingInfo.unit_price;
        totalCost += cost;
        
        db.prepare('INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit, unit_price, cost) VALUES (?, ?, ?, ?, ?, ?)').run(
          recipeId,
          ingInfo.id,
          ing.quantity,
          ing.unit || ingInfo.unit,
          ingInfo.unit_price,
          cost
        );
      } else {
        console.log('      ⚠️  未找到食材：' + ing.name);
      }
    });
    
    // 更新配方成本和菜品成本
    db.prepare('UPDATE recipes SET estimated_cost = ? WHERE id = ?').run(totalCost, recipeId);
    
    const margin = Math.round(((dish.selling_price - totalCost) / dish.selling_price * 100) * 100) / 100;
    db.prepare('UPDATE dishes SET cost_price = ?, gross_margin_percent = ? WHERE id = ?').run(
      totalCost,
      margin,
      dish.id
    );
    
    console.log('      ✅ 成本：¥' + totalCost.toFixed(2) + ' | 毛利率：' + margin + '%\n');
  });

  console.log('========================================');
  console.log('  配方初始化完成！');
  console.log('========================================\n');
  
  // 统计信息
  console.log('📊 数据统计：');
  const dishCount = db.prepare('SELECT COUNT(*) as c FROM dishes WHERE status = ?').get('active');
  const recipeCount = db.prepare('SELECT COUNT(*) as c FROM recipes').get();
  const recipeWithCostCount = db.prepare('SELECT COUNT(*) as c FROM dishes WHERE cost_price > 0').get();
  
  console.log('   菜品总数：' + dishCount.c);
  console.log('   配方数量：' + recipeCount.c);
  console.log('   已计算成本：' + recipeWithCostCount.c);
  console.log('');

} catch (error) {
  console.error('❌ 初始化失败:', error.message);
  console.error(error.stack);
}

db.close();

