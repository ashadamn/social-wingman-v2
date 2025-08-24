/**
 * Constants for Social Wingman Extension
 */

// Platform identifiers
export const PLATFORMS = {
  WHATSAPP: 'whatsapp',
  LINKEDIN: 'linkedin'
};

// Platform configurations
export const PLATFORM_CONFIG = {
  [PLATFORMS.WHATSAPP]: {
    name: 'WhatsApp',
    hostname: 'web.whatsapp.com',
    selectors: {
      messageContainer: '[data-testid="conversation-panel-messages"]',
      messageElements: '[data-testid="msg-container"]',
      messageText: '[data-testid="msg-text"]',
      outgoingMessage: '.message-out'
    },
    styles: {
      indicator: 'whatsapp',
      color: '#25d366'
    }
  },
  [PLATFORMS.LINKEDIN]: {
    name: 'LinkedIn',
    hostname: 'linkedin.com',
    selectors: {
      messageContainers: [
        '.msg-s-message-list__container',
        '.msg-s-event-listitem__container',
        '.msg-conversation-listitem',
        '.messages-conversation',
        '.msg-overlay-conversation-bubble__content',
        '[data-view-name="messages-conversation"]',
        '.msg-s-message-list'
      ],
      messageElements: [
        '.msg-s-event-listitem',
        '.msg-s-message-group',
        '.msg-conversation-listitem__message',
        '.messages-conversation__message',
        '.msg-s-message-list__event',
        '[data-event-urn]'
      ],
      messageText: [
        '.msg-s-event-listitem__body',
        '.msg-s-message-group__messages',
        '.msg-conversation-listitem__message-body',
        '.messages-conversation__message-text',
        '.msg-s-event-listitem__message-body',
        'p', '.t-14', '.t-black--light'
      ],
      outgoingIndicators: [
        'msg-s-event-listitem--self',
        'msg-s-message-group--highlight'
      ]
    },
    styles: {
      indicator: 'linkedin',
      color: '#0a66c2'
    }
  }
};

// Response styles for AI generation
export const RESPONSE_STYLES = {
  FRIENDLY: {
    id: 'friendly',
    name: 'Friendly',
    emoji: '😊',
    prompt: 'Generate friendly, warm, and approachable responses'
  },
  PROFESSIONAL: {
    id: 'professional',
    name: 'Professional',
    emoji: '💼',
    prompt: 'Generate professional, courteous, and business-appropriate responses'
  },
  WITTY: {
    id: 'witty',
    name: 'Witty',
    emoji: '😄',
    prompt: 'Generate clever, humorous, and witty responses that are lighthearted'
  },
  FLIRTY: {
    id: 'flirty',
    name: 'Flirty',
    emoji: '😉',
    prompt: 'Generate charming, playful, and subtly flirty responses (keep it tasteful)'
  }
};

// Storage keys
export const STORAGE_KEYS = {
  API_KEY: 'openaiApiKey',
  LAST_CONTEXT: 'lastConversationContext',
  LAST_UPDATE: 'lastContextUpdate',
  EXTENSION_ENABLED: 'extensionEnabled',
  USER_PREFERENCES: 'userPreferences'
};

// API configuration
export const API_CONFIG = {
  OPENAI: {
    BASE_URL: 'https://api.openai.com/v1',
    MODEL: 'gpt-3.5-turbo',
    MAX_TOKENS: 300,
    TEMPERATURE: 0.8
  }
};

// Timing constants
export const TIMING = {
  RETRY_DELAY: 2000,
  MAX_RETRY_ATTEMPTS: 5,
  CONTEXT_UPDATE_INTERVAL: 5000,
  CONTEXT_MAX_AGE: 600000, // 10 minutes
  CONTEXT_CLEANUP_AGE: 3600000, // 1 hour
  AUTO_REFRESH_DELAY: 1000,
  MUTATION_DEBOUNCE: 1000
};

// Messages and text
export const MESSAGES = {
  ERRORS: {
    NO_API_KEY: 'Please set your OpenAI API key first',
    INVALID_API_KEY: 'Invalid API key format',
    NO_CONTEXT: 'No conversation context found. Please ensure you have an active chat.',
    EXTENSION_CONTEXT_INVALID: 'Extension context invalidated',
    API_REQUEST_FAILED: 'API request failed',
    PLATFORM_NOT_SUPPORTED: 'Platform not supported'
  },
  SUCCESS: {
    API_KEY_SAVED: 'API key saved successfully!',
    CONTEXT_REFRESHED: 'Context refreshed!',
    COPIED_TO_CLIPBOARD: 'Copied to clipboard!'
  },
  INFO: {
    NO_MESSAGES: 'No recent messages found. Make sure you have an active conversation.',
    PLATFORM_CONNECTED: 'Connected to {platform} but no recent messages found. Try refreshing or switching to an active conversation.',
    GENERATING: 'Generating witty responses...'
  }
};

// Logging configuration
export const LOG_CONFIG = {
  PREFIX: 'Social Wingman:',
  LEVELS: {
    ERROR: '❌',
    SUCCESS: '✅',
    INFO: '🔍',
    DEBUG: '🔧',
    WARNING: '⚠️',
    REFRESH: '🔄',
    MESSAGE: '📝',
    SEND: '📤'
  }
};

// Export default configuration
export const CONFIG = {
  PLATFORMS,
  PLATFORM_CONFIG,
  RESPONSE_STYLES,
  STORAGE_KEYS,
  API_CONFIG,
  TIMING,
  MESSAGES,
  LOG_CONFIG
};
