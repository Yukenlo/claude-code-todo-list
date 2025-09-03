/**
 * Utility functions for DOM manipulation and common operations
 */

/**
 * DOM manipulation utilities
 */
export const DOM = {
    /**
     * Query selector with error handling
     */
    query(selector, context = document) {
        try {
            return context.querySelector(selector);
        } catch (error) {
            console.error(`Invalid selector: ${selector}`, error);
            return null;
        }
    },

    /**
     * Query all elements with error handling
     */
    queryAll(selector, context = document) {
        try {
            return Array.from(context.querySelectorAll(selector));
        } catch (error) {
            console.error(`Invalid selector: ${selector}`, error);
            return [];
        }
    },

    /**
     * Create element with attributes and content
     */
    create(tag, attributes = {}, content = '') {
        const element = document.createElement(tag);
        
        Object.entries(attributes).forEach(([key, value]) => {
            if (key === 'className') {
                element.className = value;
            } else if (key === 'innerHTML') {
                element.innerHTML = value;
            } else if (key === 'textContent') {
                element.textContent = value;
            } else {
                element.setAttribute(key, value);
            }
        });

        if (content) {
            element.textContent = content;
        }

        return element;
    },

    /**
     * Add class(es) to element
     */
    addClass(element, ...classes) {
        if (!element) return;
        element.classList.add(...classes);
    },

    /**
     * Remove class(es) from element
     */
    removeClass(element, ...classes) {
        if (!element) return;
        element.classList.remove(...classes);
    },

    /**
     * Toggle class on element
     */
    toggleClass(element, className, force) {
        if (!element) return;
        return element.classList.toggle(className, force);
    },

    /**
     * Check if element has class
     */
    hasClass(element, className) {
        if (!element) return false;
        return element.classList.contains(className);
    },

    /**
     * Get element data attribute
     */
    getData(element, key) {
        if (!element) return null;
        return element.dataset[key];
    },

    /**
     * Set element data attribute
     */
    setData(element, key, value) {
        if (!element) return;
        element.dataset[key] = value;
    },

    /**
     * Remove element from DOM
     */
    remove(element) {
        if (!element || !element.parentNode) return;
        element.parentNode.removeChild(element);
    },

    /**
     * Empty element content
     */
    empty(element) {
        if (!element) return;
        while (element.firstChild) {
            element.removeChild(element.firstChild);
        }
    }
};

/**
 * Event handling utilities
 */
export const Events = {
    /**
     * Add event listener with automatic cleanup tracking
     */
    on(element, event, handler, options = {}) {
        if (!element || typeof handler !== 'function') return;
        
        element.addEventListener(event, handler, options);
        
        // Return cleanup function
        return () => {
            element.removeEventListener(event, handler, options);
        };
    },

    /**
     * Add event listener that fires only once
     */
    once(element, event, handler, options = {}) {
        return Events.on(element, event, handler, { ...options, once: true });
    },

    /**
     * Event delegation
     */
    delegate(element, selector, event, handler) {
        return Events.on(element, event, (e) => {
            const target = e.target.closest(selector);
            if (target) {
                handler.call(target, e);
            }
        });
    },

    /**
     * Throttle event handler
     */
    throttle(handler, delay = 100) {
        let lastCall = 0;
        return function(...args) {
            const now = Date.now();
            if (now - lastCall >= delay) {
                lastCall = now;
                handler.apply(this, args);
            }
        };
    },

    /**
     * Debounce event handler
     */
    debounce(handler, delay = 100) {
        let timeoutId;
        return function(...args) {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
                handler.apply(this, args);
            }, delay);
        };
    }
};

/**
 * Type checking utilities
 */
export const Types = {
    isString(value) {
        return typeof value === 'string';
    },

    isNumber(value) {
        return typeof value === 'number' && !isNaN(value);
    },

    isBoolean(value) {
        return typeof value === 'boolean';
    },

    isObject(value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    },

    isArray(value) {
        return Array.isArray(value);
    },

    isFunction(value) {
        return typeof value === 'function';
    },

    isEmpty(value) {
        if (value === null || value === undefined) return true;
        if (Types.isString(value) || Types.isArray(value)) return value.length === 0;
        if (Types.isObject(value)) return Object.keys(value).length === 0;
        return false;
    }
};

/**
 * Data validation utilities
 */
export const Validation = {
    /**
     * Validate required fields
     */
    required(value) {
        return !Types.isEmpty(value);
    },

    /**
     * Validate string length
     */
    stringLength(value, min = 0, max = Infinity) {
        if (!Types.isString(value)) return false;
        return value.length >= min && value.length <= max;
    },

    /**
     * Validate number range
     */
    numberRange(value, min = -Infinity, max = Infinity) {
        if (!Types.isNumber(value)) return false;
        return value >= min && value <= max;
    },

    /**
     * Simple email validation
     */
    email(value) {
        if (!Types.isString(value)) return false;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(value);
    }
};

/**
 * Storage utilities
 */
export const Storage = {
    /**
     * Get item from localStorage with JSON parsing
     */
    get(key) {
        try {
            const value = localStorage.getItem(key);
            return value ? JSON.parse(value) : null;
        } catch (error) {
            console.error(`Failed to get storage item ${key}:`, error);
            return null;
        }
    },

    /**
     * Set item in localStorage with JSON serialization
     */
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error(`Failed to set storage item ${key}:`, error);
            return false;
        }
    },

    /**
     * Remove item from localStorage
     */
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error(`Failed to remove storage item ${key}:`, error);
            return false;
        }
    },

    /**
     * Clear all localStorage
     */
    clear() {
        try {
            localStorage.clear();
            return true;
        } catch (error) {
            console.error('Failed to clear storage:', error);
            return false;
        }
    }
};

/**
 * Common utility functions
 */
export const Utils = {
    /**
     * Generate unique ID
     */
    generateId(prefix = 'id') {
        return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    },

    /**
     * Deep clone object
     */
    deepClone(obj) {
        if (obj === null || typeof obj !== 'object') return obj;
        if (obj instanceof Date) return new Date(obj);
        if (obj instanceof Array) return obj.map(Utils.deepClone);
        if (typeof obj === 'object') {
            const cloned = {};
            Object.keys(obj).forEach(key => {
                cloned[key] = Utils.deepClone(obj[key]);
            });
            return cloned;
        }
    },

    /**
     * Format date to string
     */
    formatDate(date, format = 'YYYY-MM-DD') {
        if (!(date instanceof Date)) return '';
        
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');

        return format
            .replace('YYYY', year)
            .replace('MM', month)
            .replace('DD', day)
            .replace('HH', hours)
            .replace('mm', minutes)
            .replace('ss', seconds);
    },

    /**
     * Capitalize first letter
     */
    capitalize(str) {
        if (!Types.isString(str)) return '';
        return str.charAt(0).toUpperCase() + str.slice(1);
    },

    /**
     * Escape HTML
     */
    escapeHtml(str) {
        if (!Types.isString(str)) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
};

// Export all utilities for global usage
export default {
    DOM,
    Events,
    Types,
    Validation,
    Storage,
    Utils
};