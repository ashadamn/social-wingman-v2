// Content script for Social Wingman
// Reads messages from WhatsApp Web and LinkedIn

(() => {
  'use strict';
  
  // Global error handler to prevent uncaught errors
  window.addEventListener('error', (event) => {
    if (event.message && event.message.includes('Extension context invalidated')) {
      event.preventDefault();
      console.log('🚫 Social Wingman: Extension context error caught and handled');
      return true;
    }
  });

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
        return fallback;
      }
      return fn();
    } catch (error) {
      console.log('🚫 Social Wingman: Chrome API error:', error.message);
      return fallback;
    }
  }

  // Early exit if extension context is invalid
  if (!isExtensionContextValid()) {
    console.log('🚫 Social Wingman: Extension context invalid, aborting script');
    return;
  }

  class MessageReader {
    constructor() {
      try {
        this.platform = this.detectPlatform();
        this.lastMessages = [];
        this.isMonitoring = false;
        this.updateTimeout = null;
      } catch (error) {
        console.log('❌ Social Wingman: Constructor error:', error);
      }
    }

    detectPlatform() {
      try {
        const hostname = window.location.hostname;
        const pathname = window.location.pathname;
        const url = window.location.href;
        
        console.log('🔍 Social Wingman: Detecting platform for:', url);
        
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
      } catch (error) {
        console.log('❌ Social Wingman: Platform detection error:', error);
        return null;
      }
    }

    // WhatsApp Web message selectors and extraction
    extractWhatsAppMessages() {
      try {
        console.log('🔍 Social Wingman: Extracting WhatsApp messages...');
        
        const messageContainer = document.querySelector('[data-testid="conversation-panel-messages"]');
        if (!messageContainer) {
          console.log('❌ Social Wingman: WhatsApp message container not found');
          return [];
        }

        console.log('✅ Social Wingman: WhatsApp message container found');

        const messageElements = messageContainer.querySelectorAll('[data-testid="msg-container"]');
        console.log(`🔍 Social Wingman: Found ${messageElements.length} WhatsApp message elements`);
        
        const messages = [];
        const recentMessages = Array.from(messageElements).slice(-5);
        
        recentMessages.forEach((msgElement, index) => {
          try {
            const messageText = msgElement.querySelector('[data-testid="msg-text"]');
            const isOutgoing = msgElement.classList.contains('message-out') || 
                              msgElement.querySelector('[data-testid="msg-text"]')?.closest('[data-testid="msg-container"]')?.getAttribute('data-pre-plain-text')?.includes('You:');
            
            if (messageText && messageText.textContent && messageText.textContent.trim()) {
              const text = messageText.textContent.trim();
              console.log(`📝 Social Wingman: WhatsApp message ${index}:`, text, 'isOutgoing:', isOutgoing);
              messages.push({
                text: text,
                isOutgoing: isOutgoing,
                timestamp: Date.now()
              });
            }
          } catch (error) {
            console.log(`❌ Social Wingman: Error processing WhatsApp message ${index}:`, error);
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
        const recentMessages = Array.from(messageElements).slice(-5);
        
        recentMessages.forEach((msgElement, index) => {
          try {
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
              if (messageText && messageText.textContent && messageText.textContent.trim()) break;
            }
            
            const isOutgoing = msgElement.classList.contains('msg-s-event-listitem--other') === false ||
                              msgElement.classList.contains('msg-s-event-listitem--self') ||
                              msgElement.querySelector('.msg-s-message-group--highlight') ||
                              msgElement.closest('[data-own-message="true"]') ||
                              msgElement.querySelector('[data-own-message="true"]');

            if (messageText && messageText.textContent && messageText.textContent.trim()) {
              const text = messageText.textContent.trim();
              console.log(`LinkedIn message ${index}:`, text, 'isOutgoing:', isOutgoing);
              messages.push({
                text: text,
                isOutgoing: !!isOutgoing,
                timestamp: Date.now()
              });
            }
          } catch (error) {
            console.log(`❌ Social Wingman: Error processing LinkedIn message ${index}:`, error);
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
      try {
        if (this.platform === 'whatsapp') {
          return this.extractWhatsAppMessages();
        } else if (this.platform === 'linkedin') {
          return this.extractLinkedInMessages();
        }
        return [];
      } catch (error) {
        console.log('❌ Social Wingman: Error in extractMessages:', error);
        return [];
      }
    }

    // Get conversation context for AI
    getConversationContext() {
      try {
        const messages = this.extractMessages();
        if (messages.length === 0) return null;

        const recentMessages = messages.filter(msg => 
          Date.now() - msg.timestamp < 300000 // Last 5 minutes
        );

        // Get the last message (regardless of direction) for context
        const lastMessage = recentMessages[recentMessages.length - 1];
        const lastIncomingMessage = recentMessages
          .filter(msg => !msg.isOutgoing)
          .pop();

        return {
          platform: this.platform,
          lastMessage: lastIncomingMessage?.text || lastMessage?.text || '',
          lastMessageDirection: lastMessage ? (lastMessage.isOutgoing ? 'outgoing' : 'incoming') : 'none',
          conversationHistory: recentMessages.map(msg => ({
            text: msg.text,
            isUser: msg.isOutgoing
          })).slice(-3),
          hasActiveConversation: recentMessages.length > 0,
          totalMessages: recentMessages.length
        };
      } catch (error) {
        console.log('❌ Social Wingman: Error getting conversation context:', error);
        return null;
      }
    }

    // Start monitoring for new messages
    startMonitoring() {
      try {
        if (this.isMonitoring || !isExtensionContextValid()) return;
        
        this.isMonitoring = true;
        this.lastMessages = this.extractMessages();
        
        const observer = new MutationObserver((mutations) => {
          try {
            if (!isExtensionContextValid()) {
              observer.disconnect();
              return;
            }
            
            let shouldUpdate = false;
            
            mutations.forEach((mutation) => {
              try {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                  for (const node of mutation.addedNodes) {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                      if (node.classList && (
                        node.classList.contains('msg-s-event-listitem') ||
                        node.classList.contains('msg-s-message-group') ||
                        node.querySelector?.('.msg-s-event-listitem') ||
                        node.querySelector?.('.msg-s-message-group')
                      )) {
                        shouldUpdate = true;
                        break;
                      }
                      
                      if (node.getAttribute && (
                        node.getAttribute('data-testid') === 'msg-container' ||
                        node.querySelector?.('[data-testid="msg-container"]')
                      )) {
                        shouldUpdate = true;
                        break;
                      }
                    }
                  }
                }
              } catch (error) {
                console.log('❌ Social Wingman: Mutation processing error:', error);
              }
            });
            
            if (shouldUpdate) {
              console.log('🔄 Social Wingman: Detected conversation change, updating context...');
              clearTimeout(this.updateTimeout);
              this.updateTimeout = setTimeout(() => {
                try {
                  if (!isExtensionContextValid()) return;
                  
                  const currentMessages = this.extractMessages();
                  this.lastMessages = currentMessages;
                  const context = this.getConversationContext();
                  console.log('📋 Social Wingman: Updated context:', context);
                  
                  safeChromeCall(() => {
                    chrome.storage.local.set({
                      lastConversationContext: context
                    });
                  });
                } catch (error) {
                  console.log('❌ Social Wingman: Update timeout error:', error);
                }
              }, 1000);
            }
          } catch (error) {
            console.log('❌ Social Wingman: Observer error:', error);
          }
        });

        observer.observe(document.body, {
          childList: true,
          subtree: true
        });
        
        // Store reference for cleanup
        this.observer = observer;
      } catch (error) {
        console.log('❌ Social Wingman: Start monitoring error:', error);
      }
    }

    cleanup() {
      try {
        if (this.observer) {
          this.observer.disconnect();
        }
        if (this.updateTimeout) {
          clearTimeout(this.updateTimeout);
        }
        this.isMonitoring = false;
      } catch (error) {
        console.log('❌ Social Wingman: Cleanup error:', error);
      }
    }
  }

  // Initialize with enhanced error handling
  let messageReader = null;
  let updateInterval = null;

  function initializeWithRetry(attempts = 0) {
    try {
      const maxAttempts = 5;
      
      console.log(`🚀 Social Wingman: Initialization attempt ${attempts + 1}/${maxAttempts}`);
      
      if (attempts < maxAttempts && isExtensionContextValid()) {
        messageReader = new MessageReader();
        
        if (messageReader.platform) {
          console.log('✅ Social Wingman: Platform detected, starting monitoring...');
          messageReader.startMonitoring();
          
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
      } else if (!isExtensionContextValid()) {
        console.log('🚫 Social Wingman: Extension context invalid, aborting initialization');
      } else {
        console.log('❌ Social Wingman: Max attempts reached, could not detect platform');
      }
    } catch (error) {
      console.log('❌ Social Wingman: Initialization error:', error);
    }
  }

  // Start initialization
  if (isExtensionContextValid()) {
    initializeWithRetry();
  }

  // Listen for messages from popup
  if (isExtensionContextValid()) {
    try {
      chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        try {
          if (!isExtensionContextValid()) {
            sendResponse({ error: 'Extension context invalidated' });
            return true;
          }
          
          if (request.action === 'getConversationContext') {
            const context = messageReader?.getConversationContext();
            console.log('📤 Social Wingman: Sending context to popup:', context);
            sendResponse({ context });
          } else if (request.action === 'refreshContext') {
            const context = messageReader?.getConversationContext();
            console.log('🔄 Social Wingman: Refreshing context:', context);
            
            safeChromeCall(() => {
              chrome.storage.local.set({
                lastConversationContext: context
              });
            });
            
            sendResponse({ success: true, context });
          }
        } catch (error) {
          console.log('❌ Social Wingman: Message handler error:', error);
          sendResponse({ error: 'Handler error: ' + error.message });
        }
        return true;
      });
    } catch (error) {
      console.log('❌ Social Wingman: Message listener setup error:', error);
    }
  }

  // Periodic context updates
  if (isExtensionContextValid()) {
    updateInterval = setInterval(() => {
      try {
        if (messageReader && messageReader.platform && isExtensionContextValid()) {
          const context = messageReader.getConversationContext();
          safeChromeCall(() => {
            chrome.storage.local.set({
              lastConversationContext: context
            });
          });
        } else if (!isExtensionContextValid()) {
          clearInterval(updateInterval);
          console.log('🚫 Social Wingman: Extension context invalid, clearing update interval');
        }
      } catch (error) {
        console.log('❌ Social Wingman: Periodic update error:', error);
      }
    }, 5000);
  }

  // Cleanup on page unload
  window.addEventListener('beforeunload', () => {
    try {
      if (messageReader) {
        messageReader.cleanup();
      }
      if (updateInterval) {
        clearInterval(updateInterval);
      }
    } catch (error) {
      console.log('❌ Social Wingman: Unload cleanup error:', error);
    }
  });

})();
