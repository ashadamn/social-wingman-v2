/**
 * Shared utilities for Social Wingman Extension
 */

import { LOG_CONFIG } from './constants.js';

/**
 * Logger utility with consistent formatting
 */
export class Logger {
  static log(level, message, ...args) {
    const prefix = `${LOG_CONFIG.LEVELS[level]} ${LOG_CONFIG.PREFIX}`;
    console.log(prefix, message, ...args);
  }

  static error(message, ...args) {
    this.log('ERROR', message, ...args);
  }

  static success(message, ...args) {
    this.log('SUCCESS', message, ...args);
  }

  static info(message, ...args) {
    this.log('INFO', message, ...args);
  }

  static debug(message, ...args) {
    this.log('DEBUG', message, ...args);
  }

  static warning(message, ...args) {
    this.log('WARNING', message, ...args);
  }

  static refresh(message, ...args) {
    this.log('REFRESH', message, ...args);
  }

  static message(message, ...args) {
    this.log('MESSAGE', message, ...args);
  }

  static send(message, ...args) {
    this.log('SEND', message, ...args);
  }
}

/**
 * Chrome Extension Context Manager
 */
export class ExtensionContext {
  static isValid() {
    try {
      return chrome.runtime && chrome.runtime.id;
    } catch (error) {
      return false;
    }
  }

  static safeChromeCall(fn, fallback = null) {
    try {
      if (!this.isValid()) {
        Logger.warning('Extension context invalid, skipping Chrome API call');
        return fallback;
      }
      return fn();
    } catch (error) {
      Logger.error('Chrome API error:', error);
      return fallback;
    }
  }

  static async safeAsyncChromeCall(fn, fallback = null) {
    try {
      if (!this.isValid()) {
        Logger.warning('Extension context invalid, skipping async Chrome API call');
        return fallback;
      }
      return await fn();
    } catch (error) {
      Logger.error('Async Chrome API error:', error);
      return fallback;
    }
  }
}

/**
 * Storage utility with error handling
 */
export class Storage {
  static async get(keys) {
    return ExtensionContext.safeAsyncChromeCall(
      () => chrome.storage.local.get(keys),
      {}
    );
  }

  static async set(data) {
    return ExtensionContext.safeAsyncChromeCall(
      () => chrome.storage.local.set(data),
      false
    );
  }

  static async remove(keys) {
    return ExtensionContext.safeAsyncChromeCall(
      () => chrome.storage.local.remove(keys),
      false
    );
  }
}

/**
 * DOM utilities
 */
export class DOM {
  static safeQuerySelector(selector, root = document) {
    try {
      return root.querySelector(selector);
    } catch (error) {
      Logger.error(`Error querying selector ${selector}:`, error);
      return null;
    }
  }

  static safeQuerySelectorAll(selector, root = document) {
    try {
      return root.querySelectorAll(selector);
    } catch (error) {
      Logger.error(`Error querying selector ${selector}:`, error);
      return [];
    }
  }

  static safeGetTextContent(element) {
    try {
      return element?.textContent?.trim() || '';
    } catch (error) {
      Logger.error('Error getting text content:', error);
      return '';
    }
  }

  static trySelectors(selectors, root = document) {
    for (const selector of selectors) {
      const element = this.safeQuerySelector(selector, root);
      if (element) return element;
    }
    return null;
  }

  static trySelectorsAll(selectors, root = document) {
    for (const selector of selectors) {
      const elements = this.safeQuerySelectorAll(selector, root);
      if (elements.length > 0) return elements;
    }
    return [];
  }
}

/**
 * Validation utilities
 */
export class Validator {
  static isValidApiKey(apiKey) {
    return typeof apiKey === 'string' && 
           apiKey.trim().length > 0 && 
           apiKey.startsWith('sk-');
  }

  static isValidUrl(url, requiredHostname) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.includes(requiredHostname);
    } catch {
      return false;
    }
  }

  static isValidMessage(message) {
    return typeof message === 'string' && 
           message.trim().length > 0 && 
           message.trim().length < 2000; // Reasonable message length
  }
}

/**
 * Debouncing utility
 */
export class Debouncer {
  constructor(delay = 1000) {
    this.delay = delay;
    this.timeoutId = null;
  }

  execute(fn) {
    clearTimeout(this.timeoutId);
    this.timeoutId = setTimeout(fn, this.delay);
  }

  cancel() {
    clearTimeout(this.timeoutId);
  }
}

/**
 * Event emitter for loosely coupled communication
 */
export class EventEmitter {
  constructor() {
    this.events = new Map();
  }

  on(event, callback) {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event).push(callback);
  }

  off(event, callback) {
    if (this.events.has(event)) {
      const callbacks = this.events.get(event);
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  emit(event, data) {
    if (this.events.has(event)) {
      this.events.get(event).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          Logger.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }
}

/**
 * URL and platform utilities
 */
export class PlatformUtils {
  static getCurrentUrl() {
    return window.location.href;
  }

  static getCurrentHostname() {
    return window.location.hostname;
  }

  static getCurrentPathname() {
    return window.location.pathname;
  }

  static isValidPlatformUrl(url, platformHostname) {
    return Validator.isValidUrl(url, platformHostname);
  }
}

/**
 * Text processing utilities
 */
export class TextUtils {
  static truncate(text, maxLength = 100) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }

  static sanitize(text) {
    return text.replace(/[<>]/g, '').trim();
  }

  static interpolate(template, variables) {
    return template.replace(/\{(\w+)\}/g, (match, key) => {
      return variables[key] || match;
    });
  }
}

/**
 * Async utilities
 */
export class AsyncUtils {
  static delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static async retry(fn, maxAttempts = 3, delay = 1000) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (error) {
        if (attempt === maxAttempts) throw error;
        Logger.warning(`Attempt ${attempt} failed, retrying in ${delay}ms...`);
        await this.delay(delay);
      }
    }
  }

  static timeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Operation timed out')), ms)
      )
    ]);
  }
}
