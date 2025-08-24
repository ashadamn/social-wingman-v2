/**
 * Debug Tools and Testing Utilities
 * Social Wingman Chrome Extension
 */

// Global debug utilities for development and testing
window.SocialWingmanDebug = {
  
  /**
   * Test platform detection on current page
   */
  testPlatformDetection() {
    console.group('🔍 Platform Detection Test');
    
    const url = window.location.href;
    const hostname = window.location.hostname;
    const pathname = window.location.pathname;
    
    console.log('Current URL:', url);
    console.log('Hostname:', hostname);
    console.log('Pathname:', pathname);
    
    // Test WhatsApp detection
    const isWhatsApp = hostname.includes('web.whatsapp.com');
    console.log('WhatsApp detected:', isWhatsApp);
    
    // Test LinkedIn detection
    const isLinkedIn = hostname.includes('linkedin.com');
    console.log('LinkedIn domain detected:', isLinkedIn);
    
    if (isLinkedIn) {
      const messagingChecks = {
        'URL contains messaging': url.includes('/messaging/'),
        'Pathname contains messaging': pathname.includes('/messaging/'),
        'Element [data-view-name="messages"]': !!document.querySelector('[data-view-name="messages"]'),
        'Element .msg-overlay-bubble-header': !!document.querySelector('.msg-overlay-bubble-header'),
        'Element .msg-s-message-list': !!document.querySelector('.msg-s-message-list'),
        'Element .msg-s-message-list__container': !!document.querySelector('.msg-s-message-list__container')
      };
      
      console.table(messagingChecks);
      
      const isMessaging = Object.values(messagingChecks).some(check => check);
      console.log('LinkedIn messaging context:', isMessaging);
    }
    
    console.groupEnd();
    
    return {
      platform: isWhatsApp ? 'whatsapp' : (isLinkedIn ? 'linkedin' : 'unknown'),
      isSupported: isWhatsApp || isLinkedIn
    };
  },

  /**
   * Test message extraction
   */
  testMessageExtraction() {
    console.group('📝 Message Extraction Test');
    
    const platform = this.testPlatformDetection().platform;
    
    if (platform === 'whatsapp') {
      this._testWhatsAppExtraction();
    } else if (platform === 'linkedin') {
      this._testLinkedInExtraction();
    } else {
      console.warn('Unsupported platform for message extraction');
    }
    
    console.groupEnd();
  },

  /**
   * Test WhatsApp message extraction
   * @private
   */
  _testWhatsAppExtraction() {
    console.log('Testing WhatsApp message extraction...');
    
    const container = document.querySelector('[data-testid="conversation-panel-messages"]');
    console.log('Message container found:', !!container);
    
    if (container) {
      const messages = container.querySelectorAll('[data-testid="msg-container"]');
      console.log(`Found ${messages.length} message containers`);
      
      const recentMessages = Array.from(messages).slice(-5);
      console.log('Processing last 5 messages...');
      
      recentMessages.forEach((msgElement, index) => {
        const messageText = msgElement.querySelector('[data-testid="msg-text"]');
        const isOutgoing = msgElement.classList.contains('message-out');
        const text = messageText?.textContent?.trim() || 'NO TEXT';
        
        console.log(`Message ${index + 1}:`, {
          text: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
          isOutgoing,
          element: msgElement
        });
      });
    }
  },

  /**
   * Test LinkedIn message extraction
   * @private
   */
  _testLinkedInExtraction() {
    console.log('Testing LinkedIn message extraction...');
    
    const containerSelectors = [
      '.msg-s-message-list__container',
      '.msg-s-event-listitem__container',
      '.msg-conversation-listitem',
      '.messages-conversation'
    ];
    
    let foundContainer = null;
    containerSelectors.forEach(selector => {
      const container = document.querySelector(selector);
      console.log(`Container ${selector}:`, !!container);
      if (container && !foundContainer) foundContainer = container;
    });
    
    if (foundContainer) {
      console.log('Using container:', foundContainer.className);
      
      const messageSelectors = [
        '.msg-s-event-listitem',
        '.msg-s-message-group',
        '.msg-conversation-listitem__message'
      ];
      
      let foundMessages = [];
      messageSelectors.forEach(selector => {
        const messages = foundContainer.querySelectorAll(selector);
        console.log(`Messages ${selector}:`, messages.length);
        if (messages.length > 0 && foundMessages.length === 0) {
          foundMessages = Array.from(messages);
        }
      });
      
      if (foundMessages.length > 0) {
        console.log(`Processing ${foundMessages.length} messages...`);
        
        foundMessages.slice(-5).forEach((msgElement, index) => {
          const textSelectors = [
            '.msg-s-event-listitem__body',
            '.msg-s-message-group__messages',
            'p'
          ];
          
          let messageText = null;
          textSelectors.forEach(selector => {
            if (!messageText) {
              const el = msgElement.querySelector(selector);
              if (el && el.textContent.trim()) {
                messageText = el;
              }
            }
          });
          
          const isOutgoing = !msgElement.classList.contains('msg-s-event-listitem--other');
          const text = messageText?.textContent?.trim() || 'NO TEXT';
          
          console.log(`Message ${index + 1}:`, {
            text: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
            isOutgoing,
            element: msgElement
          });
        });
      }
    }
  },

  /**
   * Test extension context and storage
   */
  async testExtensionContext() {
    console.group('🔧 Extension Context Test');
    
    // Test Chrome APIs availability
    console.log('Chrome runtime available:', !!chrome.runtime);
    console.log('Chrome storage available:', !!chrome.storage);
    console.log('Chrome tabs available:', !!chrome.tabs);
    
    try {
      // Test extension ID
      console.log('Extension ID:', chrome.runtime.id);
      
      // Test storage
      const testData = { test: Date.now() };
      await chrome.storage.local.set(testData);
      const retrieved = await chrome.storage.local.get(['test']);
      console.log('Storage test successful:', retrieved.test === testData.test);
      
      // Clean up test data
      await chrome.storage.local.remove(['test']);
      
    } catch (error) {
      console.error('Extension context error:', error);
    }
    
    console.groupEnd();
  },

  /**
   * Test content script communication
   */
  async testContentScriptComm() {
    console.group('📡 Content Script Communication Test');
    
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      console.log('Current tab:', tab.url);
      
      if (tab.url.includes('web.whatsapp.com') || tab.url.includes('linkedin.com')) {
        // Test ping
        chrome.tabs.sendMessage(tab.id, { action: 'ping' }, (response) => {
          if (chrome.runtime.lastError) {
            console.error('Content script not responding:', chrome.runtime.lastError.message);
          } else {
            console.log('Content script response:', response);
          }
        });
        
        // Test context retrieval
        chrome.tabs.sendMessage(tab.id, { action: 'getConversationContext' }, (response) => {
          if (chrome.runtime.lastError) {
            console.error('Context retrieval failed:', chrome.runtime.lastError.message);
          } else {
            console.log('Conversation context:', response);
          }
        });
      } else {
        console.warn('Not on supported platform for content script test');
      }
    } catch (error) {
      console.error('Communication test error:', error);
    }
    
    console.groupEnd();
  },

  /**
   * Performance benchmark
   */
  benchmarkExtraction() {
    console.group('⚡ Performance Benchmark');
    
    const iterations = 10;
    const times = [];
    
    for (let i = 0; i < iterations; i++) {
      const start = performance.now();
      this.testMessageExtraction();
      const end = performance.now();
      times.push(end - start);
    }
    
    const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
    console.log(`Average extraction time: ${avgTime.toFixed(2)}ms`);
    console.log(`Min time: ${Math.min(...times).toFixed(2)}ms`);
    console.log(`Max time: ${Math.max(...times).toFixed(2)}ms`);
    
    console.groupEnd();
    
    return { avgTime, times };
  },

  /**
   * Run all tests
   */
  async runAllTests() {
    console.clear();
    console.log('🚀 Running Social Wingman Debug Tests...\n');
    
    try {
      this.testPlatformDetection();
      this.testMessageExtraction();
      await this.testExtensionContext();
      await this.testContentScriptComm();
      this.benchmarkExtraction();
      
      console.log('\n✅ All tests completed!');
    } catch (error) {
      console.error('❌ Test suite error:', error);
    }
  },

  /**
   * Get help information
   */
  help() {
    console.log(`
🛠️  Social Wingman Debug Tools

Available methods:
  testPlatformDetection()    - Test platform detection logic
  testMessageExtraction()   - Test message extraction
  testExtensionContext()    - Test Chrome API access
  testContentScriptComm()   - Test content script communication
  benchmarkExtraction()     - Performance benchmark
  runAllTests()             - Run all tests
  help()                    - Show this help message

Usage:
  SocialWingmanDebug.runAllTests()
  SocialWingmanDebug.testPlatformDetection()
  
Global access:
  window.socialWingmanContent  - Content script instance
  window.socialWingmanPopup    - Popup MVC components
    `);
  }
};

// Auto-initialize if in development mode
if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
  console.log('🛠️ Social Wingman Debug Tools loaded. Type SocialWingmanDebug.help() for usage.');
}
