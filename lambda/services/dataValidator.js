/**
 * 数据校验工具
 * 用于验证日报数据的合法性
 */

class DataValidator {
  /**
   * 验证日报数据
   */
  validateDailyReport(data) {
    const errors = [];
    const warnings = [];

    // 必填字段检查
    if (!data.date) {
      errors.push('日期不能为空');
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
      errors.push('日期格式不正确，应为 YYYY-MM-DD');
    }

    // 营业额检查
    if (data.revenue === undefined || data.revenue === null) {
      errors.push('营业额不能为空');
    } else if (data.revenue < 0) {
      errors.push('营业额不能为负数');
    } else if (data.revenue > 10000000) {
      warnings.push('营业额超过1000万，请确认是否正确');
    }

    // 客流量检查
    if (data.customerCount === undefined || data.customerCount === null) {
      errors.push('客流量不能为空');
    } else if (data.customerCount < 0) {
      errors.push('客流量不能为负数');
    } else if (!Number.isInteger(data.customerCount)) {
      errors.push('客流量必须是整数');
    } else if (data.customerCount > 10000) {
      warnings.push('客流量超过10000人，请确认是否正确');
    }

    // 客单价合理性检查
    if (data.revenue && data.customerCount && data.customerCount > 0) {
      const avgTicket = data.revenue / data.customerCount;
      if (avgTicket > 1000) {
        warnings.push(`客单价${avgTicket.toFixed(0)}元偏高，请确认是否正确`);
      } else if (avgTicket < 5) {
        warnings.push(`客单价${avgTicket.toFixed(0)}元偏低，请确认是否正确`);
      }
    }

    // 成本检查
    if (data.foodCost !== undefined && data.foodCost < 0) {
      errors.push('食材成本不能为负数');
    }
    if (data.laborCost !== undefined && data.laborCost < 0) {
      errors.push('人工成本不能为负数');
    }
    if (data.otherCost !== undefined && data.otherCost < 0) {
      errors.push('其他成本不能为负数');
    }

    // 毛利率合理性检查
    if (data.revenue && data.foodCost !== undefined) {
      const foodCostRate = (data.foodCost / data.revenue * 100);
      if (foodCostRate > 80) {
        warnings.push(`食材成本占比${foodCostRate.toFixed(1)}%过高，建议控制在30-50%`);
      } else if (foodCostRate < 10) {
        warnings.push(`食材成本占比${foodCostRate.toFixed(1)}%过低，请确认数据是否正确`);
      }
    }

    // 热销菜品检查
    if (data.topDishes && Array.isArray(data.topDishes)) {
      if (data.topDishes.length > 10) {
        warnings.push('热销菜品超过10个，建议只保留TOP5');
      }
      for (const dish of data.topDishes) {
        if (typeof dish === 'object' && dish.name && dish.price) {
          if (dish.price < 0) {
            errors.push(`菜品"${dish.name}"价格不能为负数`);
          }
        }
      }
    }

    // 日期不能是未来
    if (data.date) {
      const inputDate = new Date(data.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (inputDate > today) {
        errors.push('日期不能是未来日期');
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * 验证用户注册数据
   */
  validateRegister(data) {
    const errors = [];

    if (!data.username) {
      errors.push('用户名不能为空');
    } else if (data.username.length < 2) {
      errors.push('用户名至少2个字符');
    } else if (data.username.length > 20) {
      errors.push('用户名最多20个字符');
    } else if (!/^[\u4e00-\u9fa5a-zA-Z0-9_]+$/.test(data.username)) {
      errors.push('用户名只能包含中文、字母、数字和下划线');
    }

    if (!data.password) {
      errors.push('密码不能为空');
    } else if (data.password.length < 6) {
      errors.push('密码至少6位');
    } else if (data.password.length > 50) {
      errors.push('密码最多50位');
    }

    if (data.phone && !/^1[3-9]\d{9}$/.test(data.phone)) {
      errors.push('手机号格式不正确');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * 清理输入数据（防止XSS）
   */
  sanitizeInput(data) {
    if (typeof data === 'string') {
      return data
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .trim();
    }
    if (Array.isArray(data)) {
      return data.map(item => this.sanitizeInput(item));
    }
    if (typeof data === 'object' && data !== null) {
      const result = {};
      for (const key in data) {
        result[key] = this.sanitizeInput(data[key]);
      }
      return result;
    }
    return data;
  }

  /**
   * 格式化金额
   */
  formatMoney(amount) {
    if (amount === null || amount === undefined) return '0';
    return Number(amount).toLocaleString('zh-CN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
  }

  /**
   * 格式化百分比
   */
  formatPercent(value) {
    if (value === null || value === undefined) return '0%';
    return Number(value).toFixed(1) + '%';
  }
}

module.exports = new DataValidator();
