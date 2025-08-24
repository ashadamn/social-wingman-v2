/**
 * Platform Detection Service
 * Detects and validates supported platforms
 */

import { PLATFORMS, PLATFORM_CONFIG } from '../shared/constants.js';
import { Logger, PlatformUtils, DOM } from '../shared/utils.js';

export class PlatformDetector {
  constructor() {
    this.currentPlatform = null;
    this.platformConfig = null;
  }

  /**
   * Detect the current platform
   * @returns {string|null} Platform identifier or null if unsupported
   */
  detect() {
    const url = PlatformUtils.getCurrentUrl();
    const hostname = PlatformUtils.getCurrentHostname();
    const pathname = PlatformUtils.getCurrentPathname();
    
    Logger.info(`Detecting platform for: ${url}`);
    Logger.debug(`Hostname: ${hostname}, Pathname: ${pathname}`);
    
    // WhatsApp Web detection
    if (this._isWhatsApp(hostname)) {
      this.currentPlatform = PLATFORMS.WHATSAPP;
      this.platformConfig = PLATFORM_CONFIG[PLATFORMS.WHATSAPP];
      Logger.success('Platform detected - WhatsApp');
      return this.currentPlatform;
    }
    
    // LinkedIn detection
    if (this._isLinkedIn(hostname, pathname, url)) {
      this.currentPlatform = PLATFORMS.LINKEDIN;
      this.platformConfig = PLATFORM_CONFIG[PLATFORMS.LINKEDIN];
      Logger.success('Platform detected - LinkedIn');
      return this.currentPlatform;
    }
    
    Logger.warning('No supported platform detected');
    return null;
  }

  /**
   * Get current platform information
   * @returns {Object|null} Platform configuration or null
   */
  getCurrentPlatform() {
    return this.currentPlatform ? {
      id: this.currentPlatform,
      config: this.platformConfig
    } : null;
  }

  /**
   * Check if current platform is supported
   * @returns {boolean}
   */
  isSupported() {
    return this.currentPlatform !== null;
  }

  /**
   * Force re-detection (useful for SPA navigation)
   * @returns {string|null}
   */
  redetect() {
    this.currentPlatform = null;
    this.platformConfig = null;
    return this.detect();
  }

  /**
   * Check if URL is WhatsApp Web
   * @private
   */
  _isWhatsApp(hostname) {
    return hostname.includes(PLATFORM_CONFIG[PLATFORMS.WHATSAPP].hostname);
  }

  /**
   * Check if URL is LinkedIn messaging
   * @private
   */
  _isLinkedIn(hostname, pathname, url) {
    if (!hostname.includes(PLATFORM_CONFIG[PLATFORMS.LINKEDIN].hostname)) {
      return false;
    }

    Logger.info('LinkedIn domain detected, checking for messaging context...');
    
    const messagingChecks = {
      'pathname includes /messaging/': pathname.includes('/messaging/'),
      'url includes /messaging/': url.includes('/messaging/'),
      'messaging in URL': url.toLowerCase().includes('messaging')
    };

    // Check for messaging-specific DOM elements
    const messagingElements = [
      '[data-view-name="messages"]',
      '.msg-overlay-bubble-header',
      '.msg-s-message-list',
      '.msg-s-message-list__container'
    ];

    messagingElements.forEach((selector, index) => {
      const found = DOM.safeQuerySelector(selector);
      messagingChecks[`element ${index + 1}: ${selector}`] = !!found;
    });

    Logger.debug('LinkedIn messaging checks:', messagingChecks);
    
    const isMessaging = Object.values(messagingChecks).some(check => check);
    
    if (!isMessaging) {
      Logger.warning('LinkedIn detected but not in messaging context');
    }
    
    return isMessaging;
  }

  /**
   * Validate that the current platform context is still valid
   * @returns {boolean}
   */
  validateContext() {
    if (!this.currentPlatform) return false;
    
    try {
      const url = PlatformUtils.getCurrentUrl();
      const hostname = PlatformUtils.getCurrentHostname();
      
      switch (this.currentPlatform) {
        case PLATFORMS.WHATSAPP:
          return this._isWhatsApp(hostname);
        case PLATFORMS.LINKEDIN:
          return this._isLinkedIn(hostname, PlatformUtils.getCurrentPathname(), url);
        default:
          return false;
      }
    } catch (error) {
      Logger.error('Error validating platform context:', error);
      return false;
    }
  }
}
