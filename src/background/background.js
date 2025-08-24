/**
 * Background Service Worker
 * Social Wingman Chrome Extension
 */

import { STORAGE_KEYS, TIMING } from '../shared/constants.js';
import { Logger, Storage } from '../shared/utils.js';

class BackgroundService {
  constructor() {
    this.isInitialized = false;
    this.cleanupInterval = null;
  }

  /**
   * Initialize the background service
   */
  async initialize() {
    try {
      Logger.info('Initializing Social Wingman background service...');

      // Set up event listeners
      this._setupInstallHandler();
      this._setupMessageHandler();
      this._setupTabHandlers();
      this._setupPeriodicCleanup();

      // Set default settings
      await this._setDefaultSettings();

      this.isInitialized = true;
      Logger.success('Background service initialized');

    } catch (error) {
      Logger.error('Error initializing background service:', error);
    }
  }

  /**
   * Setup extension installation handler
   * @private
   */
  _setupInstallHandler() {
    chrome.runtime.onInstalled.addListener(async (details) => {
      try {
        if (details.reason === 'install') {
          Logger.success('Social Wingman extension installed');
          await this._handleFirstInstall();
        } else if (details.reason === 'update') {
          Logger.info('Social Wingman extension updated');
          await this._handleUpdate(details.previousVersion);
        }
      } catch (error) {
        Logger.error('Error handling installation:', error);
      }
    });
  }

  /**
   * Setup message handler for communication
   * @private
   */
  _setupMessageHandler() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      this._handleMessage(request, sender, sendResponse);
      return true; // Keep message channel open for async responses
    });
  }

  /**
   * Setup tab change handlers
   * @private
   */
  _setupTabHandlers() {
    // Handle tab activation (user switches tabs)
    chrome.tabs.onActivated.addListener(async (activeInfo) => {
      try {
        const tab = await chrome.tabs.get(activeInfo.tabId);
        if (this._isSupportedUrl(tab.url)) {
          await this._refreshTabContext(tab.id);
        }
      } catch (error) {
        Logger.debug('Tab activation error (expected):', error.message);
      }
    });

    // Handle tab updates (navigation within tab)
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.status === 'complete' && this._isSupportedUrl(tab.url)) {
        setTimeout(() => {
          this._refreshTabContext(tabId);
        }, 2000); // Delay to ensure content script is loaded
      }
    });
  }

  /**
   * Setup periodic cleanup of old data
   * @private
   */
  _setupPeriodicCleanup() {
    this.cleanupInterval = setInterval(async () => {
      await this._cleanupOldData();
    }, TIMING.CONTEXT_CLEANUP_AGE); // Run every hour
  }

  /**
   * Handle incoming messages
   * @private
   */
  async _handleMessage(request, sender, sendResponse) {
    try {
      switch (request.action) {
        case 'updateConversationContext':
          await this._handleContextUpdate(request.context);
          sendResponse({ success: true });
          break;

        case 'getStoredContext':
          const context = await this._getStoredContext();
          sendResponse(context);
          break;

        case 'ping':
          sendResponse({ status: 'ready', timestamp: Date.now() });
          break;

        default:
          Logger.warning(`Unknown message action: ${request.action}`);
          sendResponse({ error: 'Unknown action' });
      }
    } catch (error) {
      Logger.error('Error handling message:', error);
      sendResponse({ error: error.message });
    }
  }

  /**
   * Handle first-time installation
   * @private
   */
  async _handleFirstInstall() {
    try {
      await Storage.set({
        [STORAGE_KEYS.EXTENSION_ENABLED]: true,
        [STORAGE_KEYS.USER_PREFERENCES]: {
          defaultStyle: 'friendly',
          autoRefresh: true,
          notifications: true
        }
      });

      Logger.info('Default settings configured');
    } catch (error) {
      Logger.error('Error setting up first install:', error);
    }
  }

  /**
   * Handle extension updates
   * @private
   */
  async _handleUpdate(previousVersion) {
    try {
      Logger.info(`Updated from version ${previousVersion}`);
      
      // Perform any migration logic here if needed
      // For now, just ensure settings exist
      await this._setDefaultSettings();
      
    } catch (error) {
      Logger.error('Error handling update:', error);
    }
  }

  /**
   * Set default settings if they don't exist
   * @private
   */
  async _setDefaultSettings() {
    try {
      const existing = await Storage.get([STORAGE_KEYS.EXTENSION_ENABLED]);
      
      if (!existing[STORAGE_KEYS.EXTENSION_ENABLED]) {
        await Storage.set({
          [STORAGE_KEYS.EXTENSION_ENABLED]: true
        });
      }
    } catch (error) {
      Logger.error('Error setting default settings:', error);
    }
  }

  /**
   * Handle context update from content scripts
   * @private
   */
  async _handleContextUpdate(context) {
    try {
      await Storage.set({
        [STORAGE_KEYS.LAST_CONTEXT]: context,
        [STORAGE_KEYS.LAST_UPDATE]: Date.now()
      });

      Logger.debug('Context updated in background:', context);
    } catch (error) {
      Logger.error('Error updating context:', error);
    }
  }

  /**
   * Get stored context with freshness check
   * @private
   */
  async _getStoredContext() {
    try {
      const result = await Storage.get([
        STORAGE_KEYS.LAST_CONTEXT, 
        STORAGE_KEYS.LAST_UPDATE
      ]);
      
      const contextAge = Date.now() - (result[STORAGE_KEYS.LAST_UPDATE] || 0);
      const isFresh = contextAge < TIMING.CONTEXT_MAX_AGE;
      
      return {
        context: result[STORAGE_KEYS.LAST_CONTEXT],
        isFresh,
        age: contextAge
      };
    } catch (error) {
      Logger.error('Error getting stored context:', error);
      return { context: null, isFresh: false, age: 0 };
    }
  }

  /**
   * Refresh context for a specific tab
   * @private
   */
  async _refreshTabContext(tabId) {
    try {
      chrome.tabs.sendMessage(tabId, { action: 'refreshContext' }, (response) => {
        if (chrome.runtime.lastError) {
          Logger.debug('Content script not ready:', chrome.runtime.lastError.message);
          return;
        }
        
        if (response) {
          Logger.debug('Tab context refreshed');
        }
      });
    } catch (error) {
      Logger.debug('Error refreshing tab context:', error);
    }
  }

  /**
   * Check if URL is supported
   * @private
   */
  _isSupportedUrl(url) {
    return url && (
      url.includes('web.whatsapp.com') || 
      url.includes('linkedin.com')
    );
  }

  /**
   * Clean up old stored data
   * @private
   */
  async _cleanupOldData() {
    try {
      const result = await Storage.get([STORAGE_KEYS.LAST_UPDATE]);
      const lastUpdate = result[STORAGE_KEYS.LAST_UPDATE] || 0;
      const age = Date.now() - lastUpdate;
      
      // Clear context if it's older than 1 hour
      if (age > TIMING.CONTEXT_CLEANUP_AGE) {
        await Storage.remove([
          STORAGE_KEYS.LAST_CONTEXT, 
          STORAGE_KEYS.LAST_UPDATE
        ]);
        
        Logger.info('Cleaned up old context data');
      }
    } catch (error) {
      Logger.error('Error during cleanup:', error);
    }
  }

  /**
   * Cleanup background service
   */
  cleanup() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    
    Logger.info('Background service cleanup complete');
  }
}

// Initialize the background service
const backgroundService = new BackgroundService();
backgroundService.initialize();

// Make service available globally for debugging
if (typeof globalThis !== 'undefined') {
  globalThis.socialWingmanBackground = backgroundService;
}
