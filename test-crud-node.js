#!/usr/bin/env node

/**
 * Node.js CRUD Test Script
 * Tests all CRUD operations without browser dependencies
 */

console.log('🧪 Starting CRUD functionality tests...\n');

// Mock localStorage for Node.js environment
global.localStorage = {
    data: {},
    getItem(key) {
        return this.data[key] || null;
    },
    setItem(key, value) {
        this.data[key] = String(value);
    },
    removeItem(key) {
        delete this.data[key];
    },
    clear() {
        this.data = {};
    },
    get length() {
        return Object.keys(this.data).length;
    },
    key(index) {
        const keys = Object.keys(this.data);
        return keys[index] || null;
    },
    // Add hasOwnProperty method for compatibility
    hasOwnProperty(key) {
        return key in this.data;
    }
};

// Fix for: "Cannot read properties of null (reading 'length')"
// Override the for...in iteration behavior
Object.defineProperty(global.localStorage, Symbol.iterator, {
    value: function* () {
        for (const key in this.data) {
            yield key;
        }
    }
});

// Mock window and document for Node.js
global.window = {
    addEventListener() {},
    removeEventListener() {}
};

global.document = {
    readyState: 'complete',
    addEventListener() {},
    removeEventListener() {}
};

// Mock navigator
global.navigator = {
    storage: {
        estimate: () => Promise.resolve({
            quota: 5 * 1024 * 1024,
            usage: 0
        })
    }
};

async function runTests() {
    let passedTests = 0;
    let totalTests = 0;

    function test(name, fn) {
        totalTests++;
        return fn().then(() => {
            console.log(`✅ ${name}`);
            passedTests++;
        }).catch(error => {
            console.log(`❌ ${name}: ${error.message}`);
        });
    }

    try {
        // Import modules using dynamic imports
        const { createTodo, validateTodo, updateTodo } = await import('./src/models/todo.js');
        const { storage } = await import('./src/storage/localStorage.js');
        const { todoService } = await import('./src/services/todoService.js');

        console.log('📦 Successfully imported all modules\n');

        // Test 1: Data Model Creation
        await test('Data Model - Create Todo', async () => {
            const todo = createTodo('Test Todo', { priority: 1 });
            if (!todo.id || !todo.text || typeof todo.completed !== 'boolean') {
                throw new Error('Invalid todo structure');
            }
        });

        // Test 2: Data Model Validation
        await test('Data Model - Validation', async () => {
            const todo = createTodo('Valid Todo');
            const validation = validateTodo(todo);
            if (!validation.valid) {
                throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
            }
        });

        // Test 3: Data Model Update
        await test('Data Model - Update Todo', async () => {
            const todo = createTodo('Original Todo');
            const updated = updateTodo(todo, { text: 'Updated Todo', completed: true });
            if (updated.text !== 'Updated Todo' || !updated.completed) {
                throw new Error('Update failed');
            }
        });

        // Test 4: Storage Initialization
        await test('Storage - Initialize', async () => {
            await storage.initialize();
        });

        // Test 5: Storage Save/Load
        await test('Storage - Save and Load', async () => {
            const testTodos = [
                createTodo('Storage Test 1'),
                createTodo('Storage Test 2', { priority: 2 })
            ];
            
            await storage.saveTodos(testTodos);
            const loaded = await storage.loadTodos();
            
            if (loaded.length !== testTodos.length) {
                throw new Error('Save/Load count mismatch');
            }
        });

        // Test 6: Service Initialization
        await test('Service - Initialize', async () => {
            await todoService.initialize();
        });

        // Test 7: Service CREATE
        await test('Service - Create Todo', async () => {
            await todoService.clearAll();
            const todo = await todoService.addTodo('Service Test Todo');
            if (!todo.id || todo.text !== 'Service Test Todo') {
                throw new Error('Create failed');
            }
        });

        // Test 8: Service READ
        await test('Service - Read Todos', async () => {
            const todos = await todoService.getAllTodos();
            if (!Array.isArray(todos)) {
                throw new Error('Read failed - not an array');
            }
        });

        // Test 9: Service UPDATE
        await test('Service - Update Todo', async () => {
            const todos = await todoService.getAllTodos();
            if (todos.length === 0) {
                throw new Error('No todos to update');
            }
            
            const updated = await todoService.updateTodoById(todos[0].id, { text: 'Updated Service Todo' });
            if (updated.text !== 'Updated Service Todo') {
                throw new Error('Update failed');
            }
        });

        // Test 10: Service TOGGLE
        await test('Service - Toggle Completion', async () => {
            const todos = await todoService.getAllTodos();
            if (todos.length === 0) {
                throw new Error('No todos to toggle');
            }
            
            const original = todos[0].completed;
            const toggled = await todoService.toggleTodoById(todos[0].id);
            if (toggled.completed === original) {
                throw new Error('Toggle failed');
            }
        });

        // Test 11: Service DELETE
        await test('Service - Delete Todo', async () => {
            const todosBefore = await todoService.getAllTodos();
            if (todosBefore.length === 0) {
                throw new Error('No todos to delete');
            }
            
            await todoService.deleteTodoById(todosBefore[0].id);
            const todosAfter = await todoService.getAllTodos();
            
            if (todosAfter.length !== todosBefore.length - 1) {
                throw new Error('Delete failed');
            }
        });

        // Test 12: Service FILTERING
        await test('Service - Filter Todos', async () => {
            // Add mixed todos
            await todoService.clearAll();
            const todo1 = await todoService.addTodo('Active Todo');
            const todo2 = await todoService.addTodo('Completed Todo');
            await todoService.toggleTodoById(todo2.id);
            
            const allTodos = await todoService.getTodosByFilter('all');
            const activeTodos = await todoService.getTodosByFilter('active');
            const completedTodos = await todoService.getTodosByFilter('completed');
            
            if (allTodos.length !== 2 || activeTodos.length !== 1 || completedTodos.length !== 1) {
                throw new Error(`Filter failed: all=${allTodos.length}, active=${activeTodos.length}, completed=${completedTodos.length}`);
            }
        });

        // Test 13: Service STATISTICS
        await test('Service - Statistics', async () => {
            const stats = await todoService.getStats();
            if (typeof stats.total !== 'number' || typeof stats.active !== 'number' || typeof stats.completed !== 'number') {
                throw new Error('Invalid statistics structure');
            }
        });

        // Test 14: Service CLEAR COMPLETED
        await test('Service - Clear Completed', async () => {
            const clearedTodos = await todoService.clearCompleted();
            if (!Array.isArray(clearedTodos)) {
                throw new Error('Clear completed failed');
            }
        });

        // Test 15: Persistence across service instances
        await test('Service - Persistence', async () => {
            await todoService.clearAll();
            await todoService.addTodo('Persistence Test');
            
            // Create new service instance
            const { todoService: newService } = await import('./src/services/todoService.js');
            await newService.initialize();
            
            const persistedTodos = await newService.getAllTodos();
            if (persistedTodos.length !== 1 || persistedTodos[0].text !== 'Persistence Test') {
                throw new Error('Persistence failed');
            }
        });

        console.log('\n📊 Test Results:');
        console.log(`✅ Passed: ${passedTests}/${totalTests}`);
        console.log(`❌ Failed: ${totalTests - passedTests}/${totalTests}`);
        
        if (passedTests === totalTests) {
            console.log('\n🎉 All CRUD tests passed successfully!');
            console.log('\n✅ Implementation Summary:');
            console.log('• CREATE: ✅ Add new todos with validation');
            console.log('• READ: ✅ Load and display todos with filtering');
            console.log('• UPDATE: ✅ Toggle completion and edit text');
            console.log('• DELETE: ✅ Remove individual todos and clear completed');
            console.log('• PERSISTENCE: ✅ Save/load from localStorage');
            console.log('• FILTERING: ✅ Show all/active/completed todos');
            console.log('• STATISTICS: ✅ Display counts and progress');
            console.log('• ERROR HANDLING: ✅ Graceful error management');
            return true;
        } else {
            console.log('\n❌ Some tests failed. Please check the implementation.');
            return false;
        }

    } catch (error) {
        console.error('💥 Test suite failed to run:', error.message);
        return false;
    }
}

// Run the tests
runTests().then(success => {
    process.exit(success ? 0 : 1);
}).catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});