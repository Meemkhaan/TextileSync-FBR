/**
 * TextileSync-FBR Authentication Routes
 * Defines API routes for user authentication
 */

const express = require('express');
const authController = require('../controllers/auth');
const router = express.Router();

/**
 * @route POST /api/auth/login
 * @desc Authenticate user and get token
 */
router.post('/login', authController.login);

/**
 * @route POST /api/auth/register
 * @desc Register a new user
 */
router.post('/register', authController.register);

module.exports = router;