
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'cashier.db');
const db = new Database(DB_PATH);

console.log('正在添加示例配方...\n');

try {
  // 先添加一些缺失的食材
  console.log('添加一些缺失的常用食材...');
  const missingIngredients = [
    { name: '花生米', category_id: 5, unit: 'kg', unit_price: 15, supplier: '本地市场' },
    { name: '木耳', category_id: 7, unit: 'kg', unit_price: 30, supplier: '本地市场' },
    { name: '胡萝卜', category_id: 2, unit: 'kg', unit_price: 5, supplier: '本地市场' },
    { name: '八角', category_id: 5, unit: 'kg', unit_price: 40, supplier: '超市' },
    { name: '桂皮', category_id: 5, unit: 'kg', unit_price: 35, supplier: '超市' }
  ];
  
  const insertIng = db.prepare('INSERT OR IGNORE INTO ingredients (name, category_id, unit, unit_price, supplier) VALUES (?, ?, ?, ?, ?)');
  missingIngredients.forEach(function(ing) {
    insertIng.run(ing.name, ing.category_id, ing.unit, ing.unit_price, ing.supplier);
  });
  console.log('完成！\n');
  
  // 先获取一些必要的信息
  const dishes = db.prepare('SELECT id, name, selling_price FROM dishes WHERE status = ?').all('active');
  const ingredients = db.prepare('SELECT id, name, unit_price, unit FROM ingredients WHERE status = ?').all('active');
  
  // 方便查找
  const ingredientMap = {};
  ingredients.forEach(function(ing) {
    ingredientMap[ing.name] = ing;
  });

  // 宫保鸡丁配方
  console.log('为宫保鸡丁添加配方...');
  const gongbaojiding = dishes.find(function(d) { return d.name === '宫保鸡丁'; });
  if (gongbaojiding) {
    const gbjrecipe = db.prepare('INSERT OR IGNORE INTO recipes (dish_id, name, cook_method, tips, estimated_cost) VALUES (?, ?, ?, ?, ?)').run(
      gongbaojiding.id,
      '宫保鸡丁',
      '1. 鸡胸肉切丁，加料酒、盐、淀粉腌制10分钟\n2. 花生米炸至金黄捞出\n3. 锅中放油，爆香干辣椒和花椒\n4. 放入鸡丁翻炒至变色\n5. 加入葱、姜、蒜炒香\n6. 倒入调好的酱汁\n7. 快速翻炒均匀，加入花生米即可',
      '鸡肉要切大小一致的丁，这样受热均匀',
      0
    );
    
    // 获取或更新配方
    let recipeId;
    if (gbjrecipe.lastInsertRowid) {
      recipeId = gbjrecipe.lastInsertRowid;
    } else {
      const existing = db.prepare('SELECT id FROM recipes WHERE dish_id = ?').get(gongbaojiding.id);
      recipeId = existing ? existing.id : null;
      if (recipeId) {
        db.prepare('DELETE FROM recipe_ingredients WHERE recipe_id = ?').run(recipeId);
      }
    }
    
    if (recipeId) {
      const gbjIngredients = [
        { name: '鸡胸肉', quantity: 0.3 },
        { name: '花生米', quantity: 0.05 },
        { name: '葱', quantity: 0.02 },
        { name: '姜', quantity: 0.01 },
        { name: '蒜', quantity: 0.01 },
        { name: '酱油', quantity: 0.02 },
        { name: '食用油', quantity: 0.05 }
      ];
      
      let totalCost = 0;
      gbjIngredients.forEach(function(ing) {
        const ingInfo = ingredientMap[ing.name];
        if (ingInfo) {
          const cost = ing.quantity * ingInfo.unit_price;
          totalCost += cost;
          db.prepare('INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit, unit_price, cost) VALUES (?, ?, ?, ?, ?, ?)').run(
            recipeId,
            ingInfo.id,
            ing.quantity,
            ingInfo.unit,
            ingInfo.unit_price,
            cost
          );
        }
      });
      
      db.prepare('UPDATE recipes SET estimated_cost = ? WHERE id = ?').run(totalCost, recipeId);
      const margin = Math.round(((gongbaojiding.selling_price - totalCost) / gongbaojiding.selling_price * 100) * 100) / 100;
      db.prepare('UPDATE dishes SET cost_price = ?, gross_margin_percent = ? WHERE id = ?').run(
        totalCost,
        margin,
        gongbaojiding.id
      );
      console.log('成功！配方成本: ¥' + totalCost.toFixed(2) + '\n');
    }
  }

  console.log('示例配方添加完成！\n');

} catch (error) {
  console.error('添加失败:', error.message);
}

db.close();

