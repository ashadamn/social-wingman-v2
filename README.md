# Social Wingman Chrome Extension v2.0

🤖 **AI-Powered Conversation Assistant** - Get intelligent reply suggestions for WhatsApp Web and LinkedIn using advanced AI.

## ✨ Features

- 🧠 **Advanced AI Integration**: Uses OpenAI GPT-3.5 for contextual, intelligent responses
- 🌐 **Multi-Platform Support**: Works seamlessly on WhatsApp Web and LinkedIn
- 🎭 **Multiple Response Styles**: Choose from Friendly, Professional, Witty, or Flirty tones
- 📋 **One-Click Copy**: Instant copy-to-clipboard with visual feedback
- 🔒 **Privacy-First Architecture**: Secure local storage, direct API calls only
- 🎨 **Modern UI/UX**: Clean, intuitive interface with smooth animations
- 🏗️ **Robust Architecture**: Modular, maintainable codebase with proper error handling

## 🏗️ Architecture Overview

The extension follows a **modular, service-oriented architecture** with clear separation of concerns:

### 📁 Project Structure

```
socialWingman/
├── src/
│   ├── shared/           # Shared utilities and constants
│   │   ├── constants.js  # Application constants and configuration
│   │   └── utils.js      # Shared utility functions and classes
│   ├── content/          # Content script modules
│   │   ├── PlatformDetector.js    # Platform detection service
│   │   ├── MessageExtractor.js    # Message extraction service
│   │   ├── ConversationMonitor.js # Real-time conversation monitoring
│   │   ├── ContentService.js      # Main content orchestrator
│   │   └── content.js             # Content script entry point
│   ├── popup/            # Popup interface (MVC pattern)
│   │   ├── PopupModel.js     # Data layer and business logic
│   │   ├── PopupView.js      # UI management and DOM manipulation
│   │   ├── PopupController.js # Event handling and coordination
│   │   ├── popup.js          # Popup entry point
│   │   └── popup.html        # Popup interface
│   ├── background/       # Background service worker
│   │   └── background.js # Background service orchestrator
│   ├── styles/          # CSS stylesheets
│   │   └── popup.css    # Popup styling
│   └── assets/          # Static assets (icons, etc.)
├── docs/                # Documentation
├── tests/               # Testing utilities and specs
├── manifest.json        # Extension manifest
└── README.md           # This file
```

### 🧩 Core Components

#### **Content Script Architecture**
- **PlatformDetector**: Detects and validates supported platforms (WhatsApp/LinkedIn)
- **MessageExtractor**: Extracts messages using platform-specific selectors
- **ConversationMonitor**: Real-time monitoring for conversation changes
- **ContentService**: Orchestrates all content script functionality

#### **Popup Interface (MVC Pattern)**
- **PopupModel**: Manages state, API communication, and business logic
- **PopupView**: Handles UI updates and DOM manipulation
- **PopupController**: Coordinates between Model and View, handles events

#### **Background Service**
- **BackgroundService**: Manages extension lifecycle, storage, and tab communication

#### **Shared Services**
- **Logger**: Consistent logging with categorized output
- **ExtensionContext**: Chrome API safety and validation
- **Storage**: Secure local storage wrapper
- **DOM**: Safe DOM manipulation utilities

## 🚀 Installation & Setup

### Option 1: Load as Developer Extension

1. **Download** this repository to your computer
2. **Open Chrome Extensions**: Go to `chrome://extensions/`
3. **Enable Developer Mode**: Toggle the switch in the top-right corner
4. **Load Extension**: Click "Load unpacked" and select the `socialWingman` folder
5. **Pin Extension**: Click the puzzle piece icon and pin Social Wingman

### Option 2: Generate Icons (Optional)

For proper icons, open `create_icons.html` in your browser and download the generated icons to the `src/assets/` folder.

## ⚙️ Configuration

### API Key Setup

1. **Get OpenAI API Key**: Visit [OpenAI API Keys](https://platform.openai.com/api-keys)
2. **Configure Extension**: Click the Social Wingman icon → Enter API key → Save

### Usage

1. **Navigate**: Go to [WhatsApp Web](https://web.whatsapp.com) or [LinkedIn](https://linkedin.com)
2. **Open Conversation**: Select an active chat thread
3. **Generate Suggestions**: Click extension icon → Choose style → Generate suggestions
4. **Copy & Use**: Click "Copy" on your preferred response

## 🎨 Response Styles

| Style | Description | Best For |
|-------|-------------|----------|
| 😊 **Friendly** | Warm, approachable, casual responses | Personal conversations, friends |
| 💼 **Professional** | Formal, business-appropriate responses | Work, formal communications |
| 😄 **Witty** | Clever, humorous, lighthearted responses | Casual chats, breaking ice |
| 😉 **Flirty** | Charming, playful, subtly romantic responses | Dating, romantic interests |

## 🔧 Development

### Prerequisites
- Node.js (for development tools)
- Chrome Browser
- OpenAI API access

### Development Setup

```bash
# Clone the repository
git clone <repository-url>
cd socialWingman

# Load extension in Chrome
# Go to chrome://extensions/ → Enable Developer Mode → Load unpacked
```

### Key Development Features

- **Hot Reloading**: Reload extension in Chrome for instant updates
- **Debug Access**: Global objects available in console for debugging
- **Comprehensive Logging**: Categorized logs with emoji indicators
- **Error Boundaries**: Graceful error handling throughout

### Making Changes

1. **Edit Source Files**: Modify files in the `src/` directory
2. **Reload Extension**: Go to `chrome://extensions/` → Click refresh icon
3. **Test Changes**: Verify functionality on supported platforms
4. **Debug**: Use browser console to inspect logs and state

## 🛡️ Security & Privacy

- ✅ **Local Storage Only**: API keys stored locally in your browser
- ✅ **Direct API Calls**: Communication only with OpenAI (no third-party servers)
- ✅ **Minimal Permissions**: Only requests necessary Chrome permissions
- ✅ **Context Isolation**: Extension runs in isolated context
- ✅ **Data Minimization**: Only processes visible conversation messages

## 🐛 Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| "No platform detected" | Ensure you're on WhatsApp Web or LinkedIn messaging |
| "No recent messages found" | Navigate to an active conversation thread |
| "API request failed" | Verify API key is correct and has sufficient credits |
| Extension not loading | Check all files are present, reload extension |
| Context not updating | Click refresh button (🔄) or switch conversations |

### Debug Information

Open browser console (F12) and look for **Social Wingman** logs:
- 🔍 Detection and initialization
- ✅ Successful operations
- ❌ Errors and issues
- 🔄 Context updates
- 📝 Message extraction

### Performance Monitoring

The extension includes built-in performance monitoring:
- Context update frequency
- Message extraction timing
- API response times
- Error rates and recovery

## 🤝 Contributing

### Code Style

- **ES6+ Modules**: Use modern JavaScript with imports/exports
- **Class-Based Architecture**: Organized, maintainable object-oriented code
- **Consistent Logging**: Use the Logger utility for all output
- **Error Handling**: Wrap operations in try-catch blocks
- **Documentation**: Comment complex logic and public APIs

### Testing

- Manual testing on both WhatsApp Web and LinkedIn
- Error scenario testing (network failures, invalid API keys)
- Cross-browser compatibility (Chrome focus)
- Performance testing with large conversations

## 📈 Version History

### v2.0.0 (Latest)
- 🏗️ **Complete Architecture Refactor**: Modular, maintainable codebase
- 🎯 **MVC Pattern**: Proper separation of concerns in popup
- 🔧 **Service Architecture**: Background service with improved lifecycle management
- 🛡️ **Enhanced Error Handling**: Comprehensive error boundaries and recovery
- 📊 **Better Logging**: Categorized, searchable log output
- ⚡ **Performance Improvements**: Optimized message detection and context updates

### v1.0.0
- 🚀 Initial release with basic functionality
- 🤖 OpenAI integration
- 💬 WhatsApp Web and LinkedIn support
- 🎨 Basic UI with response styles

## 📄 License

This project is open source. Feel free to use, modify, and distribute as needed.

## 🙏 Acknowledgments

- OpenAI for providing the GPT API
- Chrome Extensions team for the excellent developer platform
- Contributors and users for feedback and improvements

---

**Happy Conversations! 🚀💬**

*Made with ❤️ for better digital communication*