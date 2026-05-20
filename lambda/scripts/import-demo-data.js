/**
 * Demo数据导入脚本
 */

const db = require('../database/db');
const fs = require('fs');
const path = require('path');

async function importDemoData() {
  console.log('🎯 开始导入Demo数据...');
  
  try {
    // 1. 创建演示门店数据
    console.log('📦 导入门店数据...');
    const demoStores = [
      {
        id: 'store_001',
        name: '雨姗餐厅（总店）',
        name_en: 'Yushan Restaurant (Main)',
        address: '北京市朝阳区建国路88号',
        phone: '010-88888888',
        business_hours: '10:00-22:00',
        status: 'active',
        is_default: 1,
        sort_order: 1,
        business_type: 'restaurant',
        description: '雨姗AI收银助手示范门店'
      },
      {
        id: 'store_002',
        name: '雨姗餐厅（分店）',
        name_en: 'Yushan Restaurant (Branch)',
        address: '北京市海淀区中关村大街1号',
        phone: '010-66666666',
        business_hours: '09:00-21:00',
        status: 'active',
        is_default: 0,
        sort_order: 2,
        business_type: 'restaurant',
        description: '第二家分店'
      }
    ];

    for (const store of demoStores) {
      try {
        const existing = await db.query('SELECT id FROM stores WHERE id = ?', [store.id]);
        if (existing.length === 0) {
          await db.query(
            `INSERT INTO stores (id, name, name_en, address, phone, business_hours, status, is_default, sort_order, business_type, description)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [store.id, store.name, store.name_en, store.address, store.phone, store.business_hours, store.status, store.is_default, store.sort_order, store.business_type, store.description]
          );
          console.log(`  ✅ 门店 ${store.name}`);
        } else {
          console.log(`  ℹ️  门店 ${store.name} 已存在`);
        }
      } catch (e) {
        console.error(`  ❌ 门店 ${store.name}:`, e.message);
      }
    }

    // 2. 创建演示用户
    console.log('👤 导入用户数据...');
    const demoUsers = [
      {
        id: 'user_001',
        username: 'admin',
        password: 'admin123',
        name: '管理员',
        role: 'admin',
        store_id: 'store_001'
      }
    ];

    for (const user of demoUsers) {
      try {
        const existing = await db.query('SELECT id FROM users WHERE id = ?', [user.id]);
        if (existing.length === 0) {
          await db.query(
            `INSERT INTO users (id, username, password, name, role, store_id)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [user.id, user.username, user.password, user.name, user.role, user.store_id]
          );
          console.log(`  ✅ 用户 ${user.name}`);
        } else {
          console.log(`  ℹ️  用户 ${user.name} 已存在`);
        }
      } catch (e) {
        console.error(`  ❌ 用户 ${user.name}:`, e.message);
      }
    }

    // 3. 创建演示日报数据
    console.log('📊 导入日报数据...');
    const today = new Date();
    const demoReports = [];
    
    // 生成过去14天的演示数据
    for (let i = 13; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      // 模拟周末营收数据
      const isWeekend = date.getDay() === 0 || date.getDay() === 6;
      const baseRevenue = isWeekend ? 12000 : 8000;
      const variation = Math.floor(Math.random() * 4000) - 2000;
      const revenue = Math.max(5000, baseRevenue + variation);
      
      const customerCount = Math.floor(revenue / (80 + Math.random() * 20));
      const avgTicket = Math.round(revenue / customerCount);
      const foodCost = Math.floor(revenue * 0.35);
      const laborCost = Math.floor(revenue * 0.25);
      
      const topDishes = ['宫保鸡丁', '鱼香肉丝', '麻婆豆腐', '红烧肉', '糖醋里脊'];
      
      demoReports.push({
        store_id: 'store_001',
        date: dateStr,
        revenue: revenue,
        customer_count: customerCount,
        avg_ticket: avgTicket,
        top_dishes: JSON.stringify(topDishes),
        food_cost: foodCost,
        labor_cost: laborCost,
        weather: ['晴天', '多云', '阴天', '小雨'][Math.floor(Math.random() * 4)],
        events: isWeekend ? '周末' : '',
        ai_analysis: null
      });
    }

    for (const report of demoReports) {
      try {
        const existing = await db.query(
          'SELECT id FROM daily_reports WHERE store_id = ? AND date = ?',
          [report.store_id, report.date]
        );
        if (existing.length === 0) {
          await db.query(
            `INSERT INTO daily_reports (store_id, date, revenue, customer_count, avg_ticket, top_dishes, food_cost, labor_cost, weather, events, ai_analysis)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [report.store_id, report.date, report.revenue, report.customer_count, report.avg_ticket, report.top_dishes, report.food_cost, report.labor_cost, report.weather, report.events, report.ai_analysis]
          );
          console.log(`  ✅ 日报 ${report.date}`);
        } else {
          console.log(`  ℹ️  日报 ${report.date} 已存在`);
        }
      } catch (e) {
        console.error(`  ❌ 日报 ${report.date}:`, e.message);
      }
    }

    // 4. 创建门店设置
    console.log('⚙️  导入门店设置...');
    const demoSettings = [
      { store_id: 'store_001', setting_key: 'has_wifi', setting_value: '1' },
      { store_id: 'store_001', setting_key: 'wifi_name', setting_value: 'Yushan-Free' },
      { store_id: 'store_001', setting_key: 'wifi_password', setting_value: '12345678' },
      { store_id: 'store_001', setting_key: 'has_parking', setting_value: '1' },
      { store_id: 'store_001', setting_key: 'can_delivery', setting_value: '1' },
      { store_id: 'store_001', setting_key: 'can_reserve', setting_value: '1' }
    ];

    for (const setting of demoSettings) {
      try {
        const existing = await db.query(
          'SELECT id FROM store_settings WHERE store_id = ? AND setting_key = ?',
          [setting.store_id, setting.setting_key]
        );
        if (existing.length === 0) {
          await db.query(
            'INSERT INTO store_settings (store_id, setting_key, setting_value) VALUES (?, ?, ?)',
            [setting.store_id, setting.setting_key, setting.setting_value]
          );
        }
      } catch (e) {
        // 忽略重复插入错误
      }
    }
    console.log('  ✅ 门店设置导入完成');

    console.log('\n🎉 Demo数据导入完成！');
    console.log('\n📝 默认登录信息:');
    console.log('   用户名: admin');
    console.log('   密码: admin123');
    console.log('   门店: 雨姗餐厅（总店）');

  } catch (error) {
    console.error('❌ 导入Demo数据失败:', error);
    process.exit(1);
  }
}

// 如果直接运行此文件，执行导入
if (require.main === module) {
  importDemoData().then(() => {
    process.exit(0);
  });
}

module.exports = { importDemoData };
