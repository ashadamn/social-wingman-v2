/**
 * Main Content Service
 * Orchestrates all content script functionality
 */

import { TIMING, STORAGE_KEYS } from '../shared/constants.js';
import { Logger, ExtensionContext, Storage, AsyncUtils } from '../shared/utils.js';
import { PlatformDetector } from './PlatformDetector.js';
import { MessageExtractor } from './MessageExtractor.js';
import { ConversationMonitor } from './ConversationMonitor.js';

export class ContentService {
  constructor() {
    this.platformDetector = new PlatformDetector();
    this.messageExtractor = null;
    this.conversationMonitor = null;
    this.isInitialized = false;
    this.updateInterval = null;
  }

  /**
   * Initialize the content service
   */
  async initialize() {
    if (this.isInitialized) {
      Logger.warning('Content service already initialized');
      return;
    }

    try {
      Logger.info('Initializing Social Wingman content service...');

      // Check extension context validity
      if (!ExtensionContext.isValid()) {
        Logger.error('Extension context invalid, aborting initialization');
        return;
      }

      // Attempt platform detection with retries
      const platform = await this._detectPlatformWithRetry();
      if (!platform) {
        Logger.error('Failed to detect supported platform after retries');
        return;
      }

      // Initialize services
      this._initializeServices();
      this._setupEventHandlers();
      this._setupMessageListener();
      this._startPeriodicUpdates();

      // Store initial context
      await this._storeInitialContext();

      this.isInitialized = true;
      Logger.success('Content service initialization complete');

    } catch (error) {
      Logger.error('Error initializing content service:', error);
    }
  }

  /**
   * Cleanup and shutdown the service
   */
  cleanup() {
    try {
      Logger.info('Cleaning up content service...');

      if (this.conversationMonitor) {
        this.conversationMonitor.cleanup();
      }

      if (this.updateInterval) {
        clearInterval(this.updateInterval);
        this.updateInterval = null;
      }

      this.isInitialized = false;
      Logger.info('Content service cleanup complete');
    } catch (error) {
      Logger.error('Error during cleanup:', error);
    }
  }

  /**
   * Get current conversation context
   * @returns {Object|null}
   */
  getConversationContext() {
    if (!this.messageExtractor) {
      Logger.warning('Message extractor not initialized');
      return null;
    }

    return this.messageExtractor.getConversationContext();
  }

  /**
   * Force refresh of conversation context
   * @returns {Object|null}
   */
  refreshContext() {
    Logger.refresh('Refreshing conversation context...');
    
    if (this.conversationMonitor) {
      this.conversationMonitor.refreshContext();
    }

    return this.getConversationContext();
  }

  /**
   * Check if service is properly initialized
   * @returns {boolean}
   */
  isReady() {
    return this.isInitialized && 
           this.platformDetector.isSupported() && 
           ExtensionContext.isValid();
  }

  /**
   * Detect platform with retry logic
   * @private
   */
  async _detectPlatformWithRetry() {
    const maxAttempts = TIMING.MAX_RETRY_ATTEMPTS;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      Logger.info(`Platform detection attempt ${attempt}/${maxAttempts}`);
      
      const platform = this.platformDetector.detect();
      if (platform) {
        Logger.success(`Platform detected: ${platform}`);
        return platform;
      }

      if (attempt < maxAttempts) {
        Logger.info(`Retrying platform detection in ${TIMING.RETRY_DELAY}ms...`);
        await AsyncUtils.delay(TIMING.RETRY_DELAY);
      }
    }

    return null;
  }

  /**
   * Initialize sub-services
   * @private
   */
  _initializeServices() {
    this.messageExtractor = new MessageExtractor(this.platformDetector);
    this.conversationMonitor = new ConversationMonitor(this.messageExtractor);
  }

  /**
   * Setup event handlers
   * @private
   */
  _setupEventHandlers() {
    // Listen for context updates from conversation monitor
    this.conversationMonitor.on('contextUpdate', async (data) => {
      await this._handleContextUpdate(data);
    });

    // Listen for page unload to cleanup
    window.addEventListener('beforeunload', () => {
      this.cleanup();
    });

    // Listen for extension context changes
    this._setupContextValidation();
  }

  /**
   * Setup message listener for communication with popup
   * @private
   */
  _setupMessageListener() {
    if (!ExtensionContext.isValid()) return;

    try {
      chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        this._handleMessage(request, sender, sendResponse);
        return true; // Keep message channel open
      });

      Logger.debug('Message listener setup complete');
    } catch (error) {
      Logger.error('Error setting up message listener:', error);
    }
  }

  /**
   * Handle messages from popup and other components
   * @private
   */
  async _handleMessage(request, sender, sendResponse) {
    try {
      if (!ExtensionContext.isValid()) {
        sendResponse({ error: 'Extension context invalidated' });
        return;
      }

      switch (request.action) {
        case 'getConversationContext':
          const context = this.getConversationContext();
          Logger.send('Sending context to popup:', context);
          sendResponse({ context });
          break;

        case 'refreshContext':
          const refreshedContext = this.refreshContext();
          Logger.refresh('Context refreshed:', refreshedContext);
          sendResponse({ success: true, context: refreshedContext });
          break;

        case 'ping':
          sendResponse({ status: 'ready', platform: this.platformDetector.currentPlatform });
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
   * Setup periodic context validation
   * @private
   */
  _setupContextValidation() {
    setInterval(() => {
      if (!ExtensionContext.isValid()) {
        Logger.warning('Extension context became invalid, cleaning up...');
        this.cleanup();
      }
    }, TIMING.CONTEXT_UPDATE_INTERVAL);
  }

  /**
   * Start periodic context updates
   * @private
   */
  _startPeriodicUpdates() {
    this.updateInterval = setInterval(async () => {
      if (this.isReady()) {
        const context = this.getConversationContext();
        await Storage.set({ [STORAGE_KEYS.LAST_CONTEXT]: context });
      }
    }, TIMING.CONTEXT_UPDATE_INTERVAL);

    // Start conversation monitoring
    this.conversationMonitor.startMonitoring();
  }

  /**
   * Store initial conversation context
   * @private
   */
  async _storeInitialContext() {
    const context = this.getConversationContext();
    await Storage.set({
      [STORAGE_KEYS.LAST_CONTEXT]: context,
      [STORAGE_KEYS.LAST_UPDATE]: Date.now()
    });
    
    Logger.debug('Initial context stored:', context);
  }

  /**
   * Handle context update events
   * @private
   */
  async _handleContextUpdate(data) {
    try {
      await Storage.set({
        [STORAGE_KEYS.LAST_CONTEXT]: data.context,
        [STORAGE_KEYS.LAST_UPDATE]: data.timestamp
      });

      Logger.debug(`Context updated (${data.reason}):`, data.context);
    } catch (error) {
      Logger.error('Error handling context update:', error);
    }
  }
}
