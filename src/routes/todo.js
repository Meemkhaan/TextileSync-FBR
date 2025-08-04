/**
 * TextileSync-FBR TODO Routes
 * Defines API routes for TODO task operations
 */

const express = require('express');
const todoController = require('../controllers/todo');
const router = express.Router();

/**
 * @route GET /api/todo
 * @desc Get all tasks
 */
router.get('/', todoController.getAllTasks);

/**
 * @route GET /api/todo/:id
 * @desc Get task by ID
 */
router.get('/:id', todoController.getTaskById);

/**
 * @route POST /api/todo
 * @desc Create a new task
 */
router.post('/', todoController.createTask);

/**
 * @route PUT /api/todo/:id
 * @desc Update a task
 */
router.put('/:id', todoController.updateTask);

/**
 * @route DELETE /api/todo/:id
 * @desc Delete a task
 */
router.delete('/:id', todoController.deleteTask);

module.exports = router;