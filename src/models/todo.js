/**
 * @fileoverview Todo data model and factory functions
 * @author Claude Code PM
 */

/**
 * @typedef {Object} Todo
 * @property {string} id - Unique identifier for the todo item
 * @property {string} text - The todo item text content
 * @property {boolean} completed - Whether the todo is completed
 * @property {number} createdAt - Creation timestamp (Unix milliseconds)
 * @property {number} updatedAt - Last update timestamp (Unix milliseconds)
 * @property {number} priority - Priority level (0=low, 1=normal, 2=high)
 * @property {string[]} tags - Array of tag strings for categorization
 */

/**
 * @typedef {Object} TodoValidationResult
 * @property {boolean} valid - Whether the todo is valid
 * @property {string[]} errors - Array of validation error messages
 */

/**
 * Generates a unique ID for a todo item
 * @returns {string} Unique identifier
 */
function generateTodoId() {
    return `todo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Creates a new todo item with default values
 * @param {string} text - The todo text content
 * @param {Object} [options={}] - Additional options
 * @param {number} [options.priority=1] - Priority level (0=low, 1=normal, 2=high)
 * @param {string[]} [options.tags=[]] - Array of tags
 * @returns {Todo} New todo object
 */
function createTodo(text, options = {}) {
    const now = Date.now();
    
    return {
        id: generateTodoId(),
        text: String(text).trim(),
        completed: false,
        createdAt: now,
        updatedAt: now,
        priority: options.priority ?? 1,
        tags: Array.isArray(options.tags) ? [...options.tags] : []
    };
}

/**
 * Updates an existing todo item
 * @param {Todo} todo - The todo to update
 * @param {Object} updates - Updates to apply
 * @param {string} [updates.text] - New text content
 * @param {boolean} [updates.completed] - New completion status
 * @param {number} [updates.priority] - New priority level
 * @param {string[]} [updates.tags] - New tags array
 * @returns {Todo} Updated todo object (immutable update)
 */
function updateTodo(todo, updates) {
    const updatedTodo = {
        ...todo,
        updatedAt: Date.now()
    };
    
    if (updates.text !== undefined) {
        updatedTodo.text = String(updates.text).trim();
    }
    
    if (updates.completed !== undefined) {
        updatedTodo.completed = Boolean(updates.completed);
    }
    
    if (updates.priority !== undefined) {
        updatedTodo.priority = Math.max(0, Math.min(2, Number(updates.priority) || 1));
    }
    
    if (updates.tags !== undefined) {
        updatedTodo.tags = Array.isArray(updates.tags) ? [...updates.tags] : [];
    }
    
    return updatedTodo;
}

/**
 * Validates a todo object structure
 * @param {any} todo - Object to validate
 * @returns {TodoValidationResult} Validation result
 */
function validateTodo(todo) {
    const errors = [];
    
    if (!todo || typeof todo !== 'object') {
        return { valid: false, errors: ['Todo must be an object'] };
    }
    
    // Required fields
    if (!todo.id || typeof todo.id !== 'string') {
        errors.push('Todo must have a valid string id');
    }
    
    if (todo.text === undefined || typeof todo.text !== 'string') {
        errors.push('Todo must have a valid string text');
    } else if (todo.text.trim().length === 0) {
        errors.push('Todo text cannot be empty');
    }
    
    if (typeof todo.completed !== 'boolean') {
        errors.push('Todo completed must be a boolean');
    }
    
    if (!Number.isInteger(todo.createdAt) || todo.createdAt <= 0) {
        errors.push('Todo createdAt must be a positive integer timestamp');
    }
    
    if (!Number.isInteger(todo.updatedAt) || todo.updatedAt <= 0) {
        errors.push('Todo updatedAt must be a positive integer timestamp');
    }
    
    // Optional fields validation
    if (todo.priority !== undefined) {
        if (!Number.isInteger(todo.priority) || todo.priority < 0 || todo.priority > 2) {
            errors.push('Todo priority must be 0, 1, or 2');
        }
    }
    
    if (todo.tags !== undefined) {
        if (!Array.isArray(todo.tags)) {
            errors.push('Todo tags must be an array');
        } else if (!todo.tags.every(tag => typeof tag === 'string')) {
            errors.push('All todo tags must be strings');
        }
    }
    
    return {
        valid: errors.length === 0,
        errors
    };
}

/**
 * Checks if an object is a valid todo
 * @param {any} todo - Object to check
 * @returns {boolean} True if valid todo
 */
function isTodo(todo) {
    return validateTodo(todo).valid;
}

/**
 * Clones a todo object (deep copy)
 * @param {Todo} todo - Todo to clone
 * @returns {Todo} Cloned todo
 */
function cloneTodo(todo) {
    return {
        ...todo,
        tags: [...(todo.tags || [])]
    };
}

/**
 * Converts a todo to a plain object (for serialization)
 * @param {Todo} todo - Todo to serialize
 * @returns {Object} Plain object representation
 */
function serializeTodo(todo) {
    return {
        id: todo.id,
        text: todo.text,
        completed: todo.completed,
        createdAt: todo.createdAt,
        updatedAt: todo.updatedAt,
        priority: todo.priority ?? 1,
        tags: [...(todo.tags || [])]
    };
}

/**
 * Creates a todo from a plain object (for deserialization)
 * @param {Object} data - Plain object data
 * @returns {Todo|null} Todo object or null if invalid
 */
function deserializeTodo(data) {
    try {
        const todo = {
            id: data.id,
            text: data.text,
            completed: Boolean(data.completed),
            createdAt: Number(data.createdAt),
            updatedAt: Number(data.updatedAt),
            priority: Number(data.priority) || 1,
            tags: Array.isArray(data.tags) ? data.tags.filter(tag => typeof tag === 'string') : []
        };
        
        return isTodo(todo) ? todo : null;
    } catch (error) {
        return null;
    }
}

// Export all functions
export {
    generateTodoId,
    createTodo,
    updateTodo,
    validateTodo,
    isTodo,
    cloneTodo,
    serializeTodo,
    deserializeTodo
};