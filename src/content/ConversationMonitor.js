/**
 * Conversation Monitoring Service
 * Monitors for new messages and conversation changes
 */

import { TIMING } from '../shared/constants.js';
import { Logger, ExtensionContext, Debouncer, EventEmitter } from '../shared/utils.js';

export class ConversationMonitor extends EventEmitter {
  constructor(messageExtractor) {
    super();
    this.messageExtractor = messageExtractor;
    this.isMonitoring = false;
    this.observer = null;
    this.debouncer = new Debouncer(TIMING.MUTATION_DEBOUNCE);
  }

  /**
   * Start monitoring for conversation changes
   */
  startMonitoring() {
    if (this.isMonitoring || !ExtensionContext.isValid()) {
      Logger.warning('Cannot start monitoring: already monitoring or invalid context');
      return;
    }

    try {
      this.isMonitoring = true;
      Logger.info('Starting conversation monitoring...');

      // Set up mutation observer
      this.observer = new MutationObserver((mutations) => {
        this._handleMutations(mutations);
      });

      // Start observing
      this.observer.observe(document.body, {
        childList: true,
        subtree: true
      });

      // Emit initial context
      this._emitContextUpdate('monitoring_started');

      Logger.success('Conversation monitoring started');
    } catch (error) {
      Logger.error('Error starting conversation monitoring:', error);
      this.isMonitoring = false;
    }
  }

  /**
   * Stop monitoring
   */
  stopMonitoring() {
    try {
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }

      this.debouncer.cancel();
      this.isMonitoring = false;
      
      Logger.info('Conversation monitoring stopped');
    } catch (error) {
      Logger.error('Error stopping conversation monitoring:', error);
    }
  }

  /**
   * Check if currently monitoring
   * @returns {boolean}
   */
  isActive() {
    return this.isMonitoring;
  }

  /**
   * Force refresh context
   */
  refreshContext() {
    Logger.refresh('Manual context refresh requested');
    this._emitContextUpdate('manual_refresh');
  }

  /**
   * Handle DOM mutations
   * @private
   */
  _handleMutations(mutations) {
    if (!ExtensionContext.isValid()) {
      Logger.warning('Extension context invalid, stopping monitoring');
      this.stopMonitoring();
      return;
    }

    let shouldUpdate = false;

    try {
      for (const mutation of mutations) {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          if (this._checkForMessageChanges(mutation.addedNodes)) {
            shouldUpdate = true;
            break;
          }
        }
      }

      if (shouldUpdate) {
        Logger.refresh('Detected conversation change, updating context...');
        this.debouncer.execute(() => {
          this._emitContextUpdate('conversation_change');
        });
      }
    } catch (error) {
      Logger.error('Error handling mutations:', error);
    }
  }

  /**
   * Check if added nodes contain message-related elements
   * @private
   */
  _checkForMessageChanges(addedNodes) {
    try {
      for (const node of addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          // WhatsApp message indicators
          if (this._isWhatsAppMessage(node)) {
            return true;
          }

          // LinkedIn message indicators
          if (this._isLinkedInMessage(node)) {
            return true;
          }
        }
      }
      return false;
    } catch (error) {
      Logger.error('Error checking for message changes:', error);
      return false;
    }
  }

  /**
   * Check if node is a WhatsApp message
   * @private
   */
  _isWhatsAppMessage(node) {
    return node.getAttribute?.('data-testid') === 'msg-container' ||
           node.querySelector?.('[data-testid="msg-container"]') ||
           node.classList?.contains('message-in') ||
           node.classList?.contains('message-out');
  }

  /**
   * Check if node is a LinkedIn message
   * @private
   */
  _isLinkedInMessage(node) {
    const linkedInClasses = [
      'msg-s-event-listitem',
      'msg-s-message-group',
      'msg-conversation-listitem__message',
      'messages-conversation__message'
    ];

    return linkedInClasses.some(className => 
      node.classList?.contains(className) ||
      node.querySelector?.(`.${className}`)
    );
  }

  /**
   * Emit context update event
   * @private
   */
  _emitContextUpdate(reason) {
    try {
      const context = this.messageExtractor.getConversationContext();
      
      this.emit('contextUpdate', {
        context,
        reason,
        timestamp: Date.now()
      });

      Logger.debug(`Context update emitted (${reason}):`, context);
    } catch (error) {
      Logger.error('Error emitting context update:', error);
    }
  }

  /**
   * Clean up resources
   */
  cleanup() {
    this.stopMonitoring();
    // Remove all event listeners
    this.events.clear();
  }
}
