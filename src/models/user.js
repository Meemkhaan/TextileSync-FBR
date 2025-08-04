/**
 * TextileSync-FBR User Model
 * Handles user-related database operations
 */

const sqliteDB = require('../config/sqlite');
const bcrypt = require('bcrypt');

class UserModel {
  static async findByEmail(email) {
    try {
      const user = await sqliteDB.getQuery(
        'SELECT id as user_id, email, password as password_hash, full_name FROM users WHERE email = ?',
        [email]
      );
      return user;
    } catch (error) {
      throw new Error(`Error finding user: ${error.message}`);
    }
  }

  static async createUser(email, password, fullName) {
    const passwordHash = await bcrypt.hash(password, 10);
    
    try {
      const result = await sqliteDB.runQuery(
        'INSERT INTO users (email, password, full_name, username) VALUES (?, ?, ?, ?)',
        [email, passwordHash, fullName, email.split('@')[0]]
      );
      
      const user = await sqliteDB.getQuery(
        'SELECT id as user_id, email, full_name FROM users WHERE id = ?',
        [result.id]
      );
      
      return user;
    } catch (error) {
      throw new Error(`Error creating user: ${error.message}`);
    }
  }

  static async verifyPassword(password, passwordHash) {
    return bcrypt.compare(password, passwordHash);
  }
}

module.exports = UserModel;