/**
 * Popup Entry Point
 * Social Wingman Chrome Extension
 */

import { Logger } from '../shared/utils.js';
import { PopupModel } from './PopupModel.js';
import { PopupView } from './PopupView.js';
import { PopupController } from './PopupController.js';

// Main popup initialization
document.addEventListener('DOMContentLoaded', async () => {
  try {
    Logger.info('Social Wingman popup starting...');

    // Initialize MVC components
    const model = new PopupModel();
    const view = new PopupView();
    const controller = new PopupController(model, view);

    // Initialize the application
    await controller.initialize();

    // Make components available globally for debugging
    if (typeof window !== 'undefined') {
      window.socialWingmanPopup = {
        model,
        view,
        controller
      };
    }

    Logger.success('Social Wingman popup ready');

  } catch (error) {
    Logger.error('Fatal error in popup:', error);
    
    // Show basic error message to user
    const errorContainer = document.createElement('div');
    errorContainer.style.cssText = `
      padding: 20px;
      text-align: center;
      color: #dc2626;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;
    errorContainer.innerHTML = `
      <h3>⚠️ Error Loading Extension</h3>
      <p>Please try refreshing or reloading the extension.</p>
      <small>Check the console for details.</small>
    `;
    
    document.body.innerHTML = '';
    document.body.appendChild(errorContainer);
  }
});
