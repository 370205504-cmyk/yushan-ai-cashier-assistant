/**
 * 用户认证服务
 * 简化版：支持注册、登录、JWT token
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database/db');
const logger = require('../utils/logger');

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('ERROR: JWT_SECRET environment variable is required in production. Please set JWT_SECRET in your .env file.');
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-key-not-for-production';
const JWT_EXPIRES = '7d';

class AuthService {
  /**
   * 用户注册
   */
  async register({ username, password, storeName, phone }) {
    try {
      // 参数校验
      if (!username || !password) {
        return { success: false, message: '用户名和密码必填' };
      }
      if (password.length < 6) {
        return { success: false, message: '密码至少6位' };
      }

      // 检查用户名是否已存在
      const existing = await db.query(
        'SELECT id FROM users WHERE username = ?',
        [username]
      );
      if (existing.length > 0) {
        return { success: false, message: '用户名已存在' };
      }

      // 创建门店
      const storeId = 'store_' + Date.now();
      await db.query(
        'INSERT INTO stores (id, name, phone) VALUES (?, ?, ?)',
        [storeId, storeName || username + '的餐厅', phone || '']
      );

      // 加密密码
      const passwordHash = await bcrypt.hash(password, 10);

      // 创建用户
      const result = await db.query(
        'INSERT INTO users (username, password_hash, role, store_id) VALUES (?, ?, ?, ?)',
        [username, passwordHash, 'owner', storeId]
      );

      // 生成token
      const token = this.generateToken({
        userId: result.insertId,
        username,
        role: 'owner',
        storeId
      });

      return {
        success: true,
        message: '注册成功',
        token,
        user: {
          id: result.insertId,
          username,
          role: 'owner',
          storeId,
          storeName: storeName || username + '的餐厅'
        }
      };
    } catch (error) {
      logger.error('注册失败:', error);
      return { success: false, message: '注册失败: ' + error.message };
    }
  }

  /**
   * 用户登录
   */
  async login({ username, password }) {
    try {
      if (!username || !password) {
        return { success: false, message: '用户名和密码必填' };
      }

      // 查询用户
      const users = await db.query(
        `SELECT u.*, s.name as store_name 
         FROM users u 
         LEFT JOIN stores s ON u.store_id = s.id 
         WHERE u.username = ?`,
        [username]
      );

      if (users.length === 0) {
        return { success: false, message: '用户名或密码错误' };
      }

      const user = users[0];

      // 验证密码
      const isValid = await bcrypt.compare(password, user.password_hash);
      if (!isValid) {
        return { success: false, message: '用户名或密码错误' };
      }

      // 更新最后登录时间
      await db.query(
        "UPDATE users SET last_login = datetime('now', 'localtime') WHERE id = ?",
        [user.id]
      );

      // 生成token
      const token = this.generateToken({
        userId: user.id,
        username: user.username,
        role: user.role,
        storeId: user.store_id
      });

      return {
        success: true,
        message: '登录成功',
        token,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          storeId: user.store_id,
          storeName: user.store_name
        }
      };
    } catch (error) {
      logger.error('登录失败:', error);
      return { success: false, message: '登录失败: ' + error.message };
    }
  }

  /**
   * 验证token
   */
  verifyToken(token) {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (error) {
      return null;
    }
  }

  /**
   * 生成token
   */
  generateToken(payload) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
  }

  /**
   * 修改密码
   */
  async changePassword(userId, { oldPassword, newPassword }) {
    try {
      if (!oldPassword || !newPassword) {
        return { success: false, message: '原密码和新密码必填' };
      }
      if (newPassword.length < 6) {
        return { success: false, message: '新密码至少6位' };
      }

      // 查询用户
      const users = await db.query(
        'SELECT password_hash FROM users WHERE id = ?',
        [userId]
      );

      if (users.length === 0) {
        return { success: false, message: '用户不存在' };
      }

      // 验证原密码
      const isValid = await bcrypt.compare(oldPassword, users[0].password_hash);
      if (!isValid) {
        return { success: false, message: '原密码错误' };
      }

      // 更新密码
      const newHash = await bcrypt.hash(newPassword, 10);
      await db.query(
        'UPDATE users SET password_hash = ? WHERE id = ?',
        [newHash, userId]
      );

      return { success: true, message: '密码修改成功' };
    } catch (error) {
      logger.error('修改密码失败:', error);
      return { success: false, message: '修改失败: ' + error.message };
    }
  }

  /**
   * 获取用户信息
   */
  async getUserInfo(userId) {
    try {
      const users = await db.query(
        `SELECT u.id, u.username, u.role, u.store_id, u.created_at, u.last_login,
                s.name as store_name, s.address, s.phone
         FROM users u
         LEFT JOIN stores s ON u.store_id = s.id
         WHERE u.id = ?`,
        [userId]
      );

      if (users.length === 0) {
        return { success: false, message: '用户不存在' };
      }

      const user = users[0];
      return {
        success: true,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          storeId: user.store_id,
          storeName: user.store_name,
          storeAddress: user.address,
          storePhone: user.phone,
          createdAt: user.created_at,
          lastLogin: user.last_login
        }
      };
    } catch (error) {
      logger.error('获取用户信息失败:', error);
      return { success: false, message: error.message };
    }
  }
}

module.exports = new AuthService();
