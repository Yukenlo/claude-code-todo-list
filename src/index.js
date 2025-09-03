/**
 * Main entry point for the Todo List Application
 * This file orchestrates the initialization of all application modules
 */

// Import all modules
import { App } from './app.js';
import { Component, ComponentFactory, componentFactory } from './component.js';
import { DOM, Events, Types, Validation, Storage, Utils } from './utils.js';
import { config, EVENTS, CSS_CLASSES, SELECTORS, DATA_ATTRIBUTES } from './config.js';

/**
 * Main Application Module
 * Provides the primary interface for initializing and managing the application
 */
class TodoApp {
    constructor() {
        this.app = new App();
        this.componentFactory = componentFactory;
        this.isInitialized = false;
        
        // Bind methods
        this.handleError = this.handleError.bind(this);
        this.handleReady = this.handleReady.bind(this);
    }

    /**
     * Initialize the Todo application
     */
    async init(options = {}) {
        if (this.isInitialized) {
            console.warn('TodoApp already initialized');
            return;
        }

        try {
            console.log('Initializing TodoApp...');

            // Update configuration with user options
            if (options.config) {
                config.update(options.config);
            }

            // Set up global event listeners
            this.setupGlobalEventListeners();

            // Initialize the core app
            await this.app.init();

            // Wait for app to be ready
            await this.waitForAppReady();

            // Auto-mount components
            await this.autoMountComponents();

            this.isInitialized = true;
            console.log('TodoApp initialized successfully');

            // Emit ready event
            this.emit(EVENTS.APP_READY, { app: this });

        } catch (error) {
            this.handleError('Failed to initialize TodoApp', error);
            throw error;
        }
    }

    /**
     * Set up global event listeners
     */
    setupGlobalEventListeners() {
        // Listen for app events
        this.app.on(EVENTS.APP_READY, this.handleReady);
        this.app.on(EVENTS.APP_ERROR, this.handleError);

        // Listen for component auto-mount requests
        document.addEventListener('DOMContentLoaded', () => {
            this.autoMountComponents();
        });

        console.log('Global event listeners set up');
    }

    /**
     * Handle app ready event
     */
    handleReady() {
        console.log('Core app is ready');
        document.body.classList.add('app-ready');
    }

    /**
     * Handle application errors
     */
    handleError(message, error) {
        console.error(message, error);
        document.body.classList.add('app-error');
        
        // Show user-friendly error message
        this.showErrorMessage(message);
    }

    /**
     * Wait for app to be ready
     */
    async waitForAppReady(timeout = 10000) {
        return new Promise((resolve, reject) => {
            const checkReady = () => {
                if (this.app.isReady()) {
                    resolve();
                } else {
                    setTimeout(checkReady, 100);
                }
            };

            // Set timeout
            setTimeout(() => {
                reject(new Error('App ready timeout'));
            }, timeout);

            checkReady();
        });
    }

    /**
     * Auto-mount components found in the DOM
     */
    async autoMountComponents() {
        try {
            console.log('Auto-mounting components...');

            // Find all elements with component data attribute
            const componentElements = DOM.queryAll(`[${DATA_ATTRIBUTES.component}]`);

            for (const element of componentElements) {
                await this.mountComponentFromElement(element);
            }

            console.log(`Auto-mounted ${componentElements.length} components`);
        } catch (error) {
            console.error('Error during auto-mount:', error);
        }
    }

    /**
     * Mount component from DOM element
     */
    async mountComponentFromElement(element) {
        try {
            const componentType = DOM.getData(element, 'component');
            if (!componentType) {
                console.warn('Element missing component type:', element);
                return;
            }

            // Parse component options
            let options = {};
            const optionsData = DOM.getData(element, 'component-options');
            if (optionsData) {
                try {
                    options = JSON.parse(optionsData);
                } catch (error) {
                    console.warn('Invalid component options JSON:', optionsData);
                }
            }

            // Create and mount component
            await this.createComponent(componentType, element, options);
            
        } catch (error) {
            console.error('Failed to mount component from element:', element, error);
            DOM.addClass(element, CSS_CLASSES.error);
        }
    }

    /**
     * Create and register a component
     */
    async createComponent(type, element, options = {}) {
        try {
            // Create component instance
            const component = this.componentFactory.create(type, element, options);
            
            // Register with app
            const componentId = DOM.getData(element, 'component-id') || Utils.generateId(type);
            this.app.registerComponent(componentId, component);
            
            // Mount component
            await this.app.mountComponent(componentId, element);
            
            console.log(`Component ${type} created and mounted with ID: ${componentId}`);
            return component;
            
        } catch (error) {
            console.error(`Failed to create component ${type}:`, error);
            throw error;
        }
    }

    /**
     * Register a component type
     */
    registerComponent(name, ComponentClass) {
        this.componentFactory.register(name, ComponentClass);
        console.log(`Component type ${name} registered`);
    }

    /**
     * Get app state
     */
    getState(key) {
        return this.app.getState(key);
    }

    /**
     * Set app state
     */
    setState(key, value) {
        this.app.setState(key, value);
    }

    /**
     * Listen for app events
     */
    on(event, callback) {
        return this.app.on(event, callback);
    }

    /**
     * Emit app event
     */
    emit(event, ...args) {
        return this.app.emit(event, ...args);
    }

    /**
     * Show error message to user
     */
    showErrorMessage(message) {
        // Create or update error display
        let errorElement = DOM.query('#app-error-message');
        if (!errorElement) {
            errorElement = DOM.create('div', {
                id: 'app-error-message',
                className: 'error-message',
                role: 'alert',
                'aria-live': 'assertive'
            });
            document.body.appendChild(errorElement);
        }

        errorElement.textContent = message;
        DOM.removeClass(errorElement, CSS_CLASSES.hidden);

        // Auto-hide after 5 seconds
        setTimeout(() => {
            DOM.addClass(errorElement, CSS_CLASSES.hidden);
        }, 5000);
    }

    /**
     * Destroy the application
     */
    async destroy() {
        try {
            console.log('Destroying TodoApp...');
            
            // Destroy core app
            await this.app.destroy();
            
            // Clear references
            this.isInitialized = false;
            
            console.log('TodoApp destroyed');
        } catch (error) {
            console.error('Error destroying TodoApp:', error);
        }
    }
}

/**
 * Create global app instance
 */
const todoApp = new TodoApp();

/**
 * Auto-initialize if in browser environment
 */
if (typeof window !== 'undefined') {
    // Auto-initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            todoApp.init().catch(error => {
                console.error('Auto-initialization failed:', error);
            });
        });
    } else {
        // DOM already loaded
        todoApp.init().catch(error => {
            console.error('Auto-initialization failed:', error);
        });
    }

    // Export to global scope
    window.TodoApp = TodoApp;
    window.todoApp = todoApp;
    
    // Export utilities to global scope for easy access
    window.TodoUtils = {
        DOM,
        Events,
        Types,
        Validation,
        Storage,
        Utils
    };
}

// ES Module exports
export {
    TodoApp,
    todoApp,
    App,
    Component,
    ComponentFactory,
    componentFactory,
    DOM,
    Events,
    Types,
    Validation,
    Storage,
    Utils,
    config,
    EVENTS,
    CSS_CLASSES,
    SELECTORS,
    DATA_ATTRIBUTES
};

// Default export
export default todoApp;