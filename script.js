/**
 * Main Script for Todo List Application
 * 
 * This file serves as the entry point and UI controller for the todo application,
 * connecting the HTML interface with the underlying app architecture.
 */

// Dynamic import to handle module loading
let todoService = null;

async function initializeService() {
    try {
        const module = await import('./src/services/todoService.js');
        todoService = module.todoService;
        return todoService;
    } catch (error) {
        console.error('Failed to load todo service:', error);
        throw error;
    }
}

/**
 * TodoUI Class
 * Handles all UI interactions and DOM manipulation
 */
class TodoUI {
    constructor() {
        this.initialized = false;
        this.currentFilter = 'all';
        
        // DOM element references
        this.elements = {
            form: null,
            input: null,
            todoList: null,
            emptyState: null,
            noResultsState: null,
            filterButtons: null,
            clearCompletedBtn: null,
            totalCount: null,
            pendingCount: null,
            completedCount: null,
            template: null
        };
        
        // Bind methods to preserve context
        this.handleFormSubmit = this.handleFormSubmit.bind(this);
        this.handleFilterChange = this.handleFilterChange.bind(this);
        this.handleClearCompleted = this.handleClearCompleted.bind(this);
        this.handleTodoAction = this.handleTodoAction.bind(this);
    }

    /**
     * Initialize the UI
     */
    async init() {
        if (this.initialized) return;

        try {
            // Wait for DOM to be ready
            if (document.readyState === 'loading') {
                await new Promise(resolve => {
                    document.addEventListener('DOMContentLoaded', resolve);
                });
            }

            // Cache DOM elements
            this.cacheElements();
            
            // Validate required elements
            this.validateElements();
            
            // Set up event listeners
            this.setupEventListeners();
            
            // Initialize todo service
            await initializeService();
            await todoService.initialize();
            
            // Subscribe to todo changes
            todoService.subscribe(this.handleTodoChange.bind(this));
            
            // Load and display existing todos
            await this.loadAndDisplayTodos();
            
            this.initialized = true;
            console.log('TodoUI initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize TodoUI:', error);
            this.showError('Failed to initialize application. Please refresh the page.');
        }
    }

    /**
     * Cache DOM elements for performance
     */
    cacheElements() {
        this.elements.form = document.querySelector('.todo-form');
        this.elements.input = document.getElementById('todo-input');
        this.elements.todoList = document.getElementById('todo-list');
        this.elements.emptyState = document.getElementById('empty-state');
        this.elements.noResultsState = document.getElementById('no-results-state');
        this.elements.filterButtons = document.querySelectorAll('.filter-btn');
        this.elements.clearCompletedBtn = document.querySelector('.clear-completed-btn');
        this.elements.totalCount = document.getElementById('total-count');
        this.elements.pendingCount = document.getElementById('pending-count');
        this.elements.completedCount = document.getElementById('completed-count');
        this.elements.template = document.getElementById('todo-item-template');
    }

    /**
     * Validate that required elements exist
     */
    validateElements() {
        const required = ['form', 'input', 'todoList', 'template'];
        const missing = required.filter(key => !this.elements[key]);
        
        if (missing.length > 0) {
            throw new Error(`Missing required DOM elements: ${missing.join(', ')}`);
        }
    }

    /**
     * Set up all event listeners
     */
    setupEventListeners() {
        // Form submission
        this.elements.form.addEventListener('submit', this.handleFormSubmit);
        
        // Global keyboard shortcuts
        document.addEventListener('keydown', this.handleGlobalKeydown.bind(this));
        
        // Input specific keyboard events
        this.elements.input.addEventListener('keydown', this.handleInputKeydown.bind(this));
        
        // Filter buttons
        this.elements.filterButtons.forEach(button => {
            button.addEventListener('click', this.handleFilterChange);
        });
        
        // Clear completed button
        if (this.elements.clearCompletedBtn) {
            this.elements.clearCompletedBtn.addEventListener('click', this.handleClearCompleted);
        }
        
        // Todo list actions (using event delegation)
        this.elements.todoList.addEventListener('click', this.handleTodoAction);
        this.elements.todoList.addEventListener('change', this.handleTodoAction);
        this.elements.todoList.addEventListener('keydown', this.handleTodoAction);
        
        // Auto-focus input on page load
        this.focusInput();
    }

    /**
     * Handle global keyboard shortcuts
     */
    handleGlobalKeydown(event) {
        // Focus input when typing anywhere (if not in input field)
        if (
            !event.target.closest('input, textarea, button, [contenteditable]') &&
            event.key.match(/^[a-zA-Z0-9]$/) &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey
        ) {
            this.elements.input.focus();
            return;
        }
        
        // Global shortcuts
        if (event.ctrlKey || event.metaKey) {
            switch (event.key) {
                case '/':
                    event.preventDefault();
                    this.elements.input.focus();
                    break;
                case 'k':
                    event.preventDefault();
                    this.elements.input.focus();
                    break;
            }
        }
        
        // Escape to clear focus and input
        if (event.key === 'Escape') {
            if (document.activeElement === this.elements.input) {
                this.elements.input.blur();
                this.elements.input.value = '';
                this.clearInputError();
            }
        }
    }

    /**
     * Handle input-specific keyboard events
     */
    handleInputKeydown(event) {
        // Enter to submit (already handled by form submission)
        // Escape to clear
        if (event.key === 'Escape') {
            this.elements.input.value = '';
            this.elements.input.blur();
            this.clearInputError();
        }
    }

    /**
     * Focus input field
     */
    focusInput() {
        // Small delay to ensure DOM is ready
        setTimeout(() => {
            this.elements.input.focus();
        }, 100);
    }

    /**
     * Handle form submission (Create functionality)
     */
    async handleFormSubmit(event) {
        event.preventDefault();
        
        const text = this.elements.input.value.trim();
        if (!text) {
            this.showInputError('Please enter a todo item');
            return;
        }

        try {
            this.setLoading(true);
            await todoService.addTodo(text);
            
            // Clear input with animation
            this.elements.input.classList.add('pulse-success');
            setTimeout(() => {
                this.elements.input.classList.remove('pulse-success');
            }, 600);
            
            this.elements.input.value = '';
            this.clearInputError();
            
            // Show success notification
            this.showNotification('Todo added successfully!', 'success');
            
            // Focus back on input for quick entry
            this.elements.input.focus();
            
        } catch (error) {
            console.error('Failed to add todo:', error);
            this.showInputError('Failed to add todo. Please try again.');
            this.showNotification('Failed to add todo', 'error');
        } finally {
            this.setLoading(false);
        }
    }

    /**
     * Handle filter button changes
     */
    handleFilterChange(event) {
        const filter = event.target.dataset.filter;
        if (!filter || filter === this.currentFilter) return;

        // Update filter state
        this.currentFilter = filter;
        
        // Update button states
        this.elements.filterButtons.forEach(btn => {
            const isActive = btn.dataset.filter === filter;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', isActive.toString());
        });
        
        // Re-render todos with new filter
        this.renderTodos();
    }

    /**
     * Handle clear completed button
     */
    async handleClearCompleted() {
        try {
            this.setLoading(true);
            await todoService.clearCompleted();
        } catch (error) {
            console.error('Failed to clear completed todos:', error);
            this.showError('Failed to clear completed todos');
        } finally {
            this.setLoading(false);
        }
    }

    /**
     * Handle todo actions (toggle, edit, delete)
     */
    async handleTodoAction(event) {
        const todoItem = event.target.closest('.todo-item');
        if (!todoItem) return;

        const todoId = todoItem.dataset.todoId;
        if (!todoId) return;

        try {
            // Handle checkbox toggle
            if (event.target.classList.contains('todo-checkbox') && event.type === 'change') {
                // Add loading animation
                todoItem.classList.add('todo-item-loading');
                
                // Add completion animation
                if (event.target.checked) {
                    todoItem.classList.add('todo-item-completion');
                    this.showNotification('Todo completed!', 'success');
                    setTimeout(() => {
                        todoItem.classList.remove('todo-item-completion');
                    }, 350);
                }
                
                await todoService.toggleTodoById(todoId);
                todoItem.classList.remove('todo-item-loading');
            }
            
            // Handle edit button
            else if (event.target.closest('.edit-btn') && event.type === 'click') {
                this.startEditingTodo(todoItem);
            }
            
            // Handle delete button
            else if (event.target.closest('.delete-btn') && event.type === 'click') {
                await this.deleteTodo(todoId, todoItem);
            }
            
            // Handle edit input
            else if (event.target.classList.contains('todo-edit-input')) {
                if (event.type === 'keydown') {
                    if (event.key === 'Enter') {
                        await this.saveEditedTodo(todoItem, todoId);
                    } else if (event.key === 'Escape') {
                        this.cancelEditingTodo(todoItem);
                    }
                }
            }
            
            // Handle keyboard shortcuts for todo items
            else if (event.type === 'keydown' && todoItem.matches(':focus-within')) {
                switch (event.key) {
                    case 'Delete':
                    case 'Backspace':
                        event.preventDefault();
                        await this.deleteTodo(todoId, todoItem);
                        break;
                    case 'Enter':
                        event.preventDefault();
                        const checkbox = todoItem.querySelector('.todo-checkbox');
                        if (checkbox) {
                            checkbox.click();
                        }
                        break;
                }
            }
            
        } catch (error) {
            console.error('Failed to perform todo action:', error);
            this.showNotification('Action failed. Please try again.', 'error');
        }
    }

    /**
     * Start editing a todo item
     */
    startEditingTodo(todoItem) {
        const textSpan = todoItem.querySelector('.todo-text');
        const editInput = todoItem.querySelector('.todo-edit-input');
        
        if (!textSpan || !editInput) return;

        // Store original text for cancel functionality
        editInput.dataset.originalText = textSpan.textContent;
        editInput.value = textSpan.textContent;
        
        // Toggle visibility
        textSpan.hidden = true;
        editInput.hidden = false;
        editInput.focus();
        editInput.select();
        
        // Add editing class
        todoItem.classList.add('editing');
    }

    /**
     * Save edited todo
     */
    async saveEditedTodo(todoItem, todoId) {
        const editInput = todoItem.querySelector('.todo-edit-input');
        const newText = editInput.value.trim();
        
        if (!newText) {
            this.showError('Todo text cannot be empty');
            return;
        }

        try {
            await todoService.updateTodoById(todoId, { text: newText });
            this.finishEditingTodo(todoItem);
            
        } catch (error) {
            console.error('Failed to update todo:', error);
            this.showError('Failed to update todo');
        }
    }

    /**
     * Cancel editing todo
     */
    cancelEditingTodo(todoItem) {
        const editInput = todoItem.querySelector('.todo-edit-input');
        editInput.value = editInput.dataset.originalText || '';
        this.finishEditingTodo(todoItem);
    }

    /**
     * Finish editing todo (common cleanup)
     */
    finishEditingTodo(todoItem) {
        const textSpan = todoItem.querySelector('.todo-text');
        const editInput = todoItem.querySelector('.todo-edit-input');
        
        // Toggle visibility
        textSpan.hidden = false;
        editInput.hidden = true;
        
        // Remove editing class
        todoItem.classList.remove('editing');
    }

    /**
     * Delete a todo with confirmation
     */
    async deleteTodo(todoId, todoItem = null) {
        if (!confirm('Are you sure you want to delete this todo?')) {
            return;
        }

        try {
            // Add exit animation if todoItem is provided
            if (todoItem) {
                todoItem.classList.add('todo-item-exit');
                // Wait for animation to complete
                await new Promise(resolve => setTimeout(resolve, 250));
            }
            
            await todoService.deleteTodoById(todoId);
            this.showNotification('Todo deleted', 'info');
            
        } catch (error) {
            console.error('Failed to delete todo:', error);
            this.showNotification('Failed to delete todo', 'error');
            
            // Remove exit animation class if deletion failed
            if (todoItem) {
                todoItem.classList.remove('todo-item-exit');
            }
        }
    }

    /**
     * Handle todo change events from service
     */
    handleTodoChange(event) {
        // Re-render todos when data changes
        this.renderTodos();
        this.updateStats();
    }

    /**
     * Load todos from service and display them
     */
    async loadAndDisplayTodos() {
        try {
            this.setLoading(true);
            const todos = await todoService.getAllTodos();
            this.renderTodos();
            this.updateStats();
        } catch (error) {
            console.error('Failed to load todos:', error);
            this.showError('Failed to load todos');
        } finally {
            this.setLoading(false);
        }
    }

    /**
     * Render todos based on current filter
     */
    async renderTodos() {
        try {
            const todos = await todoService.getTodosByFilter(this.getFilterValue());
            
            // Clear existing todos
            this.elements.todoList.innerHTML = '';
            
            if (todos.length === 0) {
                this.showEmptyState();
                return;
            }
            
            // Hide empty states
            this.hideEmptyStates();
            
            // Render each todo
            todos.forEach(todo => {
                const todoElement = this.createTodoElement(todo);
                this.elements.todoList.appendChild(todoElement);
            });
            
        } catch (error) {
            console.error('Failed to render todos:', error);
            this.showError('Failed to display todos');
        }
    }

    /**
     * Create a todo DOM element from template
     */
    createTodoElement(todo) {
        // Clone template
        const template = this.elements.template.content.cloneNode(true);
        const todoItem = template.querySelector('.todo-item');
        
        // Set data attributes
        todoItem.dataset.todoId = todo.id;
        
        // Set completion state
        todoItem.classList.toggle('completed', todo.completed);
        
        // Add enter animation
        todoItem.classList.add('todo-item-enter');
        
        // Remove animation class after animation completes
        setTimeout(() => {
            todoItem.classList.remove('todo-item-enter');
        }, 250);
        
        // Set checkbox
        const checkbox = template.querySelector('.todo-checkbox');
        checkbox.checked = todo.completed;
        checkbox.setAttribute('aria-describedby', `todo-text-${todo.id}`);
        
        // Set text
        const textSpan = template.querySelector('.todo-text');
        textSpan.textContent = todo.text;
        textSpan.id = `todo-text-${todo.id}`;
        
        // Set edit input
        const editInput = template.querySelector('.todo-edit-input');
        editInput.value = todo.text;
        
        // Set up accessibility and keyboard navigation
        const editBtn = template.querySelector('.edit-btn');
        editBtn.setAttribute('aria-label', `Edit "${todo.text}"`);
        editBtn.setAttribute('tabindex', '0');
        
        const deleteBtn = template.querySelector('.delete-btn');
        deleteBtn.setAttribute('aria-label', `Delete "${todo.text}"`);
        deleteBtn.setAttribute('tabindex', '0');
        
        // Make todo item focusable for keyboard navigation
        todoItem.setAttribute('tabindex', '0');
        todoItem.setAttribute('role', 'listitem');
        
        return template;
    }

    /**
     * Update statistics display
     */
    async updateStats() {
        try {
            const stats = await todoService.getStats();
            
            if (this.elements.totalCount) {
                this.elements.totalCount.textContent = stats.total;
            }
            if (this.elements.pendingCount) {
                this.elements.pendingCount.textContent = stats.active;
            }
            if (this.elements.completedCount) {
                this.elements.completedCount.textContent = stats.completed;
            }
            
        } catch (error) {
            console.error('Failed to update stats:', error);
        }
    }

    /**
     * Get current filter value for service
     */
    getFilterValue() {
        switch (this.currentFilter) {
            case 'pending': return 'active';
            case 'completed': return 'completed';
            default: return 'all';
        }
    }

    /**
     * Show empty state
     */
    showEmptyState() {
        if (this.currentFilter === 'all') {
            this.showElement(this.elements.emptyState);
            this.hideElement(this.elements.noResultsState);
        } else {
            this.showElement(this.elements.noResultsState);
            this.hideElement(this.elements.emptyState);
        }
    }

    /**
     * Hide all empty states
     */
    hideEmptyStates() {
        this.hideElement(this.elements.emptyState);
        this.hideElement(this.elements.noResultsState);
    }

    /**
     * Show element
     */
    showElement(element) {
        if (element) {
            element.hidden = false;
        }
    }

    /**
     * Hide element
     */
    hideElement(element) {
        if (element) {
            element.hidden = true;
        }
    }

    /**
     * Set loading state
     */
    setLoading(loading) {
        document.body.classList.toggle('loading', loading);
        
        if (this.elements.form) {
            const submitBtn = this.elements.form.querySelector('button[type="submit"]');
            if (submitBtn) {
                submitBtn.disabled = loading;
            }
        }
    }

    /**
     * Show input error
     */
    showInputError(message) {
        // Create or update error element
        let errorElement = document.getElementById('input-error');
        if (!errorElement) {
            errorElement = document.createElement('div');
            errorElement.id = 'input-error';
            errorElement.className = 'input-error';
            errorElement.setAttribute('role', 'alert');
            this.elements.input.parentNode.appendChild(errorElement);
        }
        
        errorElement.textContent = message;
        errorElement.hidden = false;
        this.elements.input.setAttribute('aria-invalid', 'true');
        this.elements.input.setAttribute('aria-describedby', 'input-error input-help');
    }

    /**
     * Clear input error
     */
    clearInputError() {
        const errorElement = document.getElementById('input-error');
        if (errorElement) {
            errorElement.hidden = true;
        }
        this.elements.input.setAttribute('aria-invalid', 'false');
        this.elements.input.setAttribute('aria-describedby', 'input-help');
    }

    /**
     * Show general error message
     */
    showError(message) {
        this.showNotification(message, 'error');
    }

    /**
     * Show notification with type and auto-hide
     */
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notification.setAttribute('role', 'alert');
        notification.setAttribute('aria-live', 'assertive');
        
        // Add to DOM
        document.body.appendChild(notification);
        
        // Trigger animation
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);
        
        // Auto-hide after delay
        const hideDelay = type === 'error' ? 5000 : 3000;
        setTimeout(() => {
            notification.classList.remove('show');
            
            // Remove from DOM after transition
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, hideDelay);
    }
}

/**
 * Initialize the application
 */
async function initApp() {
    try {
        const ui = new TodoUI();
        await ui.init();
        
        // Export UI instance for debugging
        if (typeof window !== 'undefined') {
            window.todoUI = ui;
        }
        
    } catch (error) {
        console.error('Failed to initialize app:', error);
        
        // Show fallback error message
        const errorDiv = document.createElement('div');
        errorDiv.textContent = 'Application failed to start. Please refresh the page.';
        errorDiv.style.cssText = 'color: red; text-align: center; padding: 20px; font-weight: bold;';
        document.body.insertBefore(errorDiv, document.body.firstChild);
    }
}

// Auto-initialize when script loads
initApp();