// Social Wingman Popup JavaScript

class SocialWingmanPopup {
  constructor() {
    this.currentStyle = 'friendly';
    this.apiKey = null;
    this.currentContext = null;
    this.isGenerating = false;
    
    this.init();
  }

  async init() {
    await this.loadApiKey();
    await this.loadConversationContext();
    this.setupEventListeners();
    this.updateUI();
    
    // Auto-refresh context after a short delay to ensure we get the latest
    setTimeout(() => {
      this.refreshConversationContext();
    }, 1000);
  }

  async loadApiKey() {
    const result = await chrome.storage.local.get(['openaiApiKey']);
    this.apiKey = result.openaiApiKey;
  }

  async loadConversationContext() {
    try {
      console.log('🔄 Social Wingman: Loading conversation context...');
      
      // Try to get fresh context from content script first
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab && (tab.url.includes('web.whatsapp.com') || tab.url.includes('linkedin.com'))) {
        console.log('🔄 Social Wingman: Requesting fresh context from content script...');
        
        chrome.tabs.sendMessage(tab.id, { action: 'refreshContext' }, (response) => {
          if (chrome.runtime.lastError) {
            console.log('Content script not ready, using stored context:', chrome.runtime.lastError.message);
            this.loadStoredContext();
            return;
          }
          
          if (response && response.context) {
            console.log('✅ Social Wingman: Got fresh context:', response.context);
            this.currentContext = response.context;
            this.updateContextDisplay();
            this.updatePlatformIndicator();
          } else if (response && response.error) {
            console.log('❌ Social Wingman: Content script error:', response.error);
            this.loadStoredContext();
          } else {
            this.loadStoredContext();
          }
        });
      } else {
        console.log('🔄 Social Wingman: Not on supported platform, using stored context');
        this.loadStoredContext();
      }
    } catch (error) {
      console.log('Error loading conversation context:', error);
      this.loadStoredContext();
    }
  }

  async loadStoredContext() {
    try {
      const result = await chrome.storage.local.get(['lastConversationContext']);
      this.currentContext = result.lastConversationContext;
      console.log('📋 Social Wingman: Using stored context:', this.currentContext);
      this.updateContextDisplay();
      this.updatePlatformIndicator();
    } catch (error) {
      console.log('Error loading stored context:', error);
    }
  }

  async refreshConversationContext() {
    console.log('🔄 Social Wingman: Manual refresh requested');
    await this.loadConversationContext();
    this.showToast('Context refreshed!');
  }

  setupEventListeners() {
    // API Key management
    document.getElementById('saveApiKey').addEventListener('click', () => {
      this.saveApiKey();
    });

    document.getElementById('apiKeyInput').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.saveApiKey();
      }
    });

    // Style selection
    document.querySelectorAll('.style-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.selectStyle(e.target.dataset.style);
      });
    });

    // Generate suggestions
    document.getElementById('generateBtn').addEventListener('click', () => {
      this.generateSuggestions();
    });

    // Retry button
    document.getElementById('retryBtn').addEventListener('click', () => {
      this.generateSuggestions();
    });

    // Refresh context button
    document.getElementById('refreshContext').addEventListener('click', () => {
      this.refreshConversationContext();
    });
  }

  async saveApiKey() {
    const apiKeyInput = document.getElementById('apiKeyInput');
    const apiKey = apiKeyInput.value.trim();
    
    if (!apiKey) {
      this.showToast('Please enter an API key', 'error');
      return;
    }

    if (!apiKey.startsWith('sk-')) {
      this.showToast('Invalid API key format', 'error');
      return;
    }

    await chrome.storage.local.set({ openaiApiKey: apiKey });
    this.apiKey = apiKey;
    apiKeyInput.value = '';
    this.showToast('API key saved successfully!');
    this.updateUI();
  }

  selectStyle(style) {
    this.currentStyle = style;
    document.querySelectorAll('.style-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    document.querySelector(`[data-style="${style}"]`).classList.add('active');
  }

  updateUI() {
    const apiSection = document.getElementById('apiSection');
    const mainContent = document.getElementById('mainContent');
    
    if (this.apiKey) {
      apiSection.style.display = 'none';
      mainContent.style.display = 'block';
      this.updatePlatformIndicator();
      this.updateContextDisplay();
    } else {
      apiSection.style.display = 'block';
      mainContent.style.display = 'none';
    }
  }

  updatePlatformIndicator() {
    const indicator = document.getElementById('platformIndicator');
    const platformName = document.getElementById('platformName');
    
    if (this.currentContext && this.currentContext.platform) {
      const platform = this.currentContext.platform;
      platformName.textContent = platform === 'whatsapp' ? 'WhatsApp' : 'LinkedIn';
      indicator.className = `platform-indicator ${platform}`;
    } else {
      platformName.textContent = 'No platform detected';
      indicator.className = 'platform-indicator';
    }
  }

  updateContextDisplay() {
    const messagePreview = document.getElementById('lastMessageText');
    
    console.log('🔄 Social Wingman: Updating context display with:', this.currentContext);
    
    if (this.currentContext && this.currentContext.lastMessage) {
      messagePreview.textContent = this.currentContext.lastMessage;
      messagePreview.style.fontStyle = 'normal';
      messagePreview.style.color = '#374151';
    } else if (this.currentContext && this.currentContext.platform) {
      messagePreview.textContent = `Connected to ${this.currentContext.platform} but no recent messages found. Try refreshing or switching to an active conversation.`;
      messagePreview.style.fontStyle = 'italic';
      messagePreview.style.color = '#6b7280';
    } else {
      messagePreview.textContent = 'No recent messages found. Make sure you have an active conversation.';
      messagePreview.style.fontStyle = 'italic';
      messagePreview.style.color = '#6b7280';
    }
  }

  async generateSuggestions() {
    if (this.isGenerating) return;
    
    if (!this.apiKey) {
      this.showToast('Please set your OpenAI API key first', 'error');
      return;
    }

    if (!this.currentContext || !this.currentContext.lastMessage) {
      this.showToast('No conversation context found. Please ensure you have an active chat.', 'error');
      return;
    }

    this.isGenerating = true;
    this.showLoading();
    
    try {
      const suggestions = await this.callOpenAI();
      this.displaySuggestions(suggestions);
    } catch (error) {
      console.error('Error generating suggestions:', error);
      this.showError(error.message || 'Failed to generate suggestions. Please try again.');
    } finally {
      this.isGenerating = false;
    }
  }

  async callOpenAI() {
    const { platform, lastMessage, conversationHistory } = this.currentContext;
    
    const stylePrompts = {
      friendly: 'Generate friendly, warm, and approachable responses',
      professional: 'Generate professional, courteous, and business-appropriate responses',
      witty: 'Generate clever, humorous, and witty responses that are lighthearted',
      flirty: 'Generate charming, playful, and subtly flirty responses (keep it tasteful)'
    };

    const systemPrompt = `You are a social conversation assistant. ${stylePrompts[this.currentStyle]}. 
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

Generate 3 ${this.currentStyle} response suggestions as a JSON array of strings.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: 300,
        temperature: 0.8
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

  displaySuggestions(suggestions) {
    this.hideLoading();
    this.hideError();
    
    const container = document.getElementById('suggestionsContainer');
    const section = document.getElementById('suggestionsSection');
    
    container.innerHTML = '';
    
    suggestions.forEach((suggestion, index) => {
      const card = document.createElement('div');
      card.className = 'suggestion-card';
      
      card.innerHTML = `
        <div class="suggestion-text">${suggestion}</div>
        <button class="copy-btn" data-text="${suggestion.replace(/"/g, '&quot;')}">
          Copy
        </button>
      `;
      
      container.appendChild(card);
    });
    
    // Add copy event listeners
    container.querySelectorAll('.copy-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.copyToClipboard(e.target.dataset.text, e.target);
      });
    });
    
    section.style.display = 'block';
  }

  async copyToClipboard(text, button) {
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
      
      this.showToast('Copied to clipboard!');
    } catch (error) {
      console.error('Failed to copy text: ', error);
      this.showToast('Failed to copy text', 'error');
    }
  }

  showLoading() {
    document.getElementById('loadingState').style.display = 'block';
    document.getElementById('suggestionsSection').style.display = 'none';
    document.getElementById('errorState').style.display = 'none';
  }

  hideLoading() {
    document.getElementById('loadingState').style.display = 'none';
  }

  showError(message) {
    this.hideLoading();
    document.getElementById('errorMessage').textContent = message;
    document.getElementById('errorState').style.display = 'block';
    document.getElementById('suggestionsSection').style.display = 'none';
  }

  hideError() {
    document.getElementById('errorState').style.display = 'none';
  }

  showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = toast.querySelector('.toast-message');
    
    toastMessage.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.add('show');
    
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }
}

// Initialize the popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new SocialWingmanPopup();
});
