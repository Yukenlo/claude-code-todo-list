import { DOM, Events, Utils } from './utils.js';

/**
 * Base Component class
 * Provides standard lifecycle methods and utilities for UI components
 */
export class Component {
    constructor(element, options = {}) {
        this.element = element;
        this.options = { ...this.getDefaultOptions(), ...options };
        this.isMounted = false;
        this.isDestroyed = false;
        this.eventCleanupFunctions = [];
        this.childComponents = new Map();
        
        // Generate unique component ID
        this.id = Utils.generateId('component');
        
        // Bind methods to preserve context
        this.handleDestroy = this.handleDestroy.bind(this);
    }

    /**
     * Get default options for the component
     * Override in child classes
     */
    getDefaultOptions() {
        return {};
    }

    /**
     * Mount the component
     */
    async mount(container) {
        if (this.isMounted) {
            console.warn(`Component ${this.constructor.name} already mounted`);
            return;
        }

        try {
            // Set container if provided
            if (container) {
                this.container = container;
            }

            // Run beforeMount hook
            await this.beforeMount();

            // Initialize component
            await this.init();

            // Render component
            await this.render();

            // Attach event listeners
            this.attachEvents();

            // Run mounted hook
            await this.mounted();

            this.isMounted = true;
            console.log(`Component ${this.constructor.name} mounted successfully`);
        } catch (error) {
            console.error(`Failed to mount component ${this.constructor.name}:`, error);
            throw error;
        }
    }

    /**
     * Unmount the component
     */
    async unmount() {
        if (!this.isMounted || this.isDestroyed) {
            return;
        }

        try {
            // Run beforeUnmount hook
            await this.beforeUnmount();

            // Unmount child components
            for (const [name, component] of this.childComponents) {
                try {
                    await component.unmount();
                } catch (error) {
                    console.error(`Error unmounting child component ${name}:`, error);
                }
            }

            // Detach event listeners
            this.detachEvents();

            // Clean up DOM
            this.cleanup();

            // Run unmounted hook
            await this.unmounted();

            this.isMounted = false;
            this.isDestroyed = true;
            
            console.log(`Component ${this.constructor.name} unmounted successfully`);
        } catch (error) {
            console.error(`Failed to unmount component ${this.constructor.name}:`, error);
            throw error;
        }
    }

    /**
     * Initialize component
     * Override in child classes
     */
    async init() {
        // Default implementation - override in child classes
    }

    /**
     * Render component
     * Override in child classes
     */
    async render() {
        // Default implementation - override in child classes
    }

    /**
     * Attach event listeners
     * Override in child classes
     */
    attachEvents() {
        // Default implementation - override in child classes
    }

    /**
     * Detach event listeners
     */
    detachEvents() {
        // Clean up all event listeners
        this.eventCleanupFunctions.forEach(cleanup => {
            try {
                cleanup();
            } catch (error) {
                console.error('Error cleaning up event listener:', error);
            }
        });
        this.eventCleanupFunctions = [];
    }

    /**
     * Clean up component resources
     * Override in child classes for custom cleanup
     */
    cleanup() {
        // Remove element from DOM if it was created by the component
        if (this.element && this.element.parentNode && this.createdElement) {
            DOM.remove(this.element);
        }
    }

    /**
     * Lifecycle hooks - override in child classes
     */
    async beforeMount() {
        // Hook called before mounting
    }

    async mounted() {
        // Hook called after mounting
    }

    async beforeUnmount() {
        // Hook called before unmounting
    }

    async unmounted() {
        // Hook called after unmounting
    }

    /**
     * Add event listener with automatic cleanup
     */
    addEventListener(element, event, handler, options = {}) {
        const cleanup = Events.on(element, event, handler, options);
        this.eventCleanupFunctions.push(cleanup);
        return cleanup;
    }

    /**
     * Add delegated event listener
     */
    addDelegatedEventListener(element, selector, event, handler) {
        const cleanup = Events.delegate(element, selector, event, handler);
        this.eventCleanupFunctions.push(cleanup);
        return cleanup;
    }

    /**
     * Register child component
     */
    registerChildComponent(name, component) {
        this.childComponents.set(name, component);
    }

    /**
     * Unregister child component
     */
    unregisterChildComponent(name) {
        this.childComponents.delete(name);
    }

    /**
     * Get child component
     */
    getChildComponent(name) {
        return this.childComponents.get(name);
    }

    /**
     * Update component options
     */
    updateOptions(newOptions) {
        this.options = { ...this.options, ...newOptions };
    }

    /**
     * Get option value
     */
    getOption(key, defaultValue = null) {
        return this.options[key] !== undefined ? this.options[key] : defaultValue;
    }

    /**
     * Set option value
     */
    setOption(key, value) {
        this.options[key] = value;
    }

    /**
     * Create element with component-specific utilities
     */
    createElement(tag, attributes = {}, content = '') {
        const element = DOM.create(tag, attributes, content);
        // Mark that this component created the element for cleanup
        this.createdElement = true;
        return element;
    }

    /**
     * Query element within component
     */
    query(selector) {
        return DOM.query(selector, this.element);
    }

    /**
     * Query all elements within component
     */
    queryAll(selector) {
        return DOM.queryAll(selector, this.element);
    }

    /**
     * Emit custom event
     */
    emit(eventName, detail = {}) {
        if (!this.element) return;

        const event = new CustomEvent(eventName, {
            detail: {
                component: this,
                ...detail
            },
            bubbles: true,
            cancelable: true
        });

        this.element.dispatchEvent(event);
    }

    /**
     * Listen for custom events on this component
     */
    on(eventName, handler) {
        return this.addEventListener(this.element, eventName, handler);
    }

    /**
     * Set loading state
     */
    setLoading(loading = true) {
        if (!this.element) return;
        
        DOM.toggleClass(this.element, 'loading', loading);
        this.element.setAttribute('aria-busy', loading);
    }

    /**
     * Set error state
     */
    setError(error = null) {
        if (!this.element) return;
        
        DOM.toggleClass(this.element, 'error', !!error);
        
        if (error) {
            this.element.setAttribute('aria-invalid', 'true');
            DOM.setData(this.element, 'error', error);
        } else {
            this.element.removeAttribute('aria-invalid');
            DOM.setData(this.element, 'error', '');
        }
    }

    /**
     * Show component
     */
    show() {
        if (!this.element) return;
        DOM.removeClass(this.element, 'hidden');
        this.element.style.display = '';
    }

    /**
     * Hide component
     */
    hide() {
        if (!this.element) return;
        DOM.addClass(this.element, 'hidden');
    }

    /**
     * Toggle component visibility
     */
    toggle(force) {
        if (!this.element) return;
        
        const isHidden = DOM.hasClass(this.element, 'hidden');
        const shouldShow = force !== undefined ? force : isHidden;
        
        if (shouldShow) {
            this.show();
        } else {
            this.hide();
        }
        
        return shouldShow;
    }

    /**
     * Check if component is visible
     */
    isVisible() {
        if (!this.element) return false;
        return !DOM.hasClass(this.element, 'hidden') && this.element.style.display !== 'none';
    }

    /**
     * Destroy component completely
     */
    destroy() {
        if (this.isDestroyed) return;
        
        // Unmount if still mounted
        if (this.isMounted) {
            this.unmount();
        }
        
        // Clear references
        this.element = null;
        this.container = null;
        this.childComponents.clear();
        
        console.log(`Component ${this.constructor.name} destroyed`);
    }
}

/**
 * Component factory for creating component instances
 */
export class ComponentFactory {
    constructor() {
        this.componentTypes = new Map();
    }

    /**
     * Register component type
     */
    register(name, ComponentClass) {
        if (typeof ComponentClass !== 'function') {
            throw new Error('Component class must be a constructor function');
        }
        
        this.componentTypes.set(name, ComponentClass);
        console.log(`Component type ${name} registered`);
    }

    /**
     * Create component instance
     */
    create(name, element, options = {}) {
        const ComponentClass = this.componentTypes.get(name);
        if (!ComponentClass) {
            throw new Error(`Component type ${name} not found`);
        }
        
        return new ComponentClass(element, options);
    }

    /**
     * Check if component type is registered
     */
    has(name) {
        return this.componentTypes.has(name);
    }

    /**
     * Get all registered component names
     */
    getRegisteredComponents() {
        return Array.from(this.componentTypes.keys());
    }
}

// Create default factory instance
export const componentFactory = new ComponentFactory();

export default {
    Component,
    ComponentFactory,
    componentFactory
};