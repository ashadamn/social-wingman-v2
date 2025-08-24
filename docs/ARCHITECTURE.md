# Social Wingman - Architecture Documentation

## 🏗️ System Architecture

Social Wingman follows a **modular, service-oriented architecture** designed for maintainability, testability, and extensibility.

## 📋 Design Principles

1. **Separation of Concerns**: Each module has a single, well-defined responsibility
2. **Dependency Injection**: Components receive dependencies rather than creating them
3. **Event-Driven Communication**: Loose coupling through event emitters
4. **Error Boundaries**: Comprehensive error handling at every layer
5. **Immutable State**: State changes through explicit methods only
6. **Progressive Enhancement**: Graceful degradation when features unavailable

## 🧩 Component Overview

### Content Script Layer

```
┌─────────────────────────────────────────────────────────┐
│                   ContentService                        │
│  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────┐ │
│  │ PlatformDetector│ │ MessageExtractor│ │ConversationM│ │
│  │                 │ │                 │ │onitor       │ │
│  │ - detect()      │ │ - extract()     │ │ - start()   │ │
│  │ - validate()    │ │ - getContext()  │ │ - stop()    │ │
│  └─────────────────┘ └─────────────────┘ └─────────────┘ │
└─────────────────────────────────────────────────────────┘
```

#### PlatformDetector
**Responsibility**: Identify and validate supported platforms

```javascript
class PlatformDetector {
  detect()          // Detect current platform
  redetect()        // Force re-detection
  validateContext() // Check if context is still valid
  getCurrentPlatform() // Get platform info
}
```

**Features**:
- Multi-platform detection (WhatsApp, LinkedIn)
- Context validation for SPAs
- Robust selector fallbacks

#### MessageExtractor
**Responsibility**: Extract messages from DOM

```javascript
class MessageExtractor {
  extractMessages(limit)      // Extract recent messages
  getConversationContext()    // Get AI-ready context
  hasNewMessages()           // Check for new messages
}
```

**Features**:
- Platform-specific selectors
- Incoming/outgoing message detection
- Conversation context formatting

#### ConversationMonitor
**Responsibility**: Real-time conversation monitoring

```javascript
class ConversationMonitor extends EventEmitter {
  startMonitoring()    // Begin DOM observation
  stopMonitoring()     // Stop observation
  refreshContext()     // Force context refresh
}
```

**Features**:
- MutationObserver for DOM changes
- Debounced updates
- Event-driven notifications

### Popup Layer (MVC Pattern)

```
┌─────────────────────────────────────────────────────────┐
│                    PopupController                      │
│                          │                              │
│    ┌─────────────────────┼─────────────────────┐        │
│    │                     │                     │        │
│ ┌──▼──────────┐    ┌─────▼─────────┐    ┌─────▼─────┐  │
│ │ PopupModel  │    │ PopupView     │    │  Events   │  │
│ │             │    │               │    │           │  │
│ │ - state     │    │ - DOM         │    │ - user    │  │
│ │ - API calls │    │ - updates     │    │ - system  │  │
│ │ - storage   │    │ - rendering   │    │ - model   │  │
│ └─────────────┘    └───────────────┘    └───────────┘  │
└─────────────────────────────────────────────────────────┘
```

#### PopupModel
**Responsibility**: Data management and business logic

```javascript
class PopupModel {
  // State Management
  getState()
  subscribe(callback)
  
  // API Operations
  saveApiKey(key)
  generateSuggestions()
  loadConversationContext()
  
  // Configuration
  setSelectedStyle(style)
}
```

#### PopupView
**Responsibility**: UI updates and DOM manipulation

```javascript
class PopupView {
  // UI Updates
  updateUI(state)
  displaySuggestions(suggestions)
  showLoading() / hideLoading()
  showError(message) / hideError()
  
  // User Interactions
  on(selector, event, handler)
  getFormValues()
  showToast(message, type)
}
```

#### PopupController
**Responsibility**: Event coordination and business logic

```javascript
class PopupController {
  // User Actions
  handleSaveApiKey()
  handleGenerateSuggestions()
  handleRefreshContext()
  handleStyleSelection(style)
  
  // System Events
  handleModelStateChange(event, state)
}
```

### Background Layer

```
┌─────────────────────────────────────────────────────────┐
│                  BackgroundService                      │
│                                                         │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐       │
│  │ Installation│ │ Messaging   │ │ Tab Mgmt    │       │
│  │ Handler     │ │ Handler     │ │ Handler     │       │
│  └─────────────┘ └─────────────┘ └─────────────┘       │
│                                                         │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐       │
│  │ Storage     │ │ Cleanup     │ │ Context     │       │
│  │ Manager     │ │ Service     │ │ Manager     │       │
│  └─────────────┘ └─────────────┘ └─────────────┘       │
└─────────────────────────────────────────────────────────┘
```

### Shared Services Layer

```
┌─────────────────────────────────────────────────────────┐
│                   Shared Services                       │
│                                                         │
│ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐       │
│ │ Logger  │ │Extension│ │ Storage │ │   DOM   │       │
│ │         │ │Context  │ │         │ │         │       │
│ └─────────┘ └─────────┘ └─────────┘ └─────────┘       │
│                                                         │
│ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐       │
│ │Validator│ │Debouncer│ │ Events  │ │ Utils   │       │
│ │         │ │         │ │Emitter  │ │         │       │
│ └─────────┘ └─────────┘ └─────────┘ └─────────┘       │
└─────────────────────────────────────────────────────────┘
```

## 🔄 Data Flow

### Message Extraction Flow

```
Page Load
    │
    ▼
Platform Detection ──────────────────────────┐
    │                                        │
    ▼                                        ▼
Message Extraction ◄──── DOM Monitoring     │
    │                        │              │
    ▼                        │              │
Context Generation           │              │
    │                        │              │
    ▼                        ▼              │
Storage Update ◄──── Context Update ───────┘
    │
    ▼
Popup Notification
```

### Suggestion Generation Flow

```
User Clicks Generate
    │
    ▼
Validate Preconditions ──── API Key? ──── Show Error
    │                           │
    ▼                           ▼
Get Conversation Context ──── Context? ──── Show Error
    │                           │
    ▼                           ▼
Call OpenAI API ──────────── Success? ──── Show Error
    │                           │
    ▼                           ▼
Parse Response ─────────── Valid JSON? ──── Fallback Parse
    │                           │
    ▼                           ▼
Display Suggestions ◄───────────┘
```

## 🚨 Error Handling Strategy

### Error Boundaries

1. **Content Script Level**
   - Platform detection failures
   - DOM access errors
   - Extension context invalidation

2. **Popup Level**
   - API communication failures
   - Storage access errors
   - UI rendering errors

3. **Background Level**
   - Installation errors
   - Message handling failures
   - Tab management errors

### Error Recovery

```javascript
// Example: Graceful degradation
try {
  const context = await this.getFreshContext();
  this.useContext(context);
} catch (error) {
  Logger.warning('Fresh context failed, using cached');
  const cached = await this.getCachedContext();
  this.useContext(cached || this.getDefaultContext());
}
```

## 📊 Performance Considerations

### Optimization Strategies

1. **Debounced Updates**: Prevent excessive DOM observation
2. **Lazy Loading**: Load components only when needed
3. **Memory Management**: Cleanup observers and intervals
4. **Efficient Selectors**: Optimize DOM queries
5. **Context Caching**: Avoid redundant API calls

### Performance Monitoring

```javascript
// Built-in performance tracking
class PerformanceMonitor {
  trackExtraction(startTime, messageCount) {
    const duration = Date.now() - startTime;
    Logger.debug(`Extracted ${messageCount} messages in ${duration}ms`);
  }
}
```

## 🔧 Extension Points

### Adding New Platforms

1. **Update Constants**: Add platform configuration
2. **Extend PlatformDetector**: Add detection logic
3. **Update MessageExtractor**: Add extraction methods
4. **Test Integration**: Verify functionality

### Adding New Response Styles

1. **Update Constants**: Add style configuration
2. **Update Popup UI**: Add style button
3. **Update AI Prompts**: Define style behavior
4. **Test Generation**: Verify output quality

### Adding New Features

1. **Define Interface**: Create service interface
2. **Implement Service**: Build feature logic
3. **Integrate Events**: Connect to existing flow
4. **Add UI Elements**: Create user interface
5. **Update Documentation**: Document new feature

## 📝 Code Standards

### Naming Conventions

- **Classes**: PascalCase (`MessageExtractor`)
- **Functions**: camelCase (`extractMessages`)
- **Constants**: UPPER_SNAKE_CASE (`PLATFORMS`)
- **Files**: PascalCase for classes, camelCase for utilities

### Documentation Standards

- **JSDoc**: All public methods
- **Inline Comments**: Complex logic
- **README**: User-facing documentation
- **Architecture Docs**: Technical documentation

### Testing Strategy

- **Unit Tests**: Individual class methods
- **Integration Tests**: Cross-component functionality
- **E2E Tests**: Full user workflows
- **Manual Testing**: Platform-specific scenarios

## 🔮 Future Enhancements

### Planned Features

1. **Custom Prompts**: User-defined response styles
2. **Multi-Language**: Support for multiple languages
3. **Message History**: Conversation analytics
4. **Team Features**: Shared configurations
5. **Advanced AI**: Integration with newer models

### Architectural Improvements

1. **State Management**: Redux-like state container
2. **Component Library**: Reusable UI components
3. **Plugin System**: Extensible architecture
4. **Testing Framework**: Automated test suite
5. **Build Pipeline**: Webpack/Rollup integration

---

This architecture ensures Social Wingman remains maintainable, scalable, and robust while providing an excellent user experience.
