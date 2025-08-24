// Debug utility to check message detection
// Run this in the browser console on WhatsApp Web or LinkedIn

function debugMessageDetection() {
  console.log('🔍 Debug: Starting message detection analysis...');
  
  const url = window.location.href;
  const hostname = window.location.hostname;
  
  console.log('📍 Current URL:', url);
  console.log('📍 Hostname:', hostname);
  
  if (hostname.includes('web.whatsapp.com')) {
    console.log('🔍 Debugging WhatsApp Web...');
    
    // Test WhatsApp selectors
    const container = document.querySelector('[data-testid="conversation-panel-messages"]');
    console.log('📦 Message container:', container);
    
    if (container) {
      const messages = container.querySelectorAll('[data-testid="msg-container"]');
      console.log(`📝 Found ${messages.length} message containers`);
      
      Array.from(messages).slice(-5).forEach((msgElement, index) => {
        const messageText = msgElement.querySelector('[data-testid="msg-text"]');
        const isOutgoing = msgElement.classList.contains('message-out');
        
        console.log(`📨 Message ${index + 1}:`, {
          text: messageText?.textContent?.trim() || 'NO TEXT',
          isOutgoing: isOutgoing,
          classes: Array.from(msgElement.classList),
          element: msgElement
        });
      });
    }
    
  } else if (hostname.includes('linkedin.com')) {
    console.log('🔍 Debugging LinkedIn...');
    
    // Test LinkedIn selectors
    const possibleContainers = [
      '.msg-s-message-list__container',
      '.msg-s-event-listitem__container',
      '.msg-conversation-listitem',
      '.messages-conversation'
    ];
    
    let foundContainer = null;
    possibleContainers.forEach(selector => {
      const container = document.querySelector(selector);
      console.log(`📦 Container ${selector}:`, container ? 'FOUND' : 'NOT FOUND');
      if (container && !foundContainer) foundContainer = container;
    });
    
    if (foundContainer) {
      const messageSelectors = [
        '.msg-s-event-listitem',
        '.msg-s-message-group',
        '.msg-conversation-listitem__message'
      ];
      
      let foundMessages = [];
      messageSelectors.forEach(selector => {
        const messages = foundContainer.querySelectorAll(selector);
        console.log(`📝 Messages ${selector}:`, messages.length);
        if (messages.length > 0 && foundMessages.length === 0) {
          foundMessages = Array.from(messages);
        }
      });
      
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
        
        const isOutgoing = msgElement.classList.contains('msg-s-event-listitem--other') === false;
        
        console.log(`📨 LinkedIn Message ${index + 1}:`, {
          text: messageText?.textContent?.trim() || 'NO TEXT',
          isOutgoing: isOutgoing,
          classes: Array.from(msgElement.classList),
          element: msgElement
        });
      });
    }
    
  } else {
    console.log('❌ Unsupported platform');
  }
  
  console.log('✅ Debug analysis complete');
}

// Auto-run if not already defined
if (typeof window.debugSocialWingman === 'undefined') {
  window.debugSocialWingman = debugMessageDetection;
  console.log('🛠️ Debug function loaded. Run debugSocialWingman() to analyze message detection.');
  
  // Auto-run once
  debugMessageDetection();
}
