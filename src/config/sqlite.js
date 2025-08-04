const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { logger } = require('../services/logger');

// SQLite database path
const DB_PATH = path.join(__dirname, '..', '..', 'data', 'textile_sync.db');

class SQLiteDB {
  constructor() {
    this.db = null;
  }

  async initialize() {
    try {
      // Ensure data directory exists
      const fs = require('fs');
      const dataDir = path.dirname(DB_PATH);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      return new Promise((resolve, reject) => {
        this.db = new sqlite3.Database(DB_PATH, (err) => {
          if (err) {
            logger.error(`SQLite connection error: ${err.message}`);
            reject(err);
          } else {
            logger.info('Connected to SQLite database');
            this.createTables().then(() => {
              this.insertDemoData().then(() => {
                resolve(true);
              }).catch(reject);
            }).catch(reject);
          }
        });
      });
    } catch (error) {
      logger.error(`SQLite initialization error: ${error.message}`);
      throw error;
    }
  }

  async createTables() {
    const tables = [
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        email TEXT,
        full_name TEXT,
        role TEXT DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // HS Codes table
      `CREATE TABLE IF NOT EXISTS hs_codes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hs_code TEXT UNIQUE NOT NULL,
        description TEXT,
        unit TEXT,
        rate DECIMAL(10,2),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // Products table
      `CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_code TEXT UNIQUE NOT NULL,
        product_name TEXT NOT NULL,
        hs_code TEXT,
        unit_price DECIMAL(10,2),
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (hs_code) REFERENCES hs_codes(hs_code)
      )`,
      
      // Customers table
      `CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_code TEXT UNIQUE NOT NULL,
        customer_name TEXT NOT NULL,
        ntn TEXT,
        strn TEXT,
        address TEXT,
        phone TEXT,
        email TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // Invoice API Queue table
      `CREATE TABLE IF NOT EXISTS invoice_api_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_number TEXT NOT NULL,
        customer_id INTEGER,
        total_amount DECIMAL(15,2),
        invoice_data TEXT,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        processed_at DATETIME,
        error_message TEXT,
        FOREIGN KEY (customer_id) REFERENCES customers(id)
      )`,
      
      // Invoice API Response table
      `CREATE TABLE IF NOT EXISTS invoice_api_response (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        queue_id INTEGER,
        response_data TEXT,
        status_code INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (queue_id) REFERENCES invoice_api_queue(id)
      )`,
      
      // Todo Tasks table
      `CREATE TABLE IF NOT EXISTS todo_tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT DEFAULT 'pending',
        priority TEXT DEFAULT 'medium',
        due_date DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )`
    ];

    for (const tableSQL of tables) {
      await this.runQuery(tableSQL);
    }
    
    logger.info('SQLite tables created successfully');
  }

  async insertDemoData() {
    const bcrypt = require('bcrypt');
    
    try {
      // Delete existing demo user if exists
      await this.runQuery('DELETE FROM users WHERE email IN (?, ?)', ['demo@example.com', 'demo@textile.com']);
      
      // Create properly hashed password
      const hashedPassword = await bcrypt.hash('demo123', 10);
      
      // Insert new demo user
      await this.runQuery(
        'INSERT INTO users (username, password, email, full_name, role) VALUES (?, ?, ?, ?, ?)',
        ['demo', hashedPassword, 'demo@example.com', 'Demo User', 'admin']
      );
      
      logger.info('Demo user created: email=demo@example.com, password=demo123');

      // Insert sample HS codes if not exist
      const existingHSCode = await this.getQuery('SELECT id FROM hs_codes WHERE hs_code = ?', ['5208.11.00']);
      
      if (!existingHSCode) {
        const hsCodes = [
          ['5208.11.00', 'Woven fabrics of cotton, containing 85% or more by weight of cotton, weighing not more than 200 g/m²', 'MTR', 10.00],
          ['5209.11.00', 'Woven fabrics of cotton, containing 85% or more by weight of cotton, weighing more than 200 g/m²', 'MTR', 12.00],
          ['6109.10.00', 'T-shirts, singlets and other vests, knitted or crocheted, of cotton', 'PCS', 15.00]
        ];
        
        for (const [code, desc, unit, rate] of hsCodes) {
          await this.runQuery(
            'INSERT INTO hs_codes (hs_code, description, unit, rate) VALUES (?, ?, ?, ?)',
            [code, desc, unit, rate]
          );
        }
        logger.info('Sample HS codes inserted');
      }

    } catch (error) {
      logger.error(`Error inserting demo data: ${error.message}`);
    }
  }

  runQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  getQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  allQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  async close() {
    if (this.db) {
      return new Promise((resolve) => {
        this.db.close((err) => {
          if (err) {
            logger.error(`Error closing SQLite database: ${err.message}`);
          } else {
            logger.info('SQLite database connection closed');
          }
          resolve();
        });
      });
    }
  }

  getDatabase() {
    return this.db;
  }
}

module.exports = new SQLiteDB();