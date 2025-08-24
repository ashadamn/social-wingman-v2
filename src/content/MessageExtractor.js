/**
 * Message Extraction Service
 * Extracts messages from supported platforms
 */

import { PLATFORMS } from '../shared/constants.js';
import { Logger, DOM, TextUtils } from '../shared/utils.js';

export class MessageExtractor {
  constructor(platformDetector) {
    this.platformDetector = platformDetector;
    this.lastExtractedMessages = [];
  }

  /**
   * Extract messages from the current platform
   * @param {number} limit - Maximum number of messages to extract
   * @returns {Array} Array of message objects
   */
  extractMessages(limit = 5) {
    const platform = this.platformDetector.getCurrentPlatform();
    
    if (!platform) {
      Logger.warning('No platform detected for message extraction');
      return [];
    }

    try {
      switch (platform.id) {
        case PLATFORMS.WHATSAPP:
          return this._extractWhatsAppMessages(platform.config, limit);
        case PLATFORMS.LINKEDIN:
          return this._extractLinkedInMessages(platform.config, limit);
        default:
          Logger.error(`Unsupported platform: ${platform.id}`);
          return [];
      }
    } catch (error) {
      Logger.error('Error extracting messages:', error);
      return [];
    }
  }

  /**
   * Get the last extracted messages (cached)
   * @returns {Array}
   */
  getLastMessages() {
    return this.lastExtractedMessages;
  }

  /**
   * Check if new messages are available since last extraction
   * @returns {boolean}
   */
  hasNewMessages() {
    const currentMessages = this.extractMessages();
    const hasNew = currentMessages.length > this.lastExtractedMessages.length;
    this.lastExtractedMessages = currentMessages;
    return hasNew;
  }

  /**
   * Extract WhatsApp Web messages
   * @private
   */
  _extractWhatsAppMessages(config, limit) {
    Logger.info('Extracting WhatsApp messages...');
    
    const messageContainer = DOM.safeQuerySelector(config.selectors.messageContainer);
    if (!messageContainer) {
      Logger.warning('WhatsApp message container not found');
      return [];
    }

    Logger.success('WhatsApp message container found');

    const messageElements = DOM.safeQuerySelectorAll(
      config.selectors.messageElements, 
      messageContainer
    );
    
    Logger.debug(`Found ${messageElements.length} WhatsApp message elements`);
    
    const messages = [];
    const recentElements = Array.from(messageElements).slice(-limit);
    
    recentElements.forEach((msgElement, index) => {
      try {
        const messageTextEl = DOM.safeQuerySelector(
          config.selectors.messageText, 
          msgElement
        );
        
        const isOutgoing = msgElement.classList.contains('message-out') || 
                          this._checkWhatsAppOutgoing(msgElement);
        
        const text = DOM.safeGetTextContent(messageTextEl);
        
        if (text) {
          const message = {
            text: TextUtils.sanitize(text),
            isOutgoing: !!isOutgoing,
            timestamp: Date.now(),
            platform: PLATFORMS.WHATSAPP,
            index: index
          };
          
          Logger.message(`WhatsApp message ${index}:`, message.text, 'isOutgoing:', message.isOutgoing);
          messages.push(message);
        }
      } catch (error) {
        Logger.error(`Error processing WhatsApp message ${index}:`, error);
      }
    });

    Logger.success(`Extracted ${messages.length} WhatsApp messages`);
    this.lastExtractedMessages = messages;
    return messages;
  }

  /**
   * Extract LinkedIn messages
   * @private
   */
  _extractLinkedInMessages(config, limit) {
    Logger.info('Extracting LinkedIn messages...');
    
    // Find message container using multiple selectors
    const messageContainer = DOM.trySelectors(config.selectors.messageContainers);
    if (!messageContainer) {
      Logger.warning('LinkedIn message container not found');
      return [];
    }

    Logger.success('LinkedIn message container found');

    // Find message elements using multiple selectors
    const messageElements = DOM.trySelectorsAll(
      config.selectors.messageElements, 
      messageContainer
    );
    
    if (messageElements.length === 0) {
      Logger.warning('LinkedIn message elements not found');
      return [];
    }

    Logger.debug(`Found ${messageElements.length} LinkedIn message elements`);
    
    const messages = [];
    const recentElements = Array.from(messageElements).slice(-limit);
    
    recentElements.forEach((msgElement, index) => {
      try {
        // Find message text using multiple selectors
        const messageTextEl = DOM.trySelectors(
          config.selectors.messageText, 
          msgElement
        );
        
        const isOutgoing = this._checkLinkedInOutgoing(msgElement, config);
        const text = DOM.safeGetTextContent(messageTextEl);
        
        if (text) {
          const message = {
            text: TextUtils.sanitize(text),
            isOutgoing: !!isOutgoing,
            timestamp: Date.now(),
            platform: PLATFORMS.LINKEDIN,
            index: index
          };
          
          Logger.message(`LinkedIn message ${index}:`, message.text, 'isOutgoing:', message.isOutgoing);
          messages.push(message);
        }
      } catch (error) {
        Logger.error(`Error processing LinkedIn message ${index}:`, error);
      }
    });

    Logger.success(`Extracted ${messages.length} LinkedIn messages`);
    this.lastExtractedMessages = messages;
    return messages;
  }

  /**
   * Check if WhatsApp message is outgoing
   * @private
   */
  _checkWhatsAppOutgoing(msgElement) {
    try {
      const textElement = DOM.safeQuerySelector('[data-testid="msg-text"]', msgElement);
      const containerElement = textElement?.closest('[data-testid="msg-container"]');
      const prePlainText = containerElement?.getAttribute('data-pre-plain-text');
      return prePlainText?.includes('You:') || false;
    } catch (error) {
      Logger.error('Error checking WhatsApp outgoing status:', error);
      return false;
    }
  }

  /**
   * Check if LinkedIn message is outgoing
   * @private
   */
  _checkLinkedInOutgoing(msgElement, config) {
    try {
      // Check for outgoing indicator classes
      const hasOutgoingClass = config.selectors.outgoingIndicators.some(
        className => msgElement.classList.contains(className)
      );
      
      if (hasOutgoingClass) return true;

      // Check for "other" class (indicates incoming)
      const hasOtherClass = msgElement.classList.contains('msg-s-event-listitem--other');
      if (hasOtherClass) return false;

      // Check for highlight indicators
      const hasHighlight = DOM.safeQuerySelector('.msg-s-message-group--highlight', msgElement);
      if (hasHighlight) return true;

      // Check for data attributes
      const ownMessage = msgElement.closest('[data-own-message="true"]') || 
                        DOM.safeQuerySelector('[data-own-message="true"]', msgElement);
      if (ownMessage) return true;

      // Default to incoming if uncertain
      return false;
    } catch (error) {
      Logger.error('Error checking LinkedIn outgoing status:', error);
      return false;
    }
  }

  /**
   * Get conversation context for AI processing
   * @returns {Object|null}
   */
  getConversationContext() {
    try {
      const messages = this.extractMessages();
      const platform = this.platformDetector.getCurrentPlatform();
      
      if (!messages.length || !platform) {
        return null;
      }

      // Filter recent messages (last 5 minutes)
      const recentMessages = messages.filter(msg => 
        Date.now() - msg.timestamp < 300000
      );

      // Get the last message (any direction) and last incoming message
      const lastMessage = recentMessages[recentMessages.length - 1];
      const lastIncomingMessage = recentMessages
        .filter(msg => !msg.isOutgoing)
        .pop();

      const context = {
        platform: platform.id,
        lastMessage: lastIncomingMessage?.text || lastMessage?.text || '',
        lastMessageDirection: lastMessage ? (lastMessage.isOutgoing ? 'outgoing' : 'incoming') : 'none',
        conversationHistory: recentMessages.map(msg => ({
          text: msg.text,
          isUser: msg.isOutgoing
        })).slice(-3),
        hasActiveConversation: recentMessages.length > 0,
        totalMessages: recentMessages.length,
        timestamp: Date.now()
      };

      Logger.debug('Generated conversation context:', context);
      return context;
    } catch (error) {
      Logger.error('Error getting conversation context:', error);
      return null;
    }
  }
}
