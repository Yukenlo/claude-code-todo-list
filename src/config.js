/**
 * Application configuration and constants
 */

/**
 * Application settings
 */
export const APP_CONFIG = {
    // Application metadata
    name: 'Todo List App',
    version: '1.0.0',
    
    // Debug settings
    debug: true,
    logLevel: 'info', // 'error', 'warn', 'info', 'debug'
    
    // Performance settings
    debounceDelay: 300,
    throttleDelay: 100,
    
    // Storage settings
    storagePrefix: 'todo_app_',
    autoSave: true,
    autoSaveDelay: 1000,
    
    // UI settings
    animationDuration: 300,
    maxItemsPerPage: 50,
    
    // Component settings
    componentMountTimeout: 5000,
    componentUnmountTimeout: 2000
};

/**
 * CSS class names used throughout the application
 */
export const CSS_CLASSES = {
    // State classes
    loading: 'loading',
    error: 'error',
    success: 'success',
    hidden: 'hidden',
    visible: 'visible',
    active: 'active',
    disabled: 'disabled',
    
    // Layout classes
    container: 'container',
    row: 'row',
    column: 'column',
    
    // Component classes
    component: 'component',
    componentMounted: 'component--mounted',
    componentError: 'component--error',
    
    // Animation classes
    fadeIn: 'fade-in',
    fadeOut: 'fade-out',
    slideIn: 'slide-in',
    slideOut: 'slide-out'
};

/**
 * Event names used throughout the application
 */
export const EVENTS = {
    // App events
    APP_READY: 'app:ready',
    APP_ERROR: 'app:error',
    APP_DESTROY: 'app:destroy',
    
    // State events
    STATE_CHANGE: 'state:change',
    
    // Component events
    COMPONENT_MOUNT: 'component:mount',
    COMPONENT_UNMOUNT: 'component:unmount',
    COMPONENT_ERROR: 'component:error',
    
    // UI events
    UI_SHOW: 'ui:show',
    UI_HIDE: 'ui:hide',
    UI_TOGGLE: 'ui:toggle',
    
    // Data events
    DATA_LOAD: 'data:load',
    DATA_SAVE: 'data:save',
    DATA_ERROR: 'data:error',
    
    // User interaction events
    USER_ACTION: 'user:action',
    USER_INPUT: 'user:input'
};

/**
 * HTML selectors and data attributes
 */
export const SELECTORS = {
    // App containers
    appContainer: '[data-app]',
    componentContainer: '[data-component]',
    
    // Interactive elements
    button: 'button',
    input: 'input',
    form: 'form',
    link: 'a',
    
    // State selectors
    loading: '.loading',
    error: '.error',
    hidden: '.hidden',
    
    // Component selectors
    component: '.component',
    componentMounted: '.component--mounted'
};

/**
 * Data attributes used for component identification and configuration
 */
export const DATA_ATTRIBUTES = {
    // Component identification
    component: 'data-component',
    componentId: 'data-component-id',
    componentOptions: 'data-component-options',
    
    // App identification
    app: 'data-app',
    appSection: 'data-app-section',
    
    // State attributes
    state: 'data-state',
    loading: 'data-loading',
    error: 'data-error',
    
    // Action attributes
    action: 'data-action',
    target: 'data-target',
    trigger: 'data-trigger'
};

/**
 * Error messages and codes
 */
export const ERRORS = {
    // App errors
    APP_INIT_FAILED: 'Failed to initialize application',
    APP_ALREADY_INITIALIZED: 'Application already initialized',
    
    // Component errors
    COMPONENT_NOT_FOUND: 'Component not found',
    COMPONENT_MOUNT_FAILED: 'Failed to mount component',
    COMPONENT_ALREADY_MOUNTED: 'Component already mounted',
    
    // DOM errors
    ELEMENT_NOT_FOUND: 'Required DOM element not found',
    INVALID_SELECTOR: 'Invalid CSS selector',
    
    // State errors
    INVALID_STATE_KEY: 'Invalid state key',
    STATE_UPDATE_FAILED: 'Failed to update state',
    
    // Storage errors
    STORAGE_NOT_AVAILABLE: 'Local storage not available',
    STORAGE_QUOTA_EXCEEDED: 'Storage quota exceeded'
};

/**
 * Regular expressions for validation
 */
export const REGEX = {
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    phone: /^[\+]?[1-9][\d]{0,15}$/,
    url: /^https?:\/\/.+/,
    alphanumeric: /^[a-zA-Z0-9]+$/,
    whitespace: /\s+/g
};

/**
 * Environment detection
 */
export const ENV = {
    isBrowser: typeof window !== 'undefined',
    isNode: typeof process !== 'undefined' && process.versions && process.versions.node,
    isProduction: typeof process !== 'undefined' && process.env.NODE_ENV === 'production',
    isDevelopment: typeof process !== 'undefined' && process.env.NODE_ENV === 'development',
    
    // Feature detection
    hasLocalStorage: (() => {
        try {
            return typeof localStorage !== 'undefined';
        } catch {
            return false;
        }
    })(),
    
    hasSessionStorage: (() => {
        try {
            return typeof sessionStorage !== 'undefined';
        } catch {
            return false;
        }
    })(),
    
    hasWebGL: (() => {
        try {
            const canvas = document.createElement('canvas');
            return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
        } catch {
            return false;
        }
    })()
};

/**
 * Configuration management
 */
export class Config {
    constructor(initialConfig = {}) {
        this.config = { ...APP_CONFIG, ...initialConfig };
        this.listeners = new Map();
    }

    /**
     * Get configuration value
     */
    get(key, defaultValue = null) {
        return this.config[key] !== undefined ? this.config[key] : defaultValue;
    }

    /**
     * Set configuration value
     */
    set(key, value) {
        const oldValue = this.config[key];
        this.config[key] = value;
        
        // Notify listeners
        this.notifyChange(key, value, oldValue);
    }

    /**
     * Update multiple configuration values
     */
    update(updates) {
        Object.entries(updates).forEach(([key, value]) => {
            this.set(key, value);
        });
    }

    /**
     * Listen for configuration changes
     */
    onChange(key, callback) {
        if (!this.listeners.has(key)) {
            this.listeners.set(key, []);
        }
        this.listeners.get(key).push(callback);
        
        // Return unsubscribe function
        return () => {
            const callbacks = this.listeners.get(key);
            if (callbacks) {
                const index = callbacks.indexOf(callback);
                if (index > -1) {
                    callbacks.splice(index, 1);
                }
            }
        };
    }

    /**
     * Notify configuration change
     */
    notifyChange(key, newValue, oldValue) {
        const callbacks = this.listeners.get(key);
        if (callbacks) {
            callbacks.forEach(callback => {
                try {
                    callback(newValue, oldValue, key);
                } catch (error) {
                    console.error(`Error in config change listener for ${key}:`, error);
                }
            });
        }
    }

    /**
     * Reset configuration to defaults
     */
    reset() {
        this.config = { ...APP_CONFIG };
        this.notifyChange('*', this.config, {});
    }

    /**
     * Get all configuration
     */
    getAll() {
        return { ...this.config };
    }
}

// Create default config instance
export const config = new Config();

export default {
    APP_CONFIG,
    CSS_CLASSES,
    EVENTS,
    SELECTORS,
    DATA_ATTRIBUTES,
    ERRORS,
    REGEX,
    ENV,
    Config,
    config
};