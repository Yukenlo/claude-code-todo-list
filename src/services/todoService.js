/**
 * Todo Service Layer
 * 
 * Provides a high-level API for todo operations that integrates
 * the storage layer with the application business logic.
 */

import { storage } from '../storage/localStorage.js';
import { createTodo, updateTodo, validateTodo } from '../models/todo.js';

class TodoService {
    constructor() {
        this.initialized = false;
        this.cache = [];
        this.subscribers = new Set();
    }

    /**
     * Initialize the todo service
     */
    async initialize() {
        if (this.initialized) return;

        try {
            // Initialize storage layer
            await storage.initialize();
            
            // Load existing todos
            this.cache = await storage.loadTodos();
            
            this.initialized = true;
            console.log(`TodoService initialized with ${this.cache.length} todos`);
        } catch (error) {
            console.error('Failed to initialize TodoService:', error);
            throw error;
        }
    }

    /**
     * Get all todos
     */
    async getAllTodos() {
        await this._ensureInitialized();
        return [...this.cache]; // Return defensive copy
    }

    /**
     * Get todo by ID
     */
    async getTodoById(id) {
        await this._ensureInitialized();
        return this.cache.find(todo => todo.id === id) || null;
    }

    /**
     * Add a new todo
     */
    async addTodo(text, options = {}) {
        await this._ensureInitialized();

        if (!text || text.trim().length === 0) {
            throw new Error('Todo text cannot be empty');
        }

        const todo = createTodo(text.trim(), options);
        
        // Validate the todo
        const validation = validateTodo(todo);
        if (!validation.valid) {
            throw new Error(`Invalid todo: ${validation.errors.join(', ')}`);
        }

        // Add to cache
        this.cache.push(todo);
        
        // Persist to storage
        await this._persistTodos();
        
        // Notify subscribers
        this._notifySubscribers('add', todo);
        
        return todo;
    }

    /**
     * Update an existing todo
     */
    async updateTodoById(id, updates) {
        await this._ensureInitialized();

        const index = this.cache.findIndex(todo => todo.id === id);
        if (index === -1) {
            throw new Error(`Todo with id ${id} not found`);
        }

        const oldTodo = this.cache[index];
        const updatedTodo = updateTodo(oldTodo, updates);
        
        // Validate the updated todo
        const validation = validateTodo(updatedTodo);
        if (!validation.valid) {
            throw new Error(`Invalid todo update: ${validation.errors.join(', ')}`);
        }

        // Update cache
        this.cache[index] = updatedTodo;
        
        // Persist to storage
        await this._persistTodos();
        
        // Notify subscribers
        this._notifySubscribers('update', updatedTodo, oldTodo);
        
        return updatedTodo;
    }

    /**
     * Delete a todo by ID
     */
    async deleteTodoById(id) {
        await this._ensureInitialized();

        const index = this.cache.findIndex(todo => todo.id === id);
        if (index === -1) {
            throw new Error(`Todo with id ${id} not found`);
        }

        const deletedTodo = this.cache.splice(index, 1)[0];
        
        // Persist to storage
        await this._persistTodos();
        
        // Notify subscribers
        this._notifySubscribers('delete', deletedTodo);
        
        return deletedTodo;
    }

    /**
     * Toggle todo completion status
     */
    async toggleTodoById(id) {
        await this._ensureInitialized();
        
        const todo = await this.getTodoById(id);
        if (!todo) {
            throw new Error(`Todo with id ${id} not found`);
        }

        return await this.updateTodoById(id, { completed: !todo.completed });
    }

    /**
     * Clear all completed todos
     */
    async clearCompleted() {
        await this._ensureInitialized();

        const completedTodos = this.cache.filter(todo => todo.completed);
        this.cache = this.cache.filter(todo => !todo.completed);
        
        // Persist to storage
        await this._persistTodos();
        
        // Notify subscribers
        this._notifySubscribers('clear', completedTodos);
        
        return completedTodos;
    }

    /**
     * Clear all todos
     */
    async clearAll() {
        await this._ensureInitialized();

        const allTodos = [...this.cache];
        this.cache = [];
        
        // Clear storage
        await storage.clearTodos();
        
        // Notify subscribers
        this._notifySubscribers('clearAll', allTodos);
        
        return allTodos;
    }

    /**
     * Get todos by filter
     */
    async getTodosByFilter(filter) {
        await this._ensureInitialized();

        switch (filter) {
            case 'active':
                return this.cache.filter(todo => !todo.completed);
            case 'completed':
                return this.cache.filter(todo => todo.completed);
            case 'all':
            default:
                return [...this.cache];
        }
    }

    /**
     * Get todo statistics
     */
    async getStats() {
        await this._ensureInitialized();

        const total = this.cache.length;
        const completed = this.cache.filter(todo => todo.completed).length;
        const active = total - completed;

        return {
            total,
            completed,
            active,
            completionPercentage: total > 0 ? Math.round((completed / total) * 100) : 0
        };
    }

    /**
     * Subscribe to todo changes
     */
    subscribe(callback) {
        if (typeof callback !== 'function') {
            throw new Error('Callback must be a function');
        }
        
        this.subscribers.add(callback);
        
        // Return unsubscribe function
        return () => {
            this.subscribers.delete(callback);
        };
    }

    /**
     * Get storage information
     */
    async getStorageInfo() {
        await this._ensureInitialized();
        return await storage.getStorageInfo();
    }

    // Private methods

    async _ensureInitialized() {
        if (!this.initialized) {
            await this.initialize();
        }
    }

    async _persistTodos() {
        try {
            if (this.cache.length > 100) {
                // Use batch save for large datasets
                await storage.batchSaveTodos(this.cache);
            } else {
                await storage.saveTodos(this.cache);
            }
        } catch (error) {
            console.error('Failed to persist todos:', error);
            throw error;
        }
    }

    _notifySubscribers(action, data, oldData = null) {
        const event = {
            action,
            data,
            oldData,
            timestamp: Date.now(),
            totalCount: this.cache.length
        };

        this.subscribers.forEach(callback => {
            try {
                callback(event);
            } catch (error) {
                console.error('Error in todo service subscriber:', error);
            }
        });
    }
}

// Export singleton instance
export const todoService = new TodoService();
export default todoService;