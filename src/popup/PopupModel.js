/**
 * Popup Model - Data and Business Logic
 * Manages state and API communication
 */

import { STORAGE_KEYS, RESPONSE_STYLES, MESSAGES, API_CONFIG } from '../shared/constants.js';
import { Logger, Storage, Validator, ExtensionContext } from '../shared/utils.js';

export class PopupModel {
  constructor() {
    this.state = {
      apiKey: null,
      currentContext: null,
      selectedStyle: RESPONSE_STYLES.FRIENDLY.id,
      isGenerating: false,
      lastSuggestions: [],
      isInitialized: false
    };
    
    this.subscribers = new Set();
  }

  /**
   * Initialize the model
   */
  async initialize() {
    try {
      await this.loadApiKey();
      await this.loadConversationContext();
      this.state.isInitialized = true;
      this._notifySubscribers('initialized');
      Logger.success('Popup model initialized');
    } catch (error) {
      Logger.error('Error initializing popup model:', error);
    }
  }

  /**
   * Subscribe to state changes
   * @param {Function} callback
   */
  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  /**
   * Get current state
   * @returns {Object}
   */
  getState() {
    return { ...this.state };
  }

  /**
   * Load API key from storage
   */
  async loadApiKey() {
    try {
      const result = await Storage.get([STORAGE_KEYS.API_KEY]);
      this.state.apiKey = result[STORAGE_KEYS.API_KEY] || null;
      this._notifySubscribers('apiKeyLoaded');
      Logger.debug('API key loaded:', !!this.state.apiKey);
    } catch (error) {
      Logger.error('Error loading API key:', error);
    }
  }

  /**
   * Save API key to storage
   * @param {string} apiKey
   * @returns {Promise<{success: boolean, message: string}>}
   */
  async saveApiKey(apiKey) {
    try {
      const trimmedKey = apiKey.trim();
      
      if (!trimmedKey) {
        return { success: false, message: MESSAGES.ERRORS.NO_API_KEY };
      }

      if (!Validator.isValidApiKey(trimmedKey)) {
        return { success: false, message: MESSAGES.ERRORS.INVALID_API_KEY };
      }

      await Storage.set({ [STORAGE_KEYS.API_KEY]: trimmedKey });
      this.state.apiKey = trimmedKey;
      this._notifySubscribers('apiKeySaved');
      
      Logger.success('API key saved');
      return { success: true, message: MESSAGES.SUCCESS.API_KEY_SAVED };
    } catch (error) {
      Logger.error('Error saving API key:', error);
      return { success: false, message: 'Failed to save API key' };
    }
  }

  /**
   * Load conversation context
   */
  async loadConversationContext() {
    try {
      Logger.refresh('Loading conversation context...');
      
      // Try to get fresh context from content script
      const freshContext = await this._getFreshContext();
      if (freshContext) {
        this.state.currentContext = freshContext;
        this._notifySubscribers('contextLoaded');
        return;
      }

      // Fallback to stored context
      await this._loadStoredContext();
    } catch (error) {
      Logger.error('Error loading conversation context:', error);
    }
  }

  /**
   * Refresh conversation context
   */
  async refreshContext() {
    Logger.refresh('Manual context refresh requested');
    await this.loadConversationContext();
    this._notifySubscribers('contextRefreshed');
    return this.state.currentContext;
  }

  /**
   * Set selected response style
   * @param {string} styleId
   */
  setSelectedStyle(styleId) {
    if (RESPONSE_STYLES[styleId.toUpperCase()]) {
      this.state.selectedStyle = styleId;
      this._notifySubscribers('styleChanged');
      Logger.debug('Style changed to:', styleId);
    }
  }

  /**
   * Generate AI suggestions
   * @returns {Promise<{success: boolean, suggestions?: Array, error?: string}>}
   */
  async generateSuggestions() {
    if (this.state.isGenerating) {
      return { success: false, error: 'Already generating suggestions' };
    }

    if (!this.state.apiKey) {
      return { success: false, error: MESSAGES.ERRORS.NO_API_KEY };
    }

    if (!this.state.currentContext || !this.state.currentContext.lastMessage) {
      return { success: false, error: MESSAGES.ERRORS.NO_CONTEXT };
    }

    try {
      this.state.isGenerating = true;
      this._notifySubscribers('generationStarted');

      const suggestions = await this._callOpenAI();
      
      this.state.lastSuggestions = suggestions;
      this.state.isGenerating = false;
      this._notifySubscribers('generationCompleted');

      Logger.success('Suggestions generated:', suggestions.length);
      return { success: true, suggestions };

    } catch (error) {
      this.state.isGenerating = false;
      this._notifySubscribers('generationFailed');
      
      Logger.error('Error generating suggestions:', error);
      return { success: false, error: error.message || 'Failed to generate suggestions' };
    }
  }

  /**
   * Check if model is ready to generate suggestions
   * @returns {boolean}
   */
  canGenerate() {
    return !!(this.state.apiKey && 
              this.state.currentContext && 
              this.state.currentContext.lastMessage &&
              !this.state.isGenerating);
  }

  /**
   * Get fresh context from content script
   * @private
   */
  async _getFreshContext() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !this._isSupportedUrl(tab.url)) {
        Logger.debug('Not on supported platform');
        return null;
      }

      return new Promise((resolve) => {
        chrome.tabs.sendMessage(tab.id, { action: 'refreshContext' }, (response) => {
          if (chrome.runtime.lastError) {
            Logger.warning('Content script not ready:', chrome.runtime.lastError.message);
            resolve(null);
            return;
          }

          if (response && response.context) {
            Logger.success('Got fresh context:', response.context);
            resolve(response.context);
          } else {
            resolve(null);
          }
        });
      });
    } catch (error) {
      Logger.error('Error getting fresh context:', error);
      return null;
    }
  }

  /**
   * Load stored context as fallback
   * @private
   */
  async _loadStoredContext() {
    try {
      const result = await Storage.get([STORAGE_KEYS.LAST_CONTEXT]);
      this.state.currentContext = result[STORAGE_KEYS.LAST_CONTEXT] || null;
      this._notifySubscribers('contextLoaded');
      Logger.debug('Using stored context:', this.state.currentContext);
    } catch (error) {
      Logger.error('Error loading stored context:', error);
    }
  }

  /**
   * Check if URL is supported
   * @private
   */
  _isSupportedUrl(url) {
    return url.includes('web.whatsapp.com') || url.includes('linkedin.com');
  }

  /**
   * Call OpenAI API for suggestions
   * @private
   */
  async _callOpenAI() {
    const { platform, lastMessage, conversationHistory } = this.state.currentContext;
    const style = RESPONSE_STYLES[this.state.selectedStyle.toUpperCase()];
    
    const systemPrompt = `You are a social conversation assistant. ${style.prompt}. 
    Platform: ${platform}
    
    Rules:
    - Generate exactly 3 different response suggestions
    - Keep responses concise and natural (max 2 sentences each)
    - Match the tone and context of the conversation
    - Make responses feel authentic and human
    - Avoid overly formal language unless professional style is selected
    - Consider the platform context (WhatsApp is more casual, LinkedIn is more professional)
    
    Return ONLY a JSON array of 3 string responses, nothing else.`;

    const conversationContext = conversationHistory.map(msg => 
      `${msg.isUser ? 'Me' : 'Them'}: ${msg.text}`
    ).join('\n');

    const userPrompt = `Recent conversation context:
${conversationContext}

Latest message to respond to: "${lastMessage}"

Generate 3 ${style.name.toLowerCase()} response suggestions as a JSON array of strings.`;

    const response = await fetch(`${API_CONFIG.OPENAI.BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.state.apiKey}`
      },
      body: JSON.stringify({
        model: API_CONFIG.OPENAI.MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: API_CONFIG.OPENAI.MAX_TOKENS,
        temperature: API_CONFIG.OPENAI.TEMPERATURE
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || `API request failed with status ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content.trim();
    
    try {
      return JSON.parse(content);
    } catch (parseError) {
      // Fallback: try to extract suggestions from non-JSON response
      const lines = content.split('\n').filter(line => line.trim());
      return lines.slice(0, 3).map(line => line.replace(/^\d+\.?\s*/, '').replace(/^[-*]\s*/, ''));
    }
  }

  /**
   * Notify all subscribers of state changes
   * @private
   */
  _notifySubscribers(event) {
    this.subscribers.forEach(callback => {
      try {
        callback(event, this.getState());
      } catch (error) {
        Logger.error('Error in subscriber callback:', error);
      }
    });
  }
}
