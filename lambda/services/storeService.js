/**
 * 门店管理服务 - 完整功能版
 */

const db = require('../database/db');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.File({ filename: 'logs/store.log' })]
});

class StoreService {
  /**
   * 获取门店列表
   */
  async getStores(storeId = null) {
    try {
      if (storeId) {
        const stores = await db.query('SELECT * FROM stores WHERE id = ? AND status = ?', [storeId, 'active']);
        if (stores.length === 0) {
          return { success: false, message: '门店不存在' };
        }
        return { success: true, store: stores[0] };
      }

      const stores = await db.query('SELECT * FROM stores WHERE status = ? ORDER BY sort_order ASC', ['active']);
      return { success: true, stores };
    } catch (error) {
      logger.error('获取门店列表失败:', error.message);
      return { success: false, message: '门店数据不可用' };
    }
  }

  /**
   * 获取用户的门店列表
   */
  async getStoresByUser(userId) {
    try {
      const stores = await db.query(
        `SELECT s.* FROM stores s
         LEFT JOIN users u ON u.store_id = s.id
         WHERE u.id = ? OR s.owner_id = ? OR s.status = 'active'
         ORDER BY s.sort_order ASC`,
        [userId, userId]
      );
      return { success: true, stores };
    } catch (error) {
      logger.error('获取用户门店列表失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取默认门店
   */
  async getDefaultStore() {
    try {
      const stores = await db.query('SELECT * FROM stores WHERE is_default = 1 AND status = ? LIMIT 1', ['active']);
      if (stores.length === 0) {
        const fallback = await db.query('SELECT * FROM stores WHERE status = ? ORDER BY sort_order ASC LIMIT 1', ['active']);
        if (fallback.length === 0) {
          return { success: false, message: '没有可用门店' };
        }
        return { success: true, store: fallback[0] };
      }
      return { success: true, store: stores[0] };
    } catch (error) {
      logger.error('获取默认门店失败:', error.message);
      return { success: false, message: '门店数据不可用' };
    }
  }

  /**
   * 获取门店信息
   */
  async getStoreInfo(storeId = null) {
    try {
      let store;
      if (!storeId) {
        const result = await this.getDefaultStore();
        if (!result.success) return result;
        store = result.store;
      } else {
        const result = await this.getStores(storeId);
        if (!result.success) return result;
        store = result.store;
      }

      const settings = await this.getStoreSettings(store.id);
      return {
        success: true,
        store,
        settings: settings.success ? settings.settings : {}
      };
    } catch (error) {
      logger.error('获取门店信息失败:', error.message);
      return { success: false, message: '门店数据不可用' };
    }
  }

  /**
   * 创建新门店
   */
  async createStore(data) {
    try {
      const result = await db.query(
        `INSERT INTO stores (name, name_en, address, phone, business_hours, lat, lng, image, description, status, owner_id, business_type)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.name, data.name_en || '', data.address || '', data.phone || '', 
          data.business_hours || '', data.lat || 0, data.lng || 0, 
          data.image || '', data.description || '', data.status || 'active',
          data.owner_id || null, data.business_type || 'restaurant'
        ]
      );

      logger.info(`门店创建: ${data.name}`);
      return { success: true, storeId: result.insertId };
    } catch (error) {
      logger.error('创建门店失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 更新门店信息
   */
  async updateStore(storeId, data) {
    try {
      const fields = ['name', 'name_en', 'address', 'phone', 'business_hours', 'lat', 'lng', 'image', 'description', 'status', 'business_type'];
      const updates = [];
      const values = [];

      for (const field of fields) {
        if (data[field] !== undefined) {
          updates.push(`${field} = ?`);
          values.push(data[field]);
        }
      }

      if (updates.length === 0) {
        return { success: false, message: '没有可更新的字段' };
      }

      values.push(storeId);
      await db.query(`UPDATE stores SET ${updates.join(', ')} WHERE id = ?`, values);

      logger.info(`门店更新: ${storeId}`);
      return { success: true };
    } catch (error) {
      logger.error('更新门店失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 设置默认门店
   */
  async setDefaultStore(storeId) {
    try {
      await db.query('UPDATE stores SET is_default = 0');
      await db.query('UPDATE stores SET is_default = 1 WHERE id = ?', [storeId]);

      logger.info(`设置默认门店: ${storeId}`);
      return { success: true };
    } catch (error) {
      logger.error('设置默认门店失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取门店设置
   */
  async getStoreSettings(storeId) {
    try {
      const settings = await db.query('SELECT * FROM store_settings WHERE store_id = ?', [storeId]);
      
      const result = {};
      settings.forEach(s => {
        result[s.setting_key] = s.setting_value;
      });

      return { success: true, settings: result };
    } catch (error) {
      logger.error('获取门店设置失败:', error);
      return { success: true, settings: {} };
    }
  }

  /**
   * 更新门店设置
   */
  async updateStoreSettings(storeId, settings) {
    try {
      for (const [key, value] of Object.entries(settings)) {
        const existing = await db.query(
          'SELECT id FROM store_settings WHERE store_id = ? AND setting_key = ?',
          [storeId, key]
        );
        
        if (existing.length > 0) {
          await db.query(
            'UPDATE store_settings SET setting_value = ? WHERE store_id = ? AND setting_key = ?',
            [value, storeId, key]
          );
        } else {
          await db.query(
            'INSERT INTO store_settings (store_id, setting_key, setting_value) VALUES (?, ?, ?)',
            [storeId, key, value]
          );
        }
      }

      logger.info(`门店设置更新: ${storeId}`);
      return { success: true };
    } catch (error) {
      logger.error('更新门店设置失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取门店统计
   */
  async getStoreStats(storeId, startDate, endDate) {
    try {
      const stats = await db.query(`
        SELECT 
          COUNT(DISTINCT o.id) as total_orders,
          SUM(o.revenue) as total_revenue,
          COUNT(DISTINCT o.customer_count) as total_customers
        FROM daily_reports o
        WHERE o.store_id = ?
          AND o.date BETWEEN ? AND ?`,
        [storeId, startDate, endDate]
      );

      return {
        success: true,
        stats: stats[0]
      };
    } catch (error) {
      logger.error('获取门店统计失败:', error);
      return { success: false, message: error.message };
    }
  }
}

module.exports = new StoreService();
