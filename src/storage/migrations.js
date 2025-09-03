/**
 * Data Migration System for Todo Application
 * 
 * Handles schema updates and data migrations between different versions
 * of the todo application data structure.
 */

// Migration definitions
const MIGRATIONS = {
  '1.0.0': {
    description: 'Initial schema setup',
    migrate: (data) => {
      // If no data exists, create initial structure
      if (!data) {
        return {
          todos: [],
          timestamp: Date.now(),
          version: '1.0.0'
        };
      }
      
      // If data exists but lacks structure, wrap it
      if (Array.isArray(data)) {
        return {
          todos: data.map(todo => validateAndFixTodo(todo)),
          timestamp: Date.now(),
          version: '1.0.0'
        };
      }
      
      // Data already has correct structure
      return {
        ...data,
        todos: data.todos.map(todo => validateAndFixTodo(todo)),
        version: '1.0.0'
      };
    }
  }
  // Future migrations would be added here
  // '1.1.0': { ... },
  // '2.0.0': { ... }
};

/**
 * Todo data structure validation and fixing
 */
function validateAndFixTodo(todo) {
  const now = Date.now();
  
  return {
    id: todo.id || generateId(),
    text: String(todo.text || ''),
    completed: Boolean(todo.completed),
    timestamp: Number(todo.timestamp) || now,
    createdAt: Number(todo.createdAt) || now,
    updatedAt: Number(todo.updatedAt) || now,
    ...extractValidFields(todo)
  };
}

/**
 * Extract additional valid fields while filtering out invalid ones
 */
function extractValidFields(todo) {
  const validFields = {};
  const allowedFields = ['priority', 'category', 'dueDate', 'tags'];
  
  for (const field of allowedFields) {
    if (todo.hasOwnProperty(field) && todo[field] !== undefined) {
      validFields[field] = todo[field];
    }
  }
  
  return validFields;
}

/**
 * Generate unique ID for todos
 */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * Get version number as comparable integer
 */
function getVersionNumber(version) {
  if (!version) return 0;
  return version.split('.').reduce((acc, part, index) => {
    return acc + parseInt(part) * Math.pow(1000, 2 - index);
  }, 0);
}

/**
 * Main migration runner
 */
export async function runMigrations(fromVersion, toVersion) {
  console.log(`Running migrations from ${fromVersion || 'none'} to ${toVersion}`);
  
  const fromVersionNum = getVersionNumber(fromVersion);
  const toVersionNum = getVersionNumber(toVersion);
  
  if (fromVersionNum >= toVersionNum) {
    console.log('No migrations needed');
    return;
  }

  // Load current data
  let currentData = null;
  try {
    const rawData = localStorage.getItem('todos_app_data');
    if (rawData) {
      currentData = JSON.parse(rawData);
    }
  } catch (error) {
    console.warn('Failed to load existing data for migration:', error);
  }

  // Apply migrations in order
  const sortedVersions = Object.keys(MIGRATIONS).sort((a, b) => {
    return getVersionNumber(a) - getVersionNumber(b);
  });

  let migratedData = currentData;
  
  for (const version of sortedVersions) {
    const versionNum = getVersionNumber(version);
    
    if (versionNum > fromVersionNum && versionNum <= toVersionNum) {
      console.log(`Applying migration for version ${version}`);
      
      try {
        const migration = MIGRATIONS[version];
        migratedData = migration.migrate(migratedData);
        
        // Save intermediate state
        localStorage.setItem('todos_app_data', JSON.stringify(migratedData));
        console.log(`✓ Migration ${version} completed: ${migration.description}`);
      } catch (error) {
        console.error(`✗ Migration ${version} failed:`, error);
        throw new Error(`Migration ${version} failed: ${error.message}`);
      }
    }
  }

  console.log('All migrations completed successfully');
  return migratedData;
}

/**
 * Backup current data before migration
 */
export async function createBackup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupKey = `todos_backup_${timestamp}`;
  
  try {
    const currentData = localStorage.getItem('todos_app_data');
    if (currentData) {
      localStorage.setItem(backupKey, currentData);
      console.log(`Backup created: ${backupKey}`);
      return backupKey;
    }
  } catch (error) {
    console.warn('Failed to create backup:', error);
  }
  
  return null;
}

/**
 * Restore from backup
 */
export async function restoreFromBackup(backupKey) {
  try {
    const backupData = localStorage.getItem(backupKey);
    if (backupData) {
      localStorage.setItem('todos_app_data', backupData);
      console.log(`Restored from backup: ${backupKey}`);
      return true;
    }
  } catch (error) {
    console.error('Failed to restore from backup:', error);
  }
  
  return false;
}

/**
 * List available backups
 */
export function listBackups() {
  const backups = [];
  
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('todos_backup_')) {
      backups.push({
        key,
        timestamp: key.replace('todos_backup_', ''),
        size: localStorage.getItem(key).length
      });
    }
  }
  
  return backups.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

/**
 * Clean up old backups (keep only last 5)
 */
export function cleanupBackups(keepCount = 5) {
  const backups = listBackups();
  
  if (backups.length > keepCount) {
    const toDelete = backups.slice(keepCount);
    
    for (const backup of toDelete) {
      try {
        localStorage.removeItem(backup.key);
        console.log(`Cleaned up backup: ${backup.key}`);
      } catch (error) {
        console.warn(`Failed to cleanup backup ${backup.key}:`, error);
      }
    }
  }
}

export { validateAndFixTodo, generateId };