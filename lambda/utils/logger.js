/**
 * 日志工具
 * 简单的日志记录器
 */

const LOG_LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3
};

class Logger {
  constructor(options = {}) {
    this.level = options.level || 'info';
    this.enableTimestamp = options.timestamp !== false;
    this.enableColors = options.colors !== false;
    this.prefix = options.prefix || '';
  }

  error(...args) {
    this.log('error', ...args);
  }

  warn(...args) {
    this.log('warn', ...args);
  }

  info(...args) {
    this.log('info', ...args);
  }

  debug(...args) {
    this.log('debug', ...args);
  }

  log(level, ...args) {
    if (LOG_LEVELS[level] > LOG_LEVELS[this.level]) {
      return;
    }

    const message = args.map(arg => {
      if (typeof arg === 'object') {
        try {
          return JSON.stringify(arg);
        } catch (e) {
          return String(arg);
        }
      }
      return String(arg);
    }).join(' ');

    const timestamp = this.enableTimestamp ? new Date().toISOString() : '';
    const prefix = this.prefix ? `[${this.prefix}] ` : '';
    
    let levelTag;
    if (this.enableColors) {
      const colors = {
        error: '\x1b[31m',
        warn: '\x1b[33m',
        info: '\x1b[36m',
        debug: '\x1b[90m'
      };
      const reset = '\x1b[0m';
      levelTag = `${colors[level]}[${level.toUpperCase()}]${reset}`;
    } else {
      levelTag = `[${level.toUpperCase()}]`;
    }

    const logMessage = `${timestamp} ${levelTag} ${prefix}${message}`;
    
    if (level === 'error') {
      console.error(logMessage);
    } else {
      console.log(logMessage);
    }
  }
}

const defaultLogger = new Logger({
  level: process.env.LOG_LEVEL || 'info'
});

module.exports = defaultLogger;
module.exports.Logger = Logger;
