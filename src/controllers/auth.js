/**
 * TextileSync-FBR Authentication Controller
 * Handles user authentication and authorization
 */

const UserModel = require('../models/user');
const jwt = require('jsonwebtoken');
const { logger } = require('../services/logger');
const Joi = require('joi');

// JWT secret key from environment variables
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Validation schema for login
const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

// Validation schema for registration
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  fullName: Joi.string().required()
});

const authController = {
  async login(req, res) {
    try {
      // Validate request body
      const { error } = loginSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { email, password } = req.body;

      // Find user by email
      const user = await UserModel.findByEmail(email);
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      // Verify password
      const isValid = await UserModel.verifyPassword(password, user.password_hash);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.user_id, email: user.email },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Return user info and token
      res.json({
        token,
        user: {
          id: user.user_id,
          email: user.email,
          name: user.full_name
        }
      });
    } catch (error) {
      logger.error(`Login error: ${error.message}`);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async register(req, res) {
    try {
      // Validate request body
      const { error } = registerSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { email, password, fullName } = req.body;

      // Check if user already exists
      const existingUser = await UserModel.findByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      // Create new user
      const user = await UserModel.createUser(email, password, fullName);

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.user_id, email: user.email },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Return user info and token
      res.status(201).json({
        token,
        user: {
          id: user.user_id,
          email: user.email,
          name: user.full_name
        }
      });
    } catch (error) {
      logger.error(`Registration error: ${error.message}`);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
};

module.exports = authController;