const oracledb = require('oracledb');
const sqliteDB = require('../config/sqlite');
const { logger } = require('./logger');

class DataSyncService {
  constructor() {
    this.oracleConnection = null;
  }

  /**
   * Initialize the data sync service
   */
  async initialize() {
    logger.info('Initializing data sync service');
    try {
      // Initialize SQLite database
      await sqliteDB.initialize();
      logger.info('Data sync service initialized successfully');
      return true;
    } catch (error) {
      logger.error(`Data sync initialization failed: ${error.message}`);
      return false;
    }
  }

  /**
   * Process pending invoices
   */
  async processPendingInvoices() {
    try {
      logger.info('Starting to process pending invoices');
      
      // Get pending invoices from SQLite
      const pendingInvoices = await sqliteDB.allQuery(`
        SELECT id, invoice_number, total_amount, status
        FROM invoice_api_queue
        WHERE status = 'pending'
        ORDER BY created_at ASC
        LIMIT 10
      `);

      if (pendingInvoices.length === 0) {
        logger.info('No pending invoices to process');
        return;
      }

      logger.info(`Processing ${pendingInvoices.length} pending invoices`);
      
      // Update status to processing
      for (const invoice of pendingInvoices) {
        await sqliteDB.runQuery(
          'UPDATE invoice_api_queue SET status = ? WHERE id = ?',
          ['processing', invoice.id]
        );
      }

      // Process each invoice (simulate FBR submission)
      for (const invoice of pendingInvoices) {
        try {
          // Simulate FBR API call
          const success = Math.random() > 0.3; // 70% success rate
          const statusCode = success ? 200 : 400;
          const responseData = success 
            ? JSON.stringify({ status: 'success', fbrInvoiceId: `FBR-${Date.now()}` })
            : JSON.stringify({ status: 'error', message: 'FBR API error' });

          // Save response
          await sqliteDB.runQuery(`
            INSERT INTO invoice_api_response (queue_id, status_code, response_data, created_at)
            VALUES (?, ?, ?, datetime('now'))
          `, [invoice.id, statusCode, responseData]);

          // Update invoice status
          await sqliteDB.runQuery(
            'UPDATE invoice_api_queue SET status = ? WHERE id = ?',
            [success ? 'completed' : 'failed', invoice.id]
          );

          logger.info(`Processed invoice ${invoice.invoice_number}: ${success ? 'SUCCESS' : 'FAILED'}`);
        } catch (error) {
          logger.error(`Error processing invoice ${invoice.invoice_number}: ${error.message}`);
          
          // Mark as failed
          await sqliteDB.runQuery(
            'UPDATE invoice_api_queue SET status = ? WHERE id = ?',
            ['failed', invoice.id]
          );
        }
      }

      logger.info('Finished processing pending invoices');
    } catch (error) {
      logger.error(`Error processing pending invoices: ${error.message}`);
    }
  }

  /**
   * Sync data from Oracle to SQLite
   */
  async syncDataFromOracle() {
    logger.info('Starting data synchronization from Oracle to SQLite...');
    return await this.syncAllData();
  }

  async connectToOracle() {
    try {
      // Try multiple connection configurations
      const connectionConfigs = [
        {
          user: process.env.DB_USER || 'TEXTILE',
          password: process.env.DB_PASSWORD || 'textile123',
          connectString: process.env.DB_CONNECTION_STRING || 'localhost:1521/XE'
        },
        {
          user: process.env.DB_USER || 'TEXTILE',
          password: process.env.DB_PASSWORD || 'textile123',
          connectString: 'localhost:1521/ORCL'
        },
        {
          user: process.env.DB_USER || 'TEXTILE',
          password: process.env.DB_PASSWORD || 'textile123',
          connectString: 'localhost:1521'
        }
      ];

      for (const config of connectionConfigs) {
        try {
          logger.info(`Attempting Oracle connection with: ${config.connectString}`);
          this.oracleConnection = await oracledb.getConnection(config);
          logger.info('Successfully connected to Oracle database');
          return true;
        } catch (err) {
          logger.warn(`Oracle connection failed with ${config.connectString}: ${err.message}`);
        }
      }
      
      return false;
    } catch (error) {
      logger.error(`Oracle connection error: ${error.message}`);
      return false;
    }
  }

  async syncHSCodes() {
    if (!this.oracleConnection) return false;
    
    try {
      // Try multiple possible table names and structures
      const queries = [
        'SELECT hs_code, description, unit, rate FROM hs_codes ORDER BY hs_code',
        'SELECT code as hs_code, description, unit, rate FROM hs_master ORDER BY code',
        'SELECT hs_code, hs_description as description, unit, duty_rate as rate FROM hs_code_master ORDER BY hs_code'
      ];

      let result = null;
      for (const query of queries) {
        try {
          result = await this.oracleConnection.execute(query);
          logger.info(`HS Codes query successful: ${query}`);
          break;
        } catch (err) {
          logger.warn(`HS Codes query failed: ${query} - ${err.message}`);
        }
      }

      if (!result || !result.rows) {
        logger.warn('No HS codes found in Oracle database');
        return false;
      }

      // Clear existing HS codes and insert new ones
      await sqliteDB.runQuery('DELETE FROM hs_codes');
      
      for (const row of result.rows) {
        const [hsCode, description, unit, rate] = row;
        await sqliteDB.runQuery(
          'INSERT INTO hs_codes (hs_code, description, unit, rate) VALUES (?, ?, ?, ?)',
          [hsCode, description, unit, rate || 0]
        );
      }
      
      logger.info(`Synced ${result.rows.length} HS codes from Oracle to SQLite`);
      return true;
    } catch (error) {
      logger.error(`HS Codes sync error: ${error.message}`);
      return false;
    }
  }

  async syncProducts() {
    if (!this.oracleConnection) return false;
    
    try {
      const queries = [
        'SELECT product_code, product_name, hs_code, unit_price, description FROM products ORDER BY product_code',
        'SELECT code as product_code, name as product_name, hs_code, price as unit_price, description FROM product_master ORDER BY code',
        'SELECT item_code as product_code, item_name as product_name, hs_code, rate as unit_price, description FROM items ORDER BY item_code'
      ];

      let result = null;
      for (const query of queries) {
        try {
          result = await this.oracleConnection.execute(query);
          logger.info(`Products query successful: ${query}`);
          break;
        } catch (err) {
          logger.warn(`Products query failed: ${query} - ${err.message}`);
        }
      }

      if (!result || !result.rows) {
        logger.warn('No products found in Oracle database');
        return false;
      }

      await sqliteDB.runQuery('DELETE FROM products');
      
      for (const row of result.rows) {
        const [productCode, productName, hsCode, unitPrice, description] = row;
        await sqliteDB.runQuery(
          'INSERT INTO products (product_code, product_name, hs_code, unit_price, description) VALUES (?, ?, ?, ?, ?)',
          [productCode, productName, hsCode, unitPrice || 0, description]
        );
      }
      
      logger.info(`Synced ${result.rows.length} products from Oracle to SQLite`);
      return true;
    } catch (error) {
      logger.error(`Products sync error: ${error.message}`);
      return false;
    }
  }

  async syncCustomers() {
    if (!this.oracleConnection) return false;
    
    try {
      const queries = [
        'SELECT customer_code, customer_name, ntn, strn, address, phone, email FROM customers ORDER BY customer_code',
        'SELECT code as customer_code, name as customer_name, ntn, strn, address, phone, email FROM customer_master ORDER BY code',
        'SELECT party_code as customer_code, party_name as customer_name, ntn, strn, address, phone, email FROM parties WHERE party_type = \'C\' ORDER BY party_code'
      ];

      let result = null;
      for (const query of queries) {
        try {
          result = await this.oracleConnection.execute(query);
          logger.info(`Customers query successful: ${query}`);
          break;
        } catch (err) {
          logger.warn(`Customers query failed: ${query} - ${err.message}`);
        }
      }

      if (!result || !result.rows) {
        logger.warn('No customers found in Oracle database');
        return false;
      }

      await sqliteDB.runQuery('DELETE FROM customers');
      
      for (const row of result.rows) {
        const [customerCode, customerName, ntn, strn, address, phone, email] = row;
        await sqliteDB.runQuery(
          'INSERT INTO customers (customer_code, customer_name, ntn, strn, address, phone, email) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [customerCode, customerName, ntn, strn, address, phone, email]
        );
      }
      
      logger.info(`Synced ${result.rows.length} customers from Oracle to SQLite`);
      return true;
    } catch (error) {
      logger.error(`Customers sync error: ${error.message}`);
      return false;
    }
  }

  async syncUsers() {
    if (!this.oracleConnection) return false;
    
    try {
      const queries = [
        'SELECT username, password, email, full_name, role FROM users WHERE username != \'demo\' ORDER BY username',
        'SELECT user_name as username, password, email, full_name, user_role as role FROM user_master WHERE user_name != \'demo\' ORDER BY user_name'
      ];

      let result = null;
      for (const query of queries) {
        try {
          result = await this.oracleConnection.execute(query);
          logger.info(`Users query successful: ${query}`);
          break;
        } catch (err) {
          logger.warn(`Users query failed: ${query} - ${err.message}`);
        }
      }

      if (!result || !result.rows) {
        logger.warn('No additional users found in Oracle database');
        return false;
      }

      // Don't delete demo user, just sync additional users
      for (const row of result.rows) {
        const [username, password, email, fullName, role] = row;
        
        // Check if user already exists
        const existingUser = await sqliteDB.getQuery('SELECT id FROM users WHERE username = ?', [username]);
        
        if (!existingUser) {
          await sqliteDB.runQuery(
            'INSERT INTO users (username, password, email, full_name, role) VALUES (?, ?, ?, ?, ?)',
            [username, password, email, fullName, role || 'user']
          );
        } else {
          await sqliteDB.runQuery(
            'UPDATE users SET password = ?, email = ?, full_name = ?, role = ? WHERE username = ?',
            [password, email, fullName, role || 'user', username]
          );
        }
      }
      
      logger.info(`Synced ${result.rows.length} users from Oracle to SQLite`);
      return true;
    } catch (error) {
      logger.error(`Users sync error: ${error.message}`);
      return false;
    }
  }

  async syncAllData() {
    logger.info('Starting data synchronization from Oracle to SQLite...');
    
    const connected = await this.connectToOracle();
    if (!connected) {
      logger.warn('Could not connect to Oracle. Using SQLite data only.');
      return false;
    }

    try {
      const results = {
        hsCodes: await this.syncHSCodes(),
        products: await this.syncProducts(),
        customers: await this.syncCustomers(),
        users: await this.syncUsers()
      };

      const successCount = Object.values(results).filter(Boolean).length;
      logger.info(`Data sync completed. ${successCount}/4 sync operations successful.`);
      
      return successCount > 0;
    } catch (error) {
      logger.error(`Data sync error: ${error.message}`);
      return false;
    } finally {
      await this.closeOracleConnection();
    }
  }

  async closeOracleConnection() {
    if (this.oracleConnection) {
      try {
        await this.oracleConnection.close();
        this.oracleConnection = null;
        logger.info('Oracle connection closed');
      } catch (error) {
        logger.error(`Error closing Oracle connection: ${error.message}`);
      }
    }
  }

  // Method to sync data back to Oracle (for future use)
  async syncToOracle() {
    // Implementation for syncing SQLite changes back to Oracle
    // This can be implemented later when needed
    logger.info('Sync to Oracle not implemented yet');
  }
}

module.exports = new DataSyncService();