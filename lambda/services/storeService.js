/**
 * 门店管理服务
 */

const db = require('../database/db');

class StoreService {
  /**
   * 获取用户的门店列表
   */
  async getStoresByUser(userId) {
    try {
      const stores = await db.query(
        `SELECT s.* FROM stores s
         LEFT JOIN users u ON u.store_id = s.id
         WHERE u.id = ? OR s.owner_id = ?`,
        [userId, userId]
      );
      return { success: true, stores };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  /**
   * 创建新门店
   */
  async createStore(userId, { name, address, phone, businessType }) {
    try {
      const storeId = 'store_' + Date.now();
      await db.query(
        `INSERT INTO stores (id, name, address, phone, owner_id, business_type)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [storeId, name, address || '', phone || '', userId, businessType || 'restaurant']
      );
      return { success: true, storeId };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  /**
   * 更新门店信息
   */
  async updateStore(storeId, userId, { name, address, phone }) {
    try {
      await db.query(
        `UPDATE stores SET name = ?, address = ?, phone = ?
         WHERE id = ? AND (owner_id = ? OR id IN (SELECT store_id FROM users WHERE id = ?))`,
        [name, address, phone, storeId, userId, userId]
      );
      return { success: true };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  /**
   * 删除门店
   */
  async deleteStore(storeId, userId) {
    try {
      await db.query(
        `DELETE FROM stores WHERE id = ? AND owner_id = ?`,
        [storeId, userId]
      );
      return { success: true };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  /**
   * 获取门店统计
   */
  async getStoreStats(storeId) {
    try {
      const today = new Date().toISOString().split('T')[0];
      const monthStart = today.substring(0, 7) + '-01';

      // 今日数据
      const todayData = await db.query(
        'SELECT * FROM daily_reports WHERE store_id = ? AND date = ?',
        [storeId, today]
      );

      // 本月数据
      const monthData = await db.query(
        `SELECT SUM(revenue) as total, COUNT(*) as days
         FROM daily_reports WHERE store_id = ? AND date >= ?`,
        [storeId, monthStart]
      );

      return {
        success: true,
        today: todayData[0] || null,
        month: {
          total: monthData[0]?.total || 0,
          days: monthData[0]?.days || 0
        }
      };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }
}

module.exports = new StoreService();
