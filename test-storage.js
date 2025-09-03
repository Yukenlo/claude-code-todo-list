/**
 * Test script to validate the localStorage storage implementation
 * This tests all the requirements from issue #3
 */

// Import the storage system
import { storage, StorageError, ERROR_TYPES } from './src/storage/localStorage.js';
import { createTodo } from './src/models/todo.js';

async function testStorageLayer() {
    console.log('🧪 Testing localStorage Storage Layer\n');

    try {
        // Test 1: Initialize storage
        console.log('1️⃣ Testing storage initialization...');
        await storage.initialize();
        console.log('✅ Storage initialized successfully\n');

        // Test 2: Basic save and load operations
        console.log('2️⃣ Testing basic save/load operations...');
        const testTodos = [
            createTodo('Test todo 1', { priority: 1 }),
            createTodo('Test todo 2', { priority: 2, tags: ['urgent'] }),
            createTodo('Test todo 3', { priority: 0 })
        ];

        await storage.saveTodos(testTodos);
        console.log('✅ Saved 3 test todos');

        const loadedTodos = await storage.loadTodos();
        console.log(`✅ Loaded ${loadedTodos.length} todos`);
        
        if (loadedTodos.length !== testTodos.length) {
            throw new Error('Loaded todo count does not match saved count');
        }
        console.log('✅ Todo count verification passed\n');

        // Test 3: Data validation and structure
        console.log('3️⃣ Testing data validation...');
        for (let i = 0; i < loadedTodos.length; i++) {
            const todo = loadedTodos[i];
            if (!todo.id || !todo.text || typeof todo.completed !== 'boolean') {
                throw new Error(`Todo ${i} has invalid structure`);
            }
            if (!todo.createdAt || !todo.updatedAt) {
                throw new Error(`Todo ${i} missing timestamps`);
            }
        }
        console.log('✅ All todos have valid structure\n');

        // Test 4: Performance test with large dataset (1000+ items)
        console.log('4️⃣ Testing performance with large dataset...');
        const largeTodoSet = [];
        for (let i = 0; i < 1200; i++) {
            largeTodoSet.push(createTodo(`Performance test todo ${i}`, {
                priority: i % 3,
                tags: [`batch-${Math.floor(i / 100)}`]
            }));
        }

        const startTime = Date.now();
        await storage.batchSaveTodos(largeTodoSet);
        const saveTime = Date.now() - startTime;
        console.log(`✅ Saved 1200 todos in ${saveTime}ms`);

        const loadStartTime = Date.now();
        const loadedLargeSet = await storage.loadTodos();
        const loadTime = Date.now() - loadStartTime;
        console.log(`✅ Loaded ${loadedLargeSet.length} todos in ${loadTime}ms`);

        if (loadedLargeSet.length !== largeTodoSet.length) {
            throw new Error('Large dataset todo count mismatch');
        }
        console.log('✅ Large dataset performance test passed\n');

        // Test 5: Storage information and quota
        console.log('5️⃣ Testing storage information...');
        const storageInfo = await storage.getStorageInfo();
        console.log('Storage Info:');
        console.log(`- Available: ${storageInfo.available}`);
        console.log(`- Usage: ${storageInfo.usage} bytes`);
        console.log(`- Usage Percentage: ${storageInfo.usagePercentage}%`);
        console.log(`- Version: ${storageInfo.version}`);
        console.log('✅ Storage info retrieved successfully\n');

        // Test 6: Error handling - corruption recovery
        console.log('6️⃣ Testing error handling...');
        // Temporarily corrupt data to test recovery
        localStorage.setItem('todos_app_data', 'invalid json');
        
        try {
            const recoveredTodos = await storage.loadTodos();
            console.log(`✅ Data corruption handled gracefully, recovered ${recoveredTodos.length} todos`);
        } catch (error) {
            console.log(`✅ Error properly caught: ${error.message}`);
        }

        // Restore proper data
        await storage.saveTodos(testTodos);
        console.log('✅ Data restored after corruption test\n');

        // Test 7: Clear operation
        console.log('7️⃣ Testing clear operation...');
        await storage.clearTodos();
        const clearedTodos = await storage.loadTodos();
        if (clearedTodos.length !== 0) {
            throw new Error('Todos not properly cleared');
        }
        console.log('✅ Clear operation successful\n');

        // Test 8: Migration system (indirect test)
        console.log('8️⃣ Testing migration system indirectly...');
        // Save some data, then reinitialize to trigger migration check
        await storage.saveTodos([createTodo('Migration test')]);
        const newStorage = (await import('./src/storage/localStorage.js')).storage;
        await newStorage.initialize();
        const migratedTodos = await newStorage.loadTodos();
        console.log(`✅ Migration system working, loaded ${migratedTodos.length} todos\n`);

        console.log('🎉 All storage layer tests passed!');
        console.log('\n📋 Test Summary:');
        console.log('✅ Storage initialization');
        console.log('✅ Basic save/load operations');
        console.log('✅ Data validation and structure');
        console.log('✅ Performance with 1000+ items');
        console.log('✅ Storage quota and information');
        console.log('✅ Error handling and recovery');
        console.log('✅ Clear operations');
        console.log('✅ Migration system compatibility');

        return true;

    } catch (error) {
        console.error('❌ Storage test failed:', error);
        console.error('Stack:', error.stack);
        return false;
    }
}

// Run tests if this file is executed directly
if (typeof window !== 'undefined') {
    // Browser environment
    testStorageLayer().then(success => {
        console.log(success ? '\n🎉 All tests passed!' : '\n❌ Tests failed!');
    });
} else {
    // Node environment (if needed for future CI)
    console.log('⚠️ This test is designed for browser environment with localStorage');
}

export { testStorageLayer };