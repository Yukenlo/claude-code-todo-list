/**
 * @fileoverview Data schema versioning and migration system
 * @author Claude Code PM
 */

/**
 * @typedef {Object} SchemaVersion
 * @property {number} version - Schema version number
 * @property {string} name - Human-readable version name
 * @property {Date} releaseDate - Release date
 * @property {string[]} changes - List of changes in this version
 */

/**
 * @typedef {Object} MigrationResult
 * @property {boolean} success - Whether migration succeeded
 * @property {number} fromVersion - Original version
 * @property {number} toVersion - Target version
 * @property {string[]} errors - Migration errors if any
 * @property {number} migratedCount - Number of items migrated
 */

/**
 * Current schema version
 */
const CURRENT_SCHEMA_VERSION = 1;

/**
 * Schema version history
 * @type {SchemaVersion[]}
 */
const SCHEMA_VERSIONS = [
    {
        version: 1,
        name: 'Initial Release',
        releaseDate: new Date('2025-09-03'),
        changes: [
            'Basic todo structure with id, text, completed',
            'Timestamp support (createdAt, updatedAt)',
            'Priority levels (0=low, 1=normal, 2=high)',
            'Tags system for categorization',
            'localStorage integration'
        ]
    }
];

/**
 * Default data structure for new installations
 */
const DEFAULT_DATA_STRUCTURE = {
    version: CURRENT_SCHEMA_VERSION,
    todos: [],
    metadata: {
        createdAt: Date.now(),
        lastUpdated: Date.now(),
        totalCount: 0,
        completedCount: 0
    },
    settings: {
        theme: 'light',
        sortBy: 'createdAt',
        sortOrder: 'desc',
        showCompleted: true,
        autoSave: true
    }
};

/**
 * Gets the current schema version
 * @returns {number} Current version number
 */
function getCurrentVersion() {
    return CURRENT_SCHEMA_VERSION;
}

/**
 * Gets schema version information
 * @param {number} version - Version number to get info for
 * @returns {SchemaVersion|null} Version info or null if not found
 */
function getVersionInfo(version) {
    return SCHEMA_VERSIONS.find(v => v.version === version) || null;
}

/**
 * Gets all schema versions
 * @returns {SchemaVersion[]} Array of all schema versions
 */
function getAllVersions() {
    return [...SCHEMA_VERSIONS];
}

/**
 * Checks if a version number is valid
 * @param {number} version - Version to check
 * @returns {boolean} True if version is valid
 */
function isValidVersion(version) {
    return Number.isInteger(version) && 
           version > 0 && 
           version <= CURRENT_SCHEMA_VERSION;
}

/**
 * Detects the version of stored data
 * @param {any} data - Data to analyze
 * @returns {number} Detected version number (0 if unknown/invalid)
 */
function detectDataVersion(data) {
    if (!data || typeof data !== 'object') {
        return 0;
    }
    
    // Check for explicit version field
    if (data.version && Number.isInteger(data.version)) {
        return isValidVersion(data.version) ? data.version : 0;
    }
    
    // Fallback detection based on structure
    if (Array.isArray(data)) {
        // Legacy: direct array of todos
        return 0;
    }
    
    if (data.todos && Array.isArray(data.todos)) {
        // Version 1+ structure
        return 1;
    }
    
    return 0;
}

/**
 * Validates data structure against a specific schema version
 * @param {any} data - Data to validate
 * @param {number} version - Schema version to validate against
 * @returns {boolean} True if data matches schema
 */
function validateSchema(data, version) {
    if (!isValidVersion(version)) {
        return false;
    }
    
    switch (version) {
        case 1:
            return validateSchemaV1(data);
        default:
            return false;
    }
}

/**
 * Validates data against schema version 1
 * @param {any} data - Data to validate
 * @returns {boolean} True if valid
 */
function validateSchemaV1(data) {
    if (!data || typeof data !== 'object') {
        return false;
    }
    
    // Required fields
    if (!Array.isArray(data.todos)) {
        return false;
    }
    
    if (!data.metadata || typeof data.metadata !== 'object') {
        return false;
    }
    
    if (!data.settings || typeof data.settings !== 'object') {
        return false;
    }
    
    // Validate metadata structure
    const metadata = data.metadata;
    if (!Number.isInteger(metadata.createdAt) ||
        !Number.isInteger(metadata.lastUpdated) ||
        !Number.isInteger(metadata.totalCount) ||
        !Number.isInteger(metadata.completedCount)) {
        return false;
    }
    
    return true;
}

/**
 * Migrates data from one version to another
 * @param {any} data - Data to migrate
 * @param {number} targetVersion - Target schema version
 * @returns {MigrationResult} Migration result
 */
function migrateData(data, targetVersion = CURRENT_SCHEMA_VERSION) {
    const fromVersion = detectDataVersion(data);
    
    if (fromVersion === targetVersion) {
        return {
            success: true,
            fromVersion,
            toVersion: targetVersion,
            errors: [],
            migratedCount: 0
        };
    }
    
    if (!isValidVersion(targetVersion)) {
        return {
            success: false,
            fromVersion,
            toVersion: targetVersion,
            errors: [`Invalid target version: ${targetVersion}`],
            migratedCount: 0
        };
    }
    
    try {
        let migratedData = data;
        let migratedCount = 0;
        
        // Migration path from version 0 (legacy) to version 1
        if (fromVersion === 0 && targetVersion >= 1) {
            const result = migrateV0ToV1(migratedData);
            migratedData = result.data;
            migratedCount += result.count;
        }
        
        return {
            success: true,
            fromVersion,
            toVersion: targetVersion,
            errors: [],
            migratedCount,
            data: migratedData
        };
    } catch (error) {
        return {
            success: false,
            fromVersion,
            toVersion: targetVersion,
            errors: [error.message],
            migratedCount: 0
        };
    }
}

/**
 * Migrates from legacy format (v0) to version 1
 * @param {any} legacyData - Legacy data to migrate
 * @returns {Object} Migration result with data and count
 */
function migrateV0ToV1(legacyData) {
    let todos = [];
    let migratedCount = 0;
    
    // Handle direct array of todos (legacy format)
    if (Array.isArray(legacyData)) {
        todos = legacyData.map(item => {
            if (typeof item === 'string') {
                // Simple string todos
                return {
                    id: `migrated_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                    text: item,
                    completed: false,
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                    priority: 1,
                    tags: []
                };
            } else if (item && typeof item === 'object') {
                // Object todos - preserve existing fields
                return {
                    id: item.id || `migrated_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                    text: String(item.text || item.title || ''),
                    completed: Boolean(item.completed || item.done),
                    createdAt: Number(item.createdAt || item.created || Date.now()),
                    updatedAt: Number(item.updatedAt || item.updated || Date.now()),
                    priority: Number(item.priority) || 1,
                    tags: Array.isArray(item.tags) ? item.tags : []
                };
            }
            return null;
        }).filter(todo => todo && todo.text.trim().length > 0);
        
        migratedCount = todos.length;
    }
    
    // Create new v1 structure
    const newData = {
        ...DEFAULT_DATA_STRUCTURE,
        todos,
        metadata: {
            ...DEFAULT_DATA_STRUCTURE.metadata,
            totalCount: todos.length,
            completedCount: todos.filter(t => t.completed).length
        }
    };
    
    return { data: newData, count: migratedCount };
}

/**
 * Creates a new data structure with default values
 * @returns {Object} New data structure
 */
function createNewDataStructure() {
    return JSON.parse(JSON.stringify(DEFAULT_DATA_STRUCTURE));
}

/**
 * Updates metadata counters based on todos array
 * @param {Object} data - Data structure to update
 * @returns {Object} Updated data structure
 */
function updateMetadata(data) {
    if (!data || !Array.isArray(data.todos)) {
        return data;
    }
    
    const totalCount = data.todos.length;
    const completedCount = data.todos.filter(todo => todo.completed).length;
    
    return {
        ...data,
        metadata: {
            ...data.metadata,
            lastUpdated: Date.now(),
            totalCount,
            completedCount
        }
    };
}

// Export all functions
export {
    CURRENT_SCHEMA_VERSION,
    SCHEMA_VERSIONS,
    DEFAULT_DATA_STRUCTURE,
    getCurrentVersion,
    getVersionInfo,
    getAllVersions,
    isValidVersion,
    detectDataVersion,
    validateSchema,
    migrateData,
    createNewDataStructure,
    updateMetadata
};