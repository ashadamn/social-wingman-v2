/**
 * Popup View - UI Management and DOM Manipulation
 * Handles all user interface updates and interactions
 */

import { RESPONSE_STYLES, MESSAGES } from '../shared/constants.js';
import { Logger, TextUtils } from '../shared/utils.js';

export class PopupView {
  constructor() {
    this.elements = {};
    this.isInitialized = false;
  }

  /**
   * Initialize the view
   */
  initialize() {
    try {
      this._cacheElements();
      this._setupEventDelegation();
      this.isInitialized = true;
      Logger.success('Popup view initialized');
    } catch (error) {
      Logger.error('Error initializing popup view:', error);
    }
  }

  /**
   * Update the entire UI based on state
   * @param {Object} state
   */
  updateUI(state) {
    if (!this.isInitialized) return;

    try {
      this._updateApiSection(state);
      this._updateMainContent(state);
      this._updatePlatformIndicator(state);
      this._updateContextDisplay(state);
      this._updateStyleButtons(state);
      this._updateGenerateButton(state);
    } catch (error) {
      Logger.error('Error updating UI:', error);
    }
  }

  /**
   * Show loading state
   */
  showLoading() {
    this._show(this.elements.loadingState);
    this._hide(this.elements.suggestionsSection);
    this._hide(this.elements.errorState);
  }

  /**
   * Hide loading state
   */
  hideLoading() {
    this._hide(this.elements.loadingState);
  }

  /**
   * Display suggestions
   * @param {Array} suggestions
   */
  displaySuggestions(suggestions) {
    try {
      this.hideLoading();
      this._hide(this.elements.errorState);
      
      this.elements.suggestionsContainer.innerHTML = '';
      
      suggestions.forEach((suggestion, index) => {
        const card = this._createSuggestionCard(suggestion, index);
        this.elements.suggestionsContainer.appendChild(card);
      });
      
      this._show(this.elements.suggestionsSection);
      Logger.debug('Suggestions displayed');
    } catch (error) {
      Logger.error('Error displaying suggestions:', error);
    }
  }

  /**
   * Show error state
   * @param {string} message
   */
  showError(message) {
    this.hideLoading();
    this.elements.errorMessage.textContent = message;
    this._show(this.elements.errorState);
    this._hide(this.elements.suggestionsSection);
  }

  /**
   * Hide error state
   */
  hideError() {
    this._hide(this.elements.errorState);
  }

  /**
   * Show toast notification
   * @param {string} message
   * @param {string} type
   */
  showToast(message, type = 'success') {
    try {
      const toast = this.elements.toast;
      const toastMessage = toast.querySelector('.toast-message');
      
      toastMessage.textContent = message;
      toast.className = `toast ${type}`;
      toast.classList.add('show');
      
      setTimeout(() => {
        toast.classList.remove('show');
      }, 3000);
    } catch (error) {
      Logger.error('Error showing toast:', error);
    }
  }

  /**
   * Add event listener with delegation
   * @param {string} selector
   * @param {string} event
   * @param {Function} handler
   */
  on(selector, event, handler) {
    document.addEventListener(event, (e) => {
      if (e.target.matches(selector) || e.target.closest(selector)) {
        handler(e);
      }
    });
  }

  /**
   * Get form values
   * @returns {Object}
   */
  getFormValues() {
    return {
      apiKey: this.elements.apiKeyInput?.value?.trim() || '',
      selectedStyle: document.querySelector('.style-btn.active')?.dataset?.style || 'friendly'
    };
  }

  /**
   * Cache DOM elements
   * @private
   */
  _cacheElements() {
    this.elements = {
      // API Section
      apiSection: document.getElementById('apiSection'),
      apiKeyInput: document.getElementById('apiKeyInput'),
      saveApiKeyBtn: document.getElementById('saveApiKey'),
      
      // Main Content
      mainContent: document.getElementById('mainContent'),
      
      // Platform Indicator
      platformIndicator: document.getElementById('platformIndicator'),
      platformName: document.getElementById('platformName'),
      
      // Context Display
      lastMessageText: document.getElementById('lastMessageText'),
      refreshContextBtn: document.getElementById('refreshContext'),
      
      // Style Selection
      styleButtons: document.querySelectorAll('.style-btn'),
      
      // Generate Section
      generateBtn: document.getElementById('generateBtn'),
      
      // States
      loadingState: document.getElementById('loadingState'),
      suggestionsSection: document.getElementById('suggestionsSection'),
      suggestionsContainer: document.getElementById('suggestionsContainer'),
      errorState: document.getElementById('errorState'),
      errorMessage: document.getElementById('errorMessage'),
      retryBtn: document.getElementById('retryBtn'),
      
      // Toast
      toast: document.getElementById('toast')
    };

    // Validate required elements
    const requiredElements = [
      'apiSection', 'mainContent', 'platformName', 'lastMessageText',
      'generateBtn', 'loadingState', 'suggestionsSection', 'errorState'
    ];

    for (const elementId of requiredElements) {
      if (!this.elements[elementId]) {
        throw new Error(`Required element not found: ${elementId}`);
      }
    }
  }

  /**
   * Setup event delegation
   * @private
   */
  _setupEventDelegation() {
    // Style button selection
    this.on('.style-btn', 'click', (e) => {
      const styleId = e.target.dataset.style;
      this._selectStyleButton(styleId);
      this._emit('styleSelected', { styleId });
    });

    // Copy button clicks
    this.on('.copy-btn', 'click', (e) => {
      const text = e.target.dataset.text;
      this._copyToClipboard(text, e.target);
    });
  }

  /**
   * Update API section visibility
   * @private
   */
  _updateApiSection(state) {
    if (state.apiKey) {
      this._hide(this.elements.apiSection);
      this._show(this.elements.mainContent);
    } else {
      this._show(this.elements.apiSection);
      this._hide(this.elements.mainContent);
    }
  }

  /**
   * Update main content based on state
   * @private
   */
  _updateMainContent(state) {
    if (!state.apiKey) return;
    
    // Update loading states
    if (state.isGenerating) {
      this.showLoading();
    } else {
      this.hideLoading();
    }
  }

  /**
   * Update platform indicator
   * @private
   */
  _updatePlatformIndicator(state) {
    const indicator = this.elements.platformIndicator;
    const nameElement = this.elements.platformName;
    
    if (state.currentContext && state.currentContext.platform) {
      const platform = state.currentContext.platform;
      const platformName = platform === 'whatsapp' ? 'WhatsApp' : 'LinkedIn';
      
      nameElement.textContent = platformName;
      indicator.className = `platform-indicator ${platform}`;
    } else {
      nameElement.textContent = 'No platform detected';
      indicator.className = 'platform-indicator';
    }
  }

  /**
   * Update context display
   * @private
   */
  _updateContextDisplay(state) {
    const messageElement = this.elements.lastMessageText;
    
    Logger.refresh('Updating context display with:', state.currentContext);
    
    if (state.currentContext && state.currentContext.lastMessage) {
      messageElement.textContent = state.currentContext.lastMessage;
      messageElement.style.fontStyle = 'normal';
      messageElement.style.color = '#374151';
    } else if (state.currentContext && state.currentContext.platform) {
      const platformName = state.currentContext.platform === 'whatsapp' ? 'WhatsApp' : 'LinkedIn';
      messageElement.textContent = TextUtils.interpolate(
        MESSAGES.INFO.PLATFORM_CONNECTED, 
        { platform: platformName }
      );
      messageElement.style.fontStyle = 'italic';
      messageElement.style.color = '#6b7280';
    } else {
      messageElement.textContent = MESSAGES.INFO.NO_MESSAGES;
      messageElement.style.fontStyle = 'italic';
      messageElement.style.color = '#6b7280';
    }
  }

  /**
   * Update style buttons
   * @private
   */
  _updateStyleButtons(state) {
    this.elements.styleButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.style === state.selectedStyle);
    });
  }

  /**
   * Update generate button state
   * @private
   */
  _updateGenerateButton(state) {
    const btn = this.elements.generateBtn;
    btn.disabled = !state.apiKey || 
                   !state.currentContext || 
                   !state.currentContext.lastMessage || 
                   state.isGenerating;
  }

  /**
   * Create suggestion card element
   * @private
   */
  _createSuggestionCard(suggestion, index) {
    const card = document.createElement('div');
    card.className = 'suggestion-card';
    
    card.innerHTML = `
      <div class="suggestion-text">${TextUtils.sanitize(suggestion)}</div>
      <button class="copy-btn" data-text="${suggestion.replace(/"/g, '&quot;')}">
        Copy
      </button>
    `;
    
    return card;
  }

  /**
   * Select style button
   * @private
   */
  _selectStyleButton(styleId) {
    this.elements.styleButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.style === styleId);
    });
  }

  /**
   * Copy text to clipboard
   * @private
   */
  async _copyToClipboard(text, button) {
    try {
      await navigator.clipboard.writeText(text);
      
      // Visual feedback
      const originalText = button.textContent;
      button.textContent = 'Copied!';
      button.classList.add('copied');
      
      setTimeout(() => {
        button.textContent = originalText;
        button.classList.remove('copied');
      }, 2000);
      
      this.showToast(MESSAGES.SUCCESS.COPIED_TO_CLIPBOARD);
    } catch (error) {
      Logger.error('Failed to copy text:', error);
      this.showToast('Failed to copy text', 'error');
    }
  }

  /**
   * Show element
   * @private
   */
  _show(element) {
    if (element) {
      element.style.display = 'block';
    }
  }

  /**
   * Hide element
   * @private
   */
  _hide(element) {
    if (element) {
      element.style.display = 'none';
    }
  }

  /**
   * Emit custom event
   * @private
   */
  _emit(eventName, data) {
    document.dispatchEvent(new CustomEvent(`popup:${eventName}`, { detail: data }));
  }
}
