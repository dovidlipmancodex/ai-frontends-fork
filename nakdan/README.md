# Dicta Nakdan

A Vue 3 frontend application for adding Hebrew nikud (vocalization) to Hebrew text. This tool provides an interactive interface for Hebrew text processing with multiple nikud options and word selection capabilities.

## Features

- **Hebrew Nikud Processing**: Adds nikud to Hebrew text via API integration
- **Multiple Style Support**: Modern Hebrew, Rabbinic Hebrew, and Poetic Hebrew styles
- **Interactive Word Selection**: Click on words to view and select alternative nikud options
- **Word Options Popup**: Modal interface displaying multiple nikud variants with additional information
- **Token-based Processing**: Handles API responses at the word level for granular control

## Project Structure

```
nakdan/
├── public/                     # Static files
├── src/
│   ├── assets/                # Static assets
│   ├── components/            # Vue components
│   │   └── WordOptionsPopup.vue  # Modal for selecting word nikud options
│   ├── store/                 # Vuex store modules
│   │   ├── index.js          # Store configuration
│   │   ├── nakdanState.js    # Application state
│   │   ├── nakdanMutations.js # State mutations
│   │   ├── nakdanActions.js  # Actions and API calls
│   │   └── nakdanGetters.js  # State getters
│   ├── views/                 # Application views
│   │   └── NakdanPro.vue     # Main application interface
│   ├── App.vue               # Root component
│   └── main.js               # Application entry point
├── .env                      # Environment variables
├── .env.pro                  # Production environment for Pro mode
├── .env.simple               # Production environment for Simple mode
├── package.json              # Dependencies and scripts
├── vite.config.js            # Vite configuration
└── README.md                 # This file
```

## Technology Stack

- **Vue**: 3.3.0 - Frontend framework
- **Vuex**: 4.1.0 - State management
- **Vue Router**: 4.2.0 - Routing
- **Axios**: 1.6.0 - HTTP client for API calls
- **Vite**: 4.4.0 - Build tool and development server
- **Pinia**: 2.1.7 - Alternative state management (available [?])

## Getting Started

### Prerequisites

- Node.js 16+ and npm 7+

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

### Development

To run the development server:
```bash
npm run dev
```

or

```bash
vite --host
```


Additional development options:
```bash
npm run dev:host      # Run with host access
npm run dev:https     # Run with HTTPS
npm run dev:inspect   # Run with debug mode
npm run dev:open      # Run and open browser
```

### Building for Production

Build for Pro mode:
```bash
npm run build:pro
```

Build for Simple mode:
```bash
npm run build:simple
```

Standard build:
```bash
npm run build
```

### Preview Production Build

Preview Pro mode:
```bash
npm run preview:pro
```

Preview Simple mode:
```bash
npm run preview:simple
```

Standard preview:
```bash
npm run preview
```

## Configuration

### Environment Variables

- `VITE_APP_NAME`: Application name (default: "Nakdan")
- `VITE_APP_MODE`: Application mode ("pro" or "simple")
- (the above two not really being used... yet?)
- `VITE_APP_API_URL`: API endpoint URL
- `VITE_APP_VERSION`: Application version

### API Integration

The application connects to the Dicta Nakdan API:
- **Base URL**: Configured via `VITE_APP_API_URL`
- **Development**: Uses Vite proxy for API calls
- **Request Format**: JSON with text and processing options
- **Response Format**: Token array with word options and metadata

## State Management

The application uses Vuex with a modular store structure:

- **nakdanState.js**: Defines application state including text, tokens, and UI flags
- **nakdanMutations.js**: Synchronous state updates
- **nakdanActions.js**: Asynchronous operations and API integration
- **nakdanGetters.js**: Computed state values

### Key State Properties

- `inputText`: User's original Hebrew text
- `processedText`: Text with applied nikud
- `tokens`: API response tokens with word options
- `selectedTokens`: User's selected options per word
- `showWordOptions`: Controls word options popup visibility
- `selectedWordIndex`: Currently selected word

## Components

### NakdanPro.vue
Main application interface featuring:
- Text input and output areas
- Style selection dropdown
- Processing controls
- Integration with word selection

### WordOptionsPopup.vue
Modal component for word option selection:
- Displays multiple nikud variants
- Shows translations and grammatical information
- Handles user selection and state updates
- Outside-click closing behavior [not working? yet?]

## Development Notes

- Uses Vue 3 with Options API
- Vuex store with namespaced modules
- Scoped CSS for component styling
- Error handling for API operations
