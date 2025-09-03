/**
 * @fileoverview Application constants and enums
 * @author Claude Code PM
 */

/**
 * Priority levels for todo items
 * @readonly
 * @enum {number}
 */
const PRIORITY_LEVELS = {
    LOW: 0,
    NORMAL: 1,
    HIGH: 2
};

/**
 * Priority level labels for UI display
 * @readonly
 * @type {Object<number, string>}
 */
const PRIORITY_LABELS = {
    [PRIORITY_LEVELS.LOW]: 'Low',
    [PRIORITY_LEVELS.NORMAL]: 'Normal', 
    [PRIORITY_LEVELS.HIGH]: 'High'
};

/**
 * Sort options for todo lists
 * @readonly
 * @enum {string}
 */
const SORT_OPTIONS = {
    CREATED_AT: 'createdAt',
    UPDATED_AT: 'updatedAt',
    TEXT: 'text',
    PRIORITY: 'priority',
    COMPLETED: 'completed'
};

/**
 * Sort order options
 * @readonly
 * @enum {string}
 */
const SORT_ORDER = {
    ASC: 'asc',
    DESC: 'desc'
};

/**
 * Theme options
 * @readonly
 * @enum {string}
 */
const THEMES = {
    LIGHT: 'light',
    DARK: 'dark',
    AUTO: 'auto'
};

/**
 * Storage keys used in localStorage
 * @readonly
 * @enum {string}
 */
const STORAGE_KEYS = {
    TODOS_DATA: 'claudepm_todos_data',
    USER_SETTINGS: 'claudepm_settings',
    BACKUP_PREFIX: 'claudepm_backup_',
    LAST_BACKUP: 'claudepm_last_backup'
};

/**
 * Application limits and constraints
 * @readonly
 * @enum {number}
 */
const LIMITS = {
    MAX_TODO_TEXT_LENGTH: 1000,
    MAX_TAG_LENGTH: 50,
    MAX_TAGS_PER_TODO: 10,
    MAX_TODOS_PER_SESSION: 1000,
    MIN_BACKUP_INTERVAL: 300000, // 5 minutes in milliseconds
    MAX_BACKUP_COUNT: 10
};

/**
 * Validation rules
 * @readonly
 */
const VALIDATION_RULES = {
    TODO_TEXT: {
        minLength: 1,
        maxLength: LIMITS.MAX_TODO_TEXT_LENGTH,
        pattern: /^.+$/,
        required: true
    },
    TAG: {
        minLength: 1,
        maxLength: LIMITS.MAX_TAG_LENGTH,
        pattern: /^[a-zA-Z0-9_-]+$/,
        required: false
    },
    PRIORITY: {
        min: PRIORITY_LEVELS.LOW,
        max: PRIORITY_LEVELS.HIGH,
        default: PRIORITY_LEVELS.NORMAL
    }
};

/**
 * Default application settings
 * @readonly
 */
const DEFAULT_SETTINGS = {
    theme: THEMES.LIGHT,
    sortBy: SORT_OPTIONS.CREATED_AT,
    sortOrder: SORT_ORDER.DESC,
    showCompleted: true,
    autoSave: true,
    confirmDelete: true,
    compactMode: false,
    enableBackup: true
};

/**
 * Error messages
 * @readonly
 */
const ERROR_MESSAGES = {
    INVALID_TODO: 'Invalid todo object',
    EMPTY_TEXT: 'Todo text cannot be empty',
    TEXT_TOO_LONG: `Todo text cannot exceed ${LIMITS.MAX_TODO_TEXT_LENGTH} characters`,
    INVALID_PRIORITY: 'Invalid priority level',
    INVALID_TAG: 'Invalid tag format',
    TOO_MANY_TAGS: `Cannot have more than ${LIMITS.MAX_TAGS_PER_TODO} tags`,
    STORAGE_ERROR: 'Failed to access storage',
    MIGRATION_ERROR: 'Data migration failed',
    BACKUP_ERROR: 'Backup operation failed',
    RESTORE_ERROR: 'Restore operation failed'
};

/**
 * Success messages
 * @readonly
 */
const SUCCESS_MESSAGES = {
    TODO_CREATED: 'Todo created successfully',
    TODO_UPDATED: 'Todo updated successfully',
    TODO_DELETED: 'Todo deleted successfully',
    DATA_SAVED: 'Data saved successfully',
    BACKUP_CREATED: 'Backup created successfully',
    DATA_RESTORED: 'Data restored successfully',
    MIGRATION_COMPLETE: 'Data migration completed'
};

/**
 * Event types for application communication
 * @readonly
 * @enum {string}
 */
const EVENT_TYPES = {
    TODO_CREATED: 'todo:created',
    TODO_UPDATED: 'todo:updated',
    TODO_DELETED: 'todo:deleted',
    TODOS_LOADED: 'todos:loaded',
    DATA_SAVED: 'data:saved',
    SETTINGS_CHANGED: 'settings:changed',
    THEME_CHANGED: 'theme:changed',
    ERROR_OCCURRED: 'error:occurred'
};

/**
 * Performance monitoring thresholds
 * @readonly
 */
const PERFORMANCE_THRESHOLDS = {
    SAVE_OPERATION: 100, // milliseconds
    LOAD_OPERATION: 200, // milliseconds
    RENDER_OPERATION: 50, // milliseconds
    SEARCH_OPERATION: 100 // milliseconds
};

/**
 * Feature flags for experimental features
 * @readonly
 */
const FEATURE_FLAGS = {
    ENABLE_SEARCH: true,
    ENABLE_FILTERS: true,
    ENABLE_EXPORT: true,
    ENABLE_IMPORT: true,
    ENABLE_KEYBOARD_SHORTCUTS: true,
    ENABLE_DRAG_DROP: false,
    ENABLE_OFFLINE_MODE: true
};

/**
 * Application metadata
 * @readonly
 */
const APP_INFO = {
    NAME: 'Claude PM Todo List',
    VERSION: '1.0.0',
    AUTHOR: 'Claude Code PM',
    BUILD_DATE: '2025-09-03',
    DESCRIPTION: 'A simple and efficient todo list application'
};

// Export all constants
export {
    PRIORITY_LEVELS,
    PRIORITY_LABELS,
    SORT_OPTIONS,
    SORT_ORDER,
    THEMES,
    STORAGE_KEYS,
    LIMITS,
    VALIDATION_RULES,
    DEFAULT_SETTINGS,
    ERROR_MESSAGES,
    SUCCESS_MESSAGES,
    EVENT_TYPES,
    PERFORMANCE_THRESHOLDS,
    FEATURE_FLAGS,
    APP_INFO
};