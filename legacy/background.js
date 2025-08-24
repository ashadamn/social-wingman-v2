// Background script for Social Wingman Chrome Extension

// Extension installation handler
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Social Wingman extension installed');
    
    // Set default settings
    chrome.storage.local.set({
      extensionEnabled: true,
      lastConversationContext: null
    });
    
    // Open welcome/setup page (optional)
    // chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  }
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'updateConversationContext':
      handleContextUpdate(request.context);
      sendResponse({ success: true });
      break;
      
    case 'getStoredContext':
      getStoredContext(sendResponse);
      return true; // Keep message channel open for async response
      
    case 'generateSuggestions':
      generateSuggestions(request.data, sendResponse);
      return true; // Keep message channel open for async response
      
    default:
      sendResponse({ error: 'Unknown action' });
  }
});

// Handle conversation context updates
function handleContextUpdate(context) {
  chrome.storage.local.set({
    lastConversationContext: context,
    lastContextUpdate: Date.now()
  });
}

// Get stored conversation context
async function getStoredContext(sendResponse) {
  try {
    const result = await chrome.storage.local.get(['lastConversationContext', 'lastContextUpdate']);
    
    // Check if context is still fresh (within last 10 minutes)
    const contextAge = Date.now() - (result.lastContextUpdate || 0);
    const isContextFresh = contextAge < 600000; // 10 minutes
    
    sendResponse({
      context: result.lastConversationContext,
      isFresh: isContextFresh
    });
  } catch (error) {
    sendResponse({ error: error.message });
  }
}

// Alternative OpenAI API calling function (can be used if popup direct calls fail)
async function generateSuggestions(data, sendResponse) {
  try {
    const { apiKey, context, style } = data;
    
    if (!apiKey) {
      throw new Error('API key not provided');
    }
    
    if (!context || !context.lastMessage) {
      throw new Error('No conversation context available');
    }
    
    const suggestions = await callOpenAIAPI(apiKey, context, style);
    sendResponse({ suggestions });
    
  } catch (error) {
    console.error('Background script error generating suggestions:', error);
    sendResponse({ error: error.message });
  }
}

// OpenAI API call function
async function callOpenAIAPI(apiKey, context, style) {
  const { platform, lastMessage, conversationHistory } = context;
  
  const stylePrompts = {
    friendly: 'Generate friendly, warm, and approachable responses',
    professional: 'Generate professional, courteous, and business-appropriate responses',
    witty: 'Generate clever, humorous, and witty responses that are lighthearted',
    flirty: 'Generate charming, playful, and subtly flirty responses (keep it tasteful)'
  };

  const systemPrompt = `You are a social conversation assistant. ${stylePrompts[style]}. 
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

Generate 3 ${style} response suggestions as a JSON array of strings.`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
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

// Tab update listener to refresh context when user switches tabs
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    
    // If user switches to WhatsApp or LinkedIn, refresh context
    if (tab.url && (tab.url.includes('web.whatsapp.com') || tab.url.includes('linkedin.com'))) {
      // Small delay to let the page load
      setTimeout(() => {
        chrome.tabs.sendMessage(tab.id, { action: 'refreshContext' }, (response) => {
          if (chrome.runtime.lastError) {
            // Content script might not be ready yet, ignore error
            return;
          }
        });
      }, 1000);
    }
  } catch (error) {
    // Tab might be closed or inaccessible, ignore error
  }
});

// Tab update listener for URL changes
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // If the tab is completely loaded and it's a supported platform
  if (changeInfo.status === 'complete' && tab.url && 
      (tab.url.includes('web.whatsapp.com') || tab.url.includes('linkedin.com'))) {
    
    // Small delay to ensure content script is loaded
    setTimeout(() => {
      chrome.tabs.sendMessage(tabId, { action: 'refreshContext' }, (response) => {
        if (chrome.runtime.lastError) {
          // Content script might not be ready yet, ignore error
          return;
        }
      });
    }, 2000);
  }
});

// Cleanup old contexts periodically
setInterval(() => {
  chrome.storage.local.get(['lastContextUpdate'], (result) => {
    const contextAge = Date.now() - (result.lastContextUpdate || 0);
    
    // Clear context if it's older than 1 hour
    if (contextAge > 3600000) {
      chrome.storage.local.remove(['lastConversationContext', 'lastContextUpdate']);
    }
  });
}, 300000); // Check every 5 minutes
