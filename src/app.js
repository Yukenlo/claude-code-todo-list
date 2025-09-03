/**
 * Main Application Class
 * Manages application lifecycle, state, and component coordination
 */
class App {
    constructor() {
        this.state = new Map();
        this.components = new Map();
        this.eventListeners = new Map();
        this.isInitialized = false;
        this.isDestroyed = false;
        
        // Bind methods to preserve context
        this.handleDOMContentLoaded = this.handleDOMContentLoaded.bind(this);
        this.handleBeforeUnload = this.handleBeforeUnload.bind(this);
        this.handleError = this.handleError.bind(this);
    }

    /**
     * Initialize the application
     * Sets up DOM ready handling and global error handling
     */
    async init() {
        if (this.isInitialized) {
            console.warn('App already initialized');
            return;
        }

        try {
            // Set up global error handling
            this.setupErrorHandling();

            // Check if DOM is already loaded
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', this.handleDOMContentLoaded);
            } else {
                // DOM is already loaded
                await this.handleDOMContentLoaded();
            }

            // Set up cleanup on page unload
            window.addEventListener('beforeunload', this.handleBeforeUnload);

            this.isInitialized = true;
            console.log('App initialized successfully');
        } catch (error) {
            this.handleError('Failed to initialize app', error);
        }
    }

    /**
     * Handle DOM content loaded event
     */
    async handleDOMContentLoaded() {
        if (this.isDestroyed) return;

        try {
            console.log('DOM ready, starting app initialization');
            
            // Initialize core systems
            await this.initializeCore();
            
            // Initialize components
            await this.initializeComponents();
            
            // Emit app ready event
            this.emit('app:ready');
            
            console.log('App startup complete');
        } catch (error) {
            this.handleError('Failed during DOM ready handling', error);
        }
    }

    /**
     * Initialize core application systems
     */
    async initializeCore() {
        // Initialize state management
        this.initializeState();
        
        // Set up component registry
        this.initializeComponentRegistry();
        
        // Initialize storage and services
        await this.initializeServices();
        
        console.log('Core systems initialized');
    }

    /**
     * Initialize state management system
     */
    initializeState() {
        // Initialize default state
        this.setState('app', {
            ready: false,
            loading: false,
            error: null
        });

        // Set up state change notifications
        this.on('state:change', (key, value, oldValue) => {
            console.log(`State changed: ${key}`, { oldValue, newValue: value });
        });

        console.log('State management initialized');
    }

    /**
     * Initialize component registry and lifecycle management
     */
    initializeComponentRegistry() {
        // Component lifecycle hooks
        this.componentHooks = {
            beforeMount: [],
            mounted: [],
            beforeUpdate: [],
            updated: [],
            beforeUnmount: [],
            unmounted: []
        };

        console.log('Component registry initialized');
    }

    /**
     * Initialize services (storage, todo service, etc.)
     */
    async initializeServices() {
        try {
            // Dynamic import to avoid circular dependencies
            const { todoService } = await import('./services/todoService.js');
            
            // Initialize todo service (which initializes storage)
            await todoService.initialize();
            
            // Store service references
            this.services = {
                todos: todoService
            };
            
            // Subscribe to todo changes to update app state
            todoService.subscribe((event) => {
                this.emit('todos:change', event);
            });
            
            console.log('Services initialized successfully');
        } catch (error) {
            this.handleError('Failed to initialize services', error);
            throw error;
        }
    }

    /**
     * Initialize and mount components
     */
    async initializeComponents() {
        try {
            // This will be extended when components are added
            console.log('Components initialization placeholder');
            
            // Mark app as ready
            this.setState('app', { ...this.getState('app'), ready: true });
        } catch (error) {
            this.handleError('Failed to initialize components', error);
        }
    }

    /**
     * Set state value
     */
    setState(key, value) {
        const oldValue = this.state.get(key);
        this.state.set(key, value);
        this.emit('state:change', key, value, oldValue);
    }

    /**
     * Get state value
     */
    getState(key) {
        return this.state.get(key);
    }

    /**
     * Register a component
     */
    registerComponent(name, component) {
        if (this.components.has(name)) {
            console.warn(`Component ${name} already registered, replacing`);
        }
        
        this.components.set(name, component);
        console.log(`Component ${name} registered`);
    }

    /**
     * Get registered component
     */
    getComponent(name) {
        return this.components.get(name);
    }

    /**
     * Get service instance
     */
    getService(name) {
        return this.services && this.services[name];
    }

    /**
     * Mount a component
     */
    async mountComponent(name, element) {
        const component = this.getComponent(name);
        if (!component) {
            throw new Error(`Component ${name} not found`);
        }

        try {
            // Run beforeMount hooks
            await this.runComponentHooks('beforeMount', component, element);
            
            // Mount the component
            if (typeof component.mount === 'function') {
                await component.mount(element);
            }
            
            // Run mounted hooks
            await this.runComponentHooks('mounted', component, element);
            
            console.log(`Component ${name} mounted successfully`);
        } catch (error) {
            this.handleError(`Failed to mount component ${name}`, error);
        }
    }

    /**
     * Unmount a component
     */
    async unmountComponent(name, element) {
        const component = this.getComponent(name);
        if (!component) {
            return; // Component not found, nothing to unmount
        }

        try {
            // Run beforeUnmount hooks
            await this.runComponentHooks('beforeUnmount', component, element);
            
            // Unmount the component
            if (typeof component.unmount === 'function') {
                await component.unmount(element);
            }
            
            // Run unmounted hooks
            await this.runComponentHooks('unmounted', component, element);
            
            console.log(`Component ${name} unmounted successfully`);
        } catch (error) {
            this.handleError(`Failed to unmount component ${name}`, error);
        }
    }

    /**
     * Run component lifecycle hooks
     */
    async runComponentHooks(hookName, component, element) {
        const hooks = this.componentHooks[hookName] || [];
        for (const hook of hooks) {
            try {
                await hook(component, element);
            } catch (error) {
                console.error(`Error in ${hookName} hook:`, error);
            }
        }
    }

    /**
     * Add component lifecycle hook
     */
    addComponentHook(hookName, callback) {
        if (!this.componentHooks[hookName]) {
            this.componentHooks[hookName] = [];
        }
        this.componentHooks[hookName].push(callback);
    }

    /**
     * Simple event emitter implementation
     */
    on(event, callback) {
        if (!this.eventListeners.has(event)) {
            this.eventListeners.set(event, []);
        }
        this.eventListeners.get(event).push(callback);
    }

    /**
     * Remove event listener
     */
    off(event, callback) {
        if (!this.eventListeners.has(event)) return;
        
        const listeners = this.eventListeners.get(event);
        const index = listeners.indexOf(callback);
        if (index > -1) {
            listeners.splice(index, 1);
        }
    }

    /**
     * Emit event
     */
    emit(event, ...args) {
        if (!this.eventListeners.has(event)) return;
        
        const listeners = this.eventListeners.get(event);
        listeners.forEach(callback => {
            try {
                callback(...args);
            } catch (error) {
                console.error(`Error in event listener for ${event}:`, error);
            }
        });
    }

    /**
     * Set up global error handling
     */
    setupErrorHandling() {
        // Handle uncaught errors
        window.addEventListener('error', (event) => {
            this.handleError('Uncaught error', event.error);
        });

        // Handle unhandled promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            this.handleError('Unhandled promise rejection', event.reason);
        });

        console.log('Global error handling set up');
    }

    /**
     * Handle errors with logging and user notification
     */
    handleError(message, error) {
        console.error(message, error);
        
        // Update app state to reflect error
        const appState = this.getState('app') || {};
        this.setState('app', { ...appState, error: { message, error } });
        
        // Emit error event for components to handle
        this.emit('app:error', { message, error });
    }

    /**
     * Handle before unload cleanup
     */
    handleBeforeUnload() {
        this.destroy();
    }

    /**
     * Clean up application resources
     */
    destroy() {
        if (this.isDestroyed) return;

        try {
            console.log('Destroying app');

            // Unmount all components
            this.components.forEach(async (component, name) => {
                try {
                    if (typeof component.unmount === 'function') {
                        await component.unmount();
                    }
                } catch (error) {
                    console.error(`Error unmounting component ${name}:`, error);
                }
            });

            // Clear all event listeners
            this.eventListeners.clear();

            // Remove global event listeners
            document.removeEventListener('DOMContentLoaded', this.handleDOMContentLoaded);
            window.removeEventListener('beforeunload', this.handleBeforeUnload);

            // Clear state
            this.state.clear();
            this.components.clear();

            this.isDestroyed = true;
            console.log('App destroyed successfully');
        } catch (error) {
            console.error('Error during app destruction:', error);
        }
    }

    /**
     * Get app readiness status
     */
    isReady() {
        const appState = this.getState('app');
        return appState && appState.ready === true;
    }

    /**
     * Set loading state
     */
    setLoading(loading) {
        const appState = this.getState('app') || {};
        this.setState('app', { ...appState, loading });
    }

    /**
     * Clear error state
     */
    clearError() {
        const appState = this.getState('app') || {};
        this.setState('app', { ...appState, error: null });
    }
}

/**
 * Create and export singleton app instance
 */
const app = new App();

/**
 * Auto-initialize when script loads
 */
if (typeof window !== 'undefined') {
    // Initialize app when script loads
    app.init().catch(error => {
        console.error('Failed to initialize app:', error);
    });
}

// Export for module usage or global access
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { App, app };
} else if (typeof window !== 'undefined') {
    window.App = App;
    window.app = app;
}