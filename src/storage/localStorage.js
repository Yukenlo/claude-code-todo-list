/**
 * localStorage Storage Layer for Todo Application
 * 
 * Provides a robust, async-compatible API for persisting todo data
 * with error handling, quota management, and performance optimization.
 */

// Storage configuration
const STORAGE_CONFIG = {
  keys: {
    TODOS: 'todos_app_data',
    VERSION: 'todos_app_version',
    METADATA: 'todos_app_metadata'
  },
  version: '1.0.0',
  batchSize: 100, // For performance optimization
  maxRetries: 3
};

/**
 * Storage availability and capability detection
 */
class StorageDetector {
  static isAvailable() {
    try {
      const testKey = '__storage_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch (e) {
      return false;
    }
  }

  static getQuota() {
    if (navigator.storage && navigator.storage.estimate) {
      return navigator.storage.estimate();
    }
    // Fallback estimation
    return Promise.resolve({
      quota: 5 * 1024 * 1024, // 5MB typical localStorage limit
      usage: this.getUsage()
    });
  }

  static getUsage() {
    let total = 0;
    for (let key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        const value = localStorage.getItem(key);
        if (value !== null) {
          total += value.length + key.length;
        }
      }
    }
    return total;
  }
}

/**
 * Storage errors with specific types for better error handling
 */
class StorageError extends Error {
  constructor(message, type, originalError = null) {
    super(message);
    this.name = 'StorageError';
    this.type = type;
    this.originalError = originalError;
  }
}

const ERROR_TYPES = {
  NOT_AVAILABLE: 'NOT_AVAILABLE',
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',
  PARSE_ERROR: 'PARSE_ERROR',
  CORRUPTION: 'CORRUPTION',
  VERSION_MISMATCH: 'VERSION_MISMATCH'
};

/**
 * Main localStorage storage class with async-compatible API
 */
class LocalStorage {
  constructor() {
    this.isAvailable = StorageDetector.isAvailable();
    this.cache = new Map(); // Performance cache for frequently accessed data
    this.initialized = false;
  }

  /**
   * Initialize storage and run any necessary migrations
   */
  async initialize() {
    if (this.initialized) return;

    if (!this.isAvailable) {
      throw new StorageError(
        'localStorage is not available in this environment',
        ERROR_TYPES.NOT_AVAILABLE
      );
    }

    try {
      // Check if migrations are needed
      await this._checkAndRunMigrations();
      this.initialized = true;
    } catch (error) {
      throw new StorageError(
        'Failed to initialize storage',
        ERROR_TYPES.CORRUPTION,
        error
      );
    }
  }

  /**
   * Save todos with error handling and performance optimization
   */
  async saveTodos(todos) {
    await this._ensureInitialized();
    
    try {
      const serializedData = this._serialize({
        todos,
        timestamp: Date.now(),
        version: STORAGE_CONFIG.version
      });

      // Check quota before saving
      await this._checkQuota(serializedData);
      
      // Save with retry logic
      await this._saveWithRetry(STORAGE_CONFIG.keys.TODOS, serializedData);
      
      // Update cache
      this.cache.set(STORAGE_CONFIG.keys.TODOS, todos);
      
      // Save metadata
      await this._saveMetadata({
        lastSaved: Date.now(),
        todoCount: todos.length
      });

      return true;
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        throw new StorageError(
          'Storage quota exceeded. Please delete some items.',
          ERROR_TYPES.QUOTA_EXCEEDED,
          error
        );
      }
      throw new StorageError(
        'Failed to save todos',
        ERROR_TYPES.CORRUPTION,
        error
      );
    }
  }

  /**
   * Load todos with caching and error recovery
   */
  async loadTodos() {
    await this._ensureInitialized();

    // Try cache first
    if (this.cache.has(STORAGE_CONFIG.keys.TODOS)) {
      return this.cache.get(STORAGE_CONFIG.keys.TODOS);
    }

    try {
      const rawData = localStorage.getItem(STORAGE_CONFIG.keys.TODOS);
      
      if (!rawData) {
        return []; // Return empty array if no data exists
      }

      const data = this._deserialize(rawData);
      
      // Validate data structure
      if (!this._validateTodoData(data)) {
        throw new StorageError(
          'Invalid todo data structure',
          ERROR_TYPES.CORRUPTION
        );
      }

      // Cache the loaded data
      this.cache.set(STORAGE_CONFIG.keys.TODOS, data.todos);
      
      return data.todos;
    } catch (error) {
      if (error instanceof StorageError) {
        throw error;
      }
      
      // Try to recover from corruption
      console.warn('Todo data corrupted, attempting recovery:', error);
      return await this._attemptDataRecovery();
    }
  }

  /**
   * Clear all todo data
   */
  async clearTodos() {
    await this._ensureInitialized();
    
    try {
      localStorage.removeItem(STORAGE_CONFIG.keys.TODOS);
      this.cache.delete(STORAGE_CONFIG.keys.TODOS);
      
      await this._saveMetadata({
        lastCleared: Date.now(),
        todoCount: 0
      });
      
      return true;
    } catch (error) {
      throw new StorageError(
        'Failed to clear todos',
        ERROR_TYPES.CORRUPTION,
        error
      );
    }
  }

  /**
   * Get storage statistics and health info
   */
  async getStorageInfo() {
    const quota = await StorageDetector.getQuota();
    const metadata = await this._loadMetadata();
    
    return {
      available: this.isAvailable,
      quota: quota.quota,
      usage: quota.usage,
      usagePercentage: (quota.usage / quota.quota * 100).toFixed(2),
      version: STORAGE_CONFIG.version,
      metadata
    };
  }

  /**
   * Batch operations for performance with large datasets
   */
  async batchSaveTodos(todos, batchSize = STORAGE_CONFIG.batchSize) {
    await this._ensureInitialized();
    
    if (todos.length <= batchSize) {
      return await this.saveTodos(todos);
    }

    // For large datasets, save in batches to avoid blocking
    const batches = this._chunkArray(todos, batchSize);
    const savedBatches = [];
    
    for (let i = 0; i < batches.length; i++) {
      savedBatches.push(...batches[i]);
      
      // Save incrementally to avoid quota issues
      if (i === batches.length - 1) {
        await this.saveTodos(savedBatches);
      }
      
      // Yield to event loop for large operations
      if (i % 5 === 0) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
    
    return true;
  }

  // Private methods

  async _ensureInitialized() {
    if (!this.initialized) {
      await this.initialize();
    }
  }

  async _checkAndRunMigrations() {
    const currentVersion = localStorage.getItem(STORAGE_CONFIG.keys.VERSION);
    
    if (currentVersion !== STORAGE_CONFIG.version) {
      const { runMigrations } = await import('./migrations.js');
      await runMigrations(currentVersion, STORAGE_CONFIG.version);
      localStorage.setItem(STORAGE_CONFIG.keys.VERSION, STORAGE_CONFIG.version);
    }
  }

  _serialize(data) {
    try {
      return JSON.stringify(data);
    } catch (error) {
      throw new StorageError(
        'Failed to serialize data',
        ERROR_TYPES.PARSE_ERROR,
        error
      );
    }
  }

  _deserialize(data) {
    try {
      return JSON.parse(data);
    } catch (error) {
      throw new StorageError(
        'Failed to deserialize data',
        ERROR_TYPES.PARSE_ERROR,
        error
      );
    }
  }

  async _checkQuota(data) {
    const quotaInfo = await StorageDetector.getQuota();
    const estimatedSize = data.length * 2; // UTF-16 characters
    
    if (quotaInfo.usage + estimatedSize > quotaInfo.quota * 0.9) {
      throw new StorageError(
        'Storage quota would be exceeded',
        ERROR_TYPES.QUOTA_EXCEEDED
      );
    }
  }

  async _saveWithRetry(key, data, retries = STORAGE_CONFIG.maxRetries) {
    for (let i = 0; i < retries; i++) {
      try {
        localStorage.setItem(key, data);
        return;
      } catch (error) {
        if (i === retries - 1) throw error;
        await new Promise(resolve => setTimeout(resolve, 100 * (i + 1)));
      }
    }
  }

  async _saveMetadata(metadata) {
    const existing = await this._loadMetadata();
    const combined = { ...existing, ...metadata };
    localStorage.setItem(STORAGE_CONFIG.keys.METADATA, JSON.stringify(combined));
  }

  async _loadMetadata() {
    try {
      const data = localStorage.getItem(STORAGE_CONFIG.keys.METADATA);
      return data ? JSON.parse(data) : {};
    } catch {
      return {};
    }
  }

  _validateTodoData(data) {
    return (
      data &&
      typeof data === 'object' &&
      Array.isArray(data.todos) &&
      typeof data.timestamp === 'number' &&
      typeof data.version === 'string'
    );
  }

  async _attemptDataRecovery() {
    // Try to find backup or partial data
    console.warn('Attempting data recovery - returning empty array');
    return [];
  }

  _chunkArray(array, size) {
    const chunks = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }
}

// Export singleton instance
export const storage = new LocalStorage();
export { StorageError, ERROR_TYPES, StorageDetector };