// Content script for Social Wingman
// Reads messages from WhatsApp Web and LinkedIn

// Check if extension context is valid
function isExtensionContextValid() {
  try {
    return chrome.runtime && chrome.runtime.id;
  } catch (error) {
    return false;
  }
}

// Safe Chrome API wrapper
function safeChromeCall(fn, fallback = null) {
  try {
    if (!isExtensionContextValid()) {
      console.log('🚫 Social Wingman: Extension context invalid, skipping Chrome API call');
      return fallback;
    }
    return fn();
  } catch (error) {
    console.log('🚫 Social Wingman: Chrome API error:', error);
    return fallback;
  }
}

class MessageReader {
  constructor() {
    this.platform = this.detectPlatform();
    this.lastMessages = [];
    this.isMonitoring = false;
  }

  detectPlatform() {
    const hostname = window.location.hostname;
    const pathname = window.location.pathname;
    const url = window.location.href;
    
    console.log('🔍 Social Wingman: Detecting platform for:', url);
    console.log('🔍 Social Wingman: Hostname:', hostname);
    console.log('🔍 Social Wingman: Pathname:', pathname);
    
    if (hostname.includes('web.whatsapp.com')) {
      console.log('✅ Social Wingman: Platform detected - WhatsApp');
      return 'whatsapp';
    } else if (hostname.includes('linkedin.com')) {
      console.log('🔍 Social Wingman: LinkedIn domain detected, checking for messaging...');
      
      const messagingChecks = {
        'pathname includes /messaging/': pathname.includes('/messaging/'),
        'url includes /messaging/': url.includes('/messaging/'),
        '[data-view-name="messages"]': !!document.querySelector('[data-view-name="messages"]'),
        '.msg-overlay-bubble-header': !!document.querySelector('.msg-overlay-bubble-header'),
        '.msg-s-message-list': !!document.querySelector('.msg-s-message-list'),
        '.msg-s-message-list__container': !!document.querySelector('.msg-s-message-list__container'),
        'messaging in URL': url.toLowerCase().includes('messaging')
      };
      
      console.log('🔍 Social Wingman: LinkedIn messaging checks:', messagingChecks);
      
      const isMessaging = Object.values(messagingChecks).some(check => check);
      
      if (isMessaging) {
        console.log('✅ Social Wingman: Platform detected - LinkedIn');
        return 'linkedin';
      } else {
        console.log('❌ Social Wingman: LinkedIn detected but not in messaging');
        return null;
      }
    }
    
    console.log('❌ Social Wingman: No supported platform detected');
    return null;
  }

  // WhatsApp Web message selectors and extraction
  extractWhatsAppMessages() {
    try {
      console.log('🔍 Social Wingman: Extracting WhatsApp messages...');
      
      // WhatsApp Web message container
      const messageContainer = document.querySelector('[data-testid="conversation-panel-messages"]');
      if (!messageContainer) {
        console.log('❌ Social Wingman: WhatsApp message container not found');
        return [];
      }

      console.log('✅ Social Wingman: WhatsApp message container found');

      // Get recent messages (last 5)
      const messageElements = messageContainer.querySelectorAll('[data-testid="msg-container"]');
      console.log(`🔍 Social Wingman: Found ${messageElements.length} WhatsApp message elements`);
      
      const messages = [];
      
      // Get last 5 messages
      const recentMessages = Array.from(messageElements).slice(-5);
      
      recentMessages.forEach((msgElement, index) => {
        const messageText = msgElement.querySelector('[data-testid="msg-text"]');
        const isOutgoing = msgElement.classList.contains('message-out') || 
                          msgElement.querySelector('[data-testid="msg-text"]')?.closest('[data-testid="msg-container"]')?.getAttribute('data-pre-plain-text')?.includes('You:');
        
        if (messageText && messageText.textContent.trim()) {
          const text = messageText.textContent.trim();
          console.log(`📝 Social Wingman: WhatsApp message ${index}:`, text, 'isOutgoing:', isOutgoing);
          messages.push({
            text: text,
            isOutgoing: isOutgoing,
            timestamp: Date.now()
          });
        }
      });

      console.log(`✅ Social Wingman: Extracted ${messages.length} WhatsApp messages`);
      return messages;
    } catch (error) {
      console.log('❌ Social Wingman: Error extracting WhatsApp messages:', error);
      return [];
    }
  }

  // LinkedIn message extraction
  extractLinkedInMessages() {
    try {
      // Multiple selectors for LinkedIn messaging (they change frequently)
      const possibleContainers = [
        '.msg-s-message-list__container',
        '.msg-s-event-listitem__container',
        '.msg-conversation-listitem',
        '.messages-conversation',
        '.msg-overlay-conversation-bubble__content',
        '[data-view-name="messages-conversation"]',
        '.msg-s-message-list'
      ];
      
      let messageContainer = null;
      for (const selector of possibleContainers) {
        messageContainer = document.querySelector(selector);
        if (messageContainer) break;
      }
      
      if (!messageContainer) {
        console.log('LinkedIn: No message container found');
        return [];
      }

      // Multiple selectors for individual messages
      const possibleMessageSelectors = [
        '.msg-s-event-listitem',
        '.msg-s-message-group',
        '.msg-conversation-listitem__message',
        '.messages-conversation__message',
        '.msg-s-message-list__event',
        '[data-event-urn]'
      ];
      
      let messageElements = [];
      for (const selector of possibleMessageSelectors) {
        messageElements = messageContainer.querySelectorAll(selector);
        if (messageElements.length > 0) break;
      }
      
      if (messageElements.length === 0) {
        console.log('LinkedIn: No message elements found');
        return [];
      }

      const messages = [];
      
      // Get last 5 messages
      const recentMessages = Array.from(messageElements).slice(-5);
      
      recentMessages.forEach((msgElement, index) => {
        // Multiple selectors for message text
        const possibleTextSelectors = [
          '.msg-s-event-listitem__body',
          '.msg-s-message-group__messages',
          '.msg-conversation-listitem__message-body',
          '.messages-conversation__message-text',
          '.msg-s-event-listitem__message-body',
          'p', '.t-14', '.t-black--light'
        ];
        
        let messageText = null;
        for (const selector of possibleTextSelectors) {
          messageText = msgElement.querySelector(selector);
          if (messageText && messageText.textContent.trim()) break;
        }
        
        // Check if message is outgoing (sent by current user)
        const isOutgoing = msgElement.classList.contains('msg-s-event-listitem--other') === false ||
                          msgElement.classList.contains('msg-s-event-listitem--self') ||
                          msgElement.querySelector('.msg-s-message-group--highlight') ||
                          msgElement.closest('[data-own-message="true"]') ||
                          msgElement.querySelector('[data-own-message="true"]');

        if (messageText && messageText.textContent.trim()) {
          const text = messageText.textContent.trim();
          console.log(`LinkedIn message ${index}:`, text, 'isOutgoing:', isOutgoing);
          messages.push({
            text: text,
            isOutgoing: !!isOutgoing,
            timestamp: Date.now()
          });
        }
      });

      console.log(`LinkedIn: Found ${messages.length} messages`);
      return messages;
    } catch (error) {
      console.log('Error extracting LinkedIn messages:', error);
      return [];
    }
  }

  // Generic message extraction based on platform
  extractMessages() {
    if (this.platform === 'whatsapp') {
      return this.extractWhatsAppMessages();
    } else if (this.platform === 'linkedin') {
      return this.extractLinkedInMessages();
    }
    return [];
  }

  // Get conversation context for AI
  getConversationContext() {
    const messages = this.extractMessages();
    if (messages.length === 0) return null;

    // Filter out very old messages and get context
    const recentMessages = messages.filter(msg => 
      Date.now() - msg.timestamp < 300000 // Last 5 minutes
    );

    const lastIncomingMessage = recentMessages
      .filter(msg => !msg.isOutgoing)
      .pop();

    return {
      platform: this.platform,
      lastMessage: lastIncomingMessage?.text || '',
      conversationHistory: recentMessages.map(msg => ({
        text: msg.text,
        isUser: msg.isOutgoing
      })).slice(-3), // Last 3 messages for context
      hasActiveConversation: recentMessages.length > 0
    };
  }

  // Start monitoring for new messages
  startMonitoring() {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    
    // Store initial messages
    this.lastMessages = this.extractMessages();
    
    // Set up mutation observer to detect new messages and chat changes
    const observer = new MutationObserver((mutations) => {
      let shouldUpdate = false;
      
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          // Check if new messages or conversation changes occurred
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              // LinkedIn: Check for message-related elements
              if (node.classList && (
                node.classList.contains('msg-s-event-listitem') ||
                node.classList.contains('msg-s-message-group') ||
                node.querySelector('.msg-s-event-listitem') ||
                node.querySelector('.msg-s-message-group')
              )) {
                shouldUpdate = true;
                break;
              }
              
              // WhatsApp: Check for message elements
              if (node.getAttribute && (
                node.getAttribute('data-testid') === 'msg-container' ||
                node.querySelector('[data-testid="msg-container"]')
              )) {
                shouldUpdate = true;
                break;
              }
            }
          }
        }
      });
      
      if (shouldUpdate) {
        console.log('🔄 Social Wingman: Detected conversation change, updating context...');
        // Debounce updates to avoid too many calls
        clearTimeout(this.updateTimeout);
        this.updateTimeout = setTimeout(() => {
          const currentMessages = this.extractMessages();
          this.lastMessages = currentMessages;
          const context = this.getConversationContext();
          console.log('📋 Social Wingman: Updated context:', context);
          safeChromeCall(() => {
            chrome.storage.local.set({
              lastConversationContext: context
            });
          });
        }, 1000);
      }
    });

    // Observe the document for changes
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }
}

// Initialize the message reader with retry logic
let messageReader = new MessageReader();

function initializeWithRetry(attempts = 0) {
  const maxAttempts = 5;
  
  console.log(`🚀 Social Wingman: Initialization attempt ${attempts + 1}/${maxAttempts}`);
  
  if (attempts < maxAttempts) {
    messageReader = new MessageReader();
    
    if (messageReader.platform) {
      console.log('✅ Social Wingman: Platform detected, starting monitoring...');
      messageReader.startMonitoring();
      
      // Store initial context
      const context = messageReader.getConversationContext();
      console.log('📋 Social Wingman: Initial context:', context);
      safeChromeCall(() => {
        chrome.storage.local.set({
          lastConversationContext: context
        });
      });
    } else {
      console.log(`⏳ Social Wingman: Platform not detected, retrying in 2 seconds... (attempt ${attempts + 1}/${maxAttempts})`);
      setTimeout(() => initializeWithRetry(attempts + 1), 2000);
    }
  } else {
    console.log('❌ Social Wingman: Max attempts reached, could not detect platform');
  }
}

// Start initialization only if extension context is valid
if (isExtensionContextValid()) {
  initializeWithRetry();
} else {
  console.log('🚫 Social Wingman: Extension context invalid, skipping initialization');
}

// Listen for messages from popup (only if context is valid)
if (isExtensionContextValid()) {
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    try {
      if (!isExtensionContextValid()) {
        sendResponse({ error: 'Extension context invalidated' });
        return true;
      }
      
      if (request.action === 'getConversationContext') {
        const context = messageReader.getConversationContext();
        console.log('📤 Social Wingman: Sending context to popup:', context);
        sendResponse({ context });
      } else if (request.action === 'refreshContext') {
        // Force refresh the context
        const context = messageReader.getConversationContext();
        console.log('🔄 Social Wingman: Refreshing context:', context);
        safeChromeCall(() => {
          chrome.storage.local.set({
            lastConversationContext: context
          });
        });
        sendResponse({ success: true, context });
      }
    } catch (error) {
      console.log('❌ Social Wingman: Extension context error:', error);
      sendResponse({ error: 'Extension context invalidated' });
    }
    return true;
  });
}

// Periodically update conversation context
const updateInterval = setInterval(() => {
  if (messageReader && messageReader.platform && isExtensionContextValid()) {
    const context = messageReader.getConversationContext();
    safeChromeCall(() => {
      chrome.storage.local.set({
        lastConversationContext: context
      });
    });
  } else if (!isExtensionContextValid()) {
    // Clear interval if extension context is invalid
    clearInterval(updateInterval);
    console.log('🚫 Social Wingman: Extension context invalid, clearing update interval');
  }
}, 5000); // Update every 5 seconds

// Add cleanup on page unload
window.addEventListener('beforeunload', () => {
  if (updateInterval) {
    clearInterval(updateInterval);
  }
});
