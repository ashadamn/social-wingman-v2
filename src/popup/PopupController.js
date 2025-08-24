/**
 * Popup Controller - Business Logic and Event Handling
 * Coordinates between Model and View
 */

import { TIMING } from '../shared/constants.js';
import { Logger } from '../shared/utils.js';

export class PopupController {
  constructor(model, view) {
    this.model = model;
    this.view = view;
    this.isInitialized = false;
  }

  /**
   * Initialize the controller
   */
  async initialize() {
    try {
      Logger.info('Initializing popup controller...');

      // Initialize view first
      this.view.initialize();

      // Setup event handlers
      this._setupModelSubscription();
      this._setupViewEvents();
      this._setupDOMEvents();

      // Initialize model (this will trigger initial UI update)
      await this.model.initialize();

      // Auto-refresh context after initialization
      setTimeout(() => {
        this.handleRefreshContext();
      }, TIMING.AUTO_REFRESH_DELAY);

      this.isInitialized = true;
      Logger.success('Popup controller initialized');

    } catch (error) {
      Logger.error('Error initializing popup controller:', error);
    }
  }

  /**
   * Handle API key save
   */
  async handleSaveApiKey() {
    try {
      const { apiKey } = this.view.getFormValues();
      const result = await this.model.saveApiKey(apiKey);
      
      if (result.success) {
        this.view.showToast(result.message);
        // Clear the input field
        if (this.view.elements.apiKeyInput) {
          this.view.elements.apiKeyInput.value = '';
        }
      } else {
        this.view.showToast(result.message, 'error');
      }
    } catch (error) {
      Logger.error('Error saving API key:', error);
      this.view.showToast('Failed to save API key', 'error');
    }
  }

  /**
   * Handle style selection
   * @param {string} styleId
   */
  handleStyleSelection(styleId) {
    this.model.setSelectedStyle(styleId);
  }

  /**
   * Handle context refresh
   */
  async handleRefreshContext() {
    try {
      await this.model.refreshContext();
      this.view.showToast('Context refreshed!');
    } catch (error) {
      Logger.error('Error refreshing context:', error);
      this.view.showToast('Failed to refresh context', 'error');
    }
  }

  /**
   * Handle suggestion generation
   */
  async handleGenerateSuggestions() {
    if (!this.model.canGenerate()) {
      Logger.warning('Cannot generate suggestions - conditions not met');
      return;
    }

    try {
      const result = await this.model.generateSuggestions();
      
      if (result.success) {
        this.view.displaySuggestions(result.suggestions);
      } else {
        this.view.showError(result.error);
      }
    } catch (error) {
      Logger.error('Error generating suggestions:', error);
      this.view.showError('Failed to generate suggestions. Please try again.');
    }
  }

  /**
   * Handle retry action
   */
  async handleRetry() {
    this.view.hideError();
    await this.handleGenerateSuggestions();
  }

  /**
   * Setup model state subscription
   * @private
   */
  _setupModelSubscription() {
    this.model.subscribe((event, state) => {
      this._handleModelStateChange(event, state);
    });
  }

  /**
   * Handle model state changes
   * @private
   */
  _handleModelStateChange(event, state) {
    Logger.debug(`Model state changed: ${event}`, state);

    // Always update the UI when state changes
    this.view.updateUI(state);

    // Handle specific events
    switch (event) {
      case 'generationStarted':
        this.view.showLoading();
        break;

      case 'generationCompleted':
        this.view.hideLoading();
        if (state.lastSuggestions.length > 0) {
          this.view.displaySuggestions(state.lastSuggestions);
        }
        break;

      case 'generationFailed':
        this.view.hideLoading();
        this.view.showError('Failed to generate suggestions. Please try again.');
        break;

      case 'contextRefreshed':
        // Context was refreshed, update UI
        break;

      case 'initialized':
        // Model is ready, perform any post-init actions
        break;
    }
  }

  /**
   * Setup view event handlers
   * @private
   */
  _setupViewEvents() {
    // Listen for custom events from view
    document.addEventListener('popup:styleSelected', (e) => {
      this.handleStyleSelection(e.detail.styleId);
    });
  }

  /**
   * Setup DOM event handlers
   * @private
   */
  _setupDOMEvents() {
    // API Key save
    const saveApiKeyBtn = document.getElementById('saveApiKey');
    if (saveApiKeyBtn) {
      saveApiKeyBtn.addEventListener('click', () => {
        this.handleSaveApiKey();
      });
    }

    // API Key input enter key
    const apiKeyInput = document.getElementById('apiKeyInput');
    if (apiKeyInput) {
      apiKeyInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          this.handleSaveApiKey();
        }
      });
    }

    // Refresh context button
    const refreshBtn = document.getElementById('refreshContext');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        this.handleRefreshContext();
      });
    }

    // Generate suggestions button
    const generateBtn = document.getElementById('generateBtn');
    if (generateBtn) {
      generateBtn.addEventListener('click', () => {
        this.handleGenerateSuggestions();
      });
    }

    // Retry button
    const retryBtn = document.getElementById('retryBtn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        this.handleRetry();
      });
    }
  }

  /**
   * Cleanup resources
   */
  cleanup() {
    // Remove event listeners if needed
    // In this case, they're on elements that will be destroyed anyway
    Logger.info('Popup controller cleanup complete');
  }
}
