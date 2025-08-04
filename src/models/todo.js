/**
 * TextileSync-FBR TODO Model
 * Handles database operations for TODO tasks
 */

const db = require('../config/db');
const { logger } = require('../services/logger');

/**
 * Get all TODO tasks
 * @returns {Promise<Array>} - Array of TODO tasks
 */
async function getAllTasks() {
  try {
    const sql = `
      SELECT TASK_ID, DESCRIPTION, STATUS, CREATED_DATE
      FROM TODO_TASKS
      ORDER BY CREATED_DATE DESC
    `;
    
    const result = await db.execute(sql);
    logger.info(`Retrieved ${result.rows.length} TODO tasks`);
    return result.rows;
  } catch (error) {
    logger.error(`Error retrieving TODO tasks: ${error.message}`);
    throw error;
  }
}

/**
 * Get a TODO task by ID
 * @param {number} taskId - The ID of the task to retrieve
 * @returns {Promise<Object>} - The task details
 */
async function getTaskById(taskId) {
  try {
    const sql = `
      SELECT TASK_ID, DESCRIPTION, STATUS, CREATED_DATE
      FROM TODO_TASKS
      WHERE TASK_ID = :taskId
    `;
    
    const result = await db.execute(sql, [taskId]);
    if (result.rows.length === 0) {
      logger.warn(`Task ${taskId} not found`);
      return null;
    }
    
    logger.info(`Retrieved task ${taskId}`);
    return result.rows[0];
  } catch (error) {
    logger.error(`Error retrieving task ${taskId}: ${error.message}`);
    throw error;
  }
}

/**
 * Create a new TODO task
 * @param {Object} taskData - The task data to create
 * @returns {Promise<number>} - The ID of the created task
 */
async function createTask(taskData) {
  try {
    // Get the next task ID
    const getNextIdSql = `
      SELECT NVL(MAX(TASK_ID), 0) + 1 as NEXT_ID
      FROM TODO_TASKS
    `;
    
    const idResult = await db.execute(getNextIdSql);
    const taskId = idResult.rows[0].NEXT_ID;
    
    const sql = `
      INSERT INTO TODO_TASKS
      (TASK_ID, DESCRIPTION, STATUS, CREATED_DATE)
      VALUES
      (:taskId, :description, :status, SYSDATE)
    `;
    
    const result = await db.execute(sql, [
      taskId,
      taskData.description,
      taskData.status || 'OPEN'
    ]);
    
    logger.info(`Created new task with ID ${taskId}`);
    return taskId;
  } catch (error) {
    logger.error(`Error creating task: ${error.message}`);
    throw error;
  }
}

/**
 * Update a TODO task
 * @param {number} taskId - The ID of the task to update
 * @param {Object} taskData - The updated task data
 * @returns {Promise<boolean>} - True if successful
 */
async function updateTask(taskId, taskData) {
  try {
    const sql = `
      UPDATE TODO_TASKS
      SET DESCRIPTION = :description,
          STATUS = :status
      WHERE TASK_ID = :taskId
    `;
    
    const result = await db.execute(sql, [
      taskData.description,
      taskData.status,
      taskId
    ]);
    
    if (result.rowsAffected === 0) {
      logger.warn(`Task ${taskId} not found for update`);
      return false;
    }
    
    logger.info(`Updated task ${taskId}`);
    return true;
  } catch (error) {
    logger.error(`Error updating task ${taskId}: ${error.message}`);
    throw error;
  }
}

/**
 * Delete a TODO task
 * @param {number} taskId - The ID of the task to delete
 * @returns {Promise<boolean>} - True if successful
 */
async function deleteTask(taskId) {
  try {
    const sql = `
      DELETE FROM TODO_TASKS
      WHERE TASK_ID = :taskId
    `;
    
    const result = await db.execute(sql, [taskId]);
    
    if (result.rowsAffected === 0) {
      logger.warn(`Task ${taskId} not found for deletion`);
      return false;
    }
    
    logger.info(`Deleted task ${taskId}`);
    return true;
  } catch (error) {
    logger.error(`Error deleting task ${taskId}: ${error.message}`);
    throw error;
  }
}

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask
};