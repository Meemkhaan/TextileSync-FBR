/**
 * TextileSync-FBR TODO Controller
 * Handles HTTP requests related to TODO tasks
 */

const todoModel = require('../models/todo');
const { logger } = require('../services/logger');
const Joi = require('joi');

// Validation schema for creating a task
const createTaskSchema = Joi.object({
  description: Joi.string().required(),
  status: Joi.string().valid('OPEN', 'IN_PROGRESS', 'COMPLETED').default('OPEN')
});

// Validation schema for updating a task
const updateTaskSchema = Joi.object({
  description: Joi.string().required(),
  status: Joi.string().valid('OPEN', 'IN_PROGRESS', 'COMPLETED').required()
});

/**
 * Get all tasks
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function getAllTasks(req, res) {
  try {
    const tasks = await todoModel.getAllTasks();
    res.json(tasks);
  } catch (error) {
    logger.error(`Error in getAllTasks: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Get task by ID
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function getTaskById(req, res) {
  try {
    const taskId = parseInt(req.params.id);
    
    if (isNaN(taskId)) {
      return res.status(400).json({ error: 'Invalid task ID' });
    }
    
    const task = await todoModel.getTaskById(taskId);
    
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    res.json(task);
  } catch (error) {
    logger.error(`Error in getTaskById: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Create a new task
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function createTask(req, res) {
  try {
    // Validate request body
    const { error, value } = createTaskSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    // Create task in database
    const taskId = await todoModel.createTask(value);
    
    res.status(201).json({ 
      message: 'Task created successfully', 
      taskId 
    });
  } catch (error) {
    logger.error(`Error in createTask: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Update a task
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function updateTask(req, res) {
  try {
    const taskId = parseInt(req.params.id);
    
    if (isNaN(taskId)) {
      return res.status(400).json({ error: 'Invalid task ID' });
    }
    
    // Validate request body
    const { error, value } = updateTaskSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    // Check if task exists
    const existingTask = await todoModel.getTaskById(taskId);
    
    if (!existingTask) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    // Update task in database
    const success = await todoModel.updateTask(taskId, value);
    
    if (!success) {
      return res.status(500).json({ error: 'Failed to update task' });
    }
    
    res.json({ 
      message: 'Task updated successfully' 
    });
  } catch (error) {
    logger.error(`Error in updateTask: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Delete a task
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function deleteTask(req, res) {
  try {
    const taskId = parseInt(req.params.id);
    
    if (isNaN(taskId)) {
      return res.status(400).json({ error: 'Invalid task ID' });
    }
    
    // Delete task from database
    const success = await todoModel.deleteTask(taskId);
    
    if (!success) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    res.json({ 
      message: 'Task deleted successfully' 
    });
  } catch (error) {
    logger.error(`Error in deleteTask: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask
};