/**
 * TextileSync-FBR Database Configuration
 * Configures Oracle database connection with connection pooling
 * Compatible with Oracle 8i/9i for Forms 6i
 */

const oracledb = require('oracledb');
const dotenv = require('dotenv');

dotenv.config();

// Set oracledb connection mode to be compatible with older Oracle versions
oracledb.autoCommit = true;

// Database configuration from environment variables
const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  connectString: process.env.DB_CONNECTION_STRING,
  poolMin: parseInt(process.env.DB_POOL_MIN) || 2,
  poolMax: parseInt(process.env.DB_POOL_MAX) || 10,
  poolIncrement: parseInt(process.env.DB_POOL_INCREMENT) || 1,
  // Additional connection options for better compatibility
  events: true,
  externalAuth: false,
  stmtCacheSize: 30,
  enableStatistics: true,
  connectionClass: 'TEXTILESYNC'
};

// Initialize the connection pool
async function initialize() {
  try {
    console.log('TextileSync-FBR: Initializing database connection pool...');
    await oracledb.createPool(dbConfig);
    console.log('TextileSync-FBR: Database connection pool created successfully');
    return true;
  } catch (error) {
    console.error('TextileSync-FBR: Error initializing database connection pool:', error);
    return false;
  }
}

// Get a connection from the pool
async function getConnection() {
  try {
    const connection = await oracledb.getConnection();
    return connection;
  } catch (error) {
    console.error('TextileSync-FBR: Error getting database connection:', error);
    throw error;
  }
}

// Close a connection and release it back to the pool
async function closeConnection(connection) {
  try {
    await connection.close();
  } catch (error) {
    console.error('TextileSync-FBR: Error closing database connection:', error);
  }
}

// Close the connection pool
async function closePool() {
  try {
    console.log('TextileSync-FBR: Closing database connection pool...');
    await oracledb.getPool().close(10);
    console.log('TextileSync-FBR: Database connection pool closed successfully');
  } catch (error) {
    console.error('TextileSync-FBR: Error closing database connection pool:', error);
  }
}

// Execute a SQL query
async function execute(sql, binds = [], options = {}) {
  let connection;
  try {
    connection = await getConnection();
    
    // Set default options for compatibility with older Oracle versions
    const defaultOptions = {
      outFormat: oracledb.OUT_FORMAT_OBJECT,
      autoCommit: true
    };
    
    const result = await connection.execute(sql, binds, { ...defaultOptions, ...options });
    return result;
  } catch (error) {
    console.error('TextileSync-FBR: Error executing SQL query:', error);
    throw error;
  } finally {
    if (connection) {
      await closeConnection(connection);
    }
  }
}

module.exports = {
  initialize,
  getConnection,
  closeConnection,
  closePool,
  execute
};