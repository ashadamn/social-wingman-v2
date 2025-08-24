/**
 * Content Script Entry Point
 * Social Wingman Chrome Extension
 */

import { Logger } from '../shared/utils.js';
import { ContentService } from './ContentService.js';

// Global error handler to prevent uncaught errors
window.addEventListener('error', (event) => {
  if (event.message && event.message.includes('Extension context invalidated')) {
    event.preventDefault();
    Logger.warning('Extension context error caught and handled');
    return true;
  }
});

// Global unhandled promise rejection handler
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason && event.reason.message && 
      event.reason.message.includes('Extension context invalidated')) {
    event.preventDefault();
    Logger.warning('Extension context promise rejection handled');
    return true;
  }
});

// Main content script execution
(async () => {
  'use strict';
  
  let contentService = null;

  try {
    Logger.info('Social Wingman content script starting...');

    // Initialize content service
    contentService = new ContentService();
    await contentService.initialize();

    // Make service available globally for debugging
    if (typeof window !== 'undefined') {
      window.socialWingmanContent = contentService;
    }

    Logger.success('Social Wingman content script ready');

  } catch (error) {
    Logger.error('Fatal error in content script:', error);
  }

  // Cleanup on page unload
  const cleanup = () => {
    if (contentService) {
      contentService.cleanup();
      contentService = null;
    }
  };

  window.addEventListener('beforeunload', cleanup);
  window.addEventListener('pagehide', cleanup);

})();
