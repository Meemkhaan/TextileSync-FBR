/**
 * TextileSync-FBR Invoice Model
 * Handles database operations for invoices with hybrid Oracle-SQLite support
 */

const db = require('../config/db');
const sqlite = require('../config/sqlite');
const { logger } = require('../services/logger');

// Check if Oracle is available
let useOracle = false;

async function checkOracleAvailability() {
  try {
    await db.execute('SELECT 1 FROM DUAL');
    useOracle = true;
    logger.info('Oracle database is available - using Oracle');
  } catch (error) {
    useOracle = false;
    logger.info('Oracle database not available - using SQLite');
  }
}

// Initialize database availability check
checkOracleAvailability();

/**
 * Get all pending invoices from the queue
 * @param {number} limit - Maximum number of invoices to retrieve
 * @returns {Promise<Array>} - Array of pending invoices
 */
async function getPendingInvoices(limit = 10) {
  try {
    if (useOracle) {
      const sql = `
        SELECT INVOICE_ID, CUSTOMER_ID, BUYER_NAME, SALES_TAX, HS_CODE, STATUS, CREATED_DATE
        FROM INVOICE_API_QUEUE
        WHERE STATUS = 'PENDING'
        AND ROWNUM <= :limit
        ORDER BY CREATED_DATE ASC
      `;
      
      const result = await db.execute(sql, [limit]);
      logger.info(`Retrieved ${result.rows.length} pending invoices from Oracle queue`);
      return result.rows;
    } else {
      // Use SQLite
      const sql = `
        SELECT id as invoice_id, customer_id, invoice_number as buyer_name, total_amount as sales_tax, 
               'pending' as hs_code, status, created_at as created_date
        FROM invoice_api_queue
        WHERE status = 'pending'
        ORDER BY created_at ASC
        LIMIT ?
      `;
      
      const result = await sqlite.allQuery(sql, [limit]);
      logger.info(`Retrieved ${result.length} pending invoices from SQLite queue`);
      return result;
    }
  } catch (error) {
    logger.error(`Error retrieving pending invoices: ${error.message}`);
    throw error;
  }
}

/**
 * Update invoice status in the queue
 * @param {number} invoiceId - The ID of the invoice to update
 * @param {string} status - The new status (PROCESSING, COMPLETED, FAILED)
 * @returns {Promise<boolean>} - True if successful
 */
async function updateInvoiceStatus(invoiceId, status) {
  try {
    if (useOracle) {
      const sql = `
        UPDATE INVOICE_API_QUEUE
        SET STATUS = :status
        WHERE INVOICE_ID = :invoiceId
      `;
      
      const result = await db.execute(sql, [status, invoiceId]);
      logger.info(`Updated invoice ${invoiceId} status to ${status} in Oracle`);
      return result.rowsAffected > 0;
    } else {
      // Use SQLite
      const sql = `
        UPDATE invoice_api_queue
        SET status = ?
        WHERE invoice_id = ?
      `;
      
      const result = await sqlite.run(sql, [status, invoiceId]);
      logger.info(`Updated invoice ${invoiceId} status to ${status} in SQLite`);
      return result.changes > 0;
    }
  } catch (error) {
    logger.error(`Error updating invoice ${invoiceId} status: ${error.message}`);
    throw error;
  }
}

/**
 * Save API response for an invoice
 * @param {number} invoiceId - The ID of the invoice
 * @param {string} statusCode - The status code from the API response
 * @param {string} responseMessage - The response message from the API
 * @returns {Promise<boolean>} - True if successful
 */
async function saveInvoiceResponse(invoiceId, statusCode, responseMessage) {
  try {
    if (useOracle) {
      const sql = `
        INSERT INTO INVOICE_API_RESPONSE
        (INVOICE_ID, STATUS_CODE, RESPONSE_MESSAGE, RESPONSE_DATE)
        VALUES
        (:invoiceId, :statusCode, :responseMessage, SYSDATE)
      `;
      
      const result = await db.execute(sql, [invoiceId, statusCode, responseMessage]);
      logger.info(`Saved API response for invoice ${invoiceId} in Oracle`);
      return result.rowsAffected > 0;
    } else {
      // Use SQLite
      const sql = `
        INSERT INTO invoice_api_response
        (invoice_id, status_code, response_message, response_date)
        VALUES
        (?, ?, ?, datetime('now'))
      `;
      
      const result = await sqlite.run(sql, [invoiceId, statusCode, responseMessage]);
      logger.info(`Saved API response for invoice ${invoiceId} in SQLite`);
      return result.changes > 0;
    }
  } catch (error) {
    logger.error(`Error saving API response for invoice ${invoiceId}: ${error.message}`);
    throw error;
  }
}

/**
 * Get invoice details by ID
 * @param {number} invoiceId - The ID of the invoice to retrieve
 * @returns {Promise<Object>} - The invoice details
 */
async function getInvoiceById(invoiceId) {
  try {
    if (useOracle) {
      const sql = `
        SELECT iq.INVOICE_ID, iq.CUSTOMER_ID, iq.BUYER_NAME, iq.SALES_TAX, iq.HS_CODE, iq.STATUS, iq.CREATED_DATE,
               c.CUSTOMER_NAME, c.ADDRESS, c.CREDIT_LIMIT,
               h.DESCRIPTION as HS_CODE_DESCRIPTION
        FROM INVOICE_API_QUEUE iq
        JOIN CUSTOMERS c ON iq.CUSTOMER_ID = c.CUSTOMER_ID
        JOIN HS_CODES h ON iq.HS_CODE = h.HS_CODE
        WHERE iq.INVOICE_ID = :invoiceId
      `;
      
      const result = await db.execute(sql, [invoiceId]);
      if (result.rows.length === 0) {
        logger.warn(`Invoice ${invoiceId} not found in Oracle`);
        return null;
      }
      
      logger.info(`Retrieved invoice ${invoiceId} details from Oracle`);
      return result.rows[0];
    } else {
      // Use SQLite
      const sql = `
        SELECT iq.invoice_id, iq.customer_id, iq.buyer_name, iq.sales_tax, iq.hs_code, iq.status, iq.created_at as created_date,
               c.customer_name, c.address,
               h.description as hs_code_description
        FROM invoice_api_queue iq
        LEFT JOIN customers c ON iq.customer_id = c.customer_code
        LEFT JOIN hs_codes h ON iq.hs_code = h.hs_code
        WHERE iq.invoice_id = ?
      `;
      
      const result = await sqlite.get(sql, [invoiceId]);
      if (!result) {
        logger.warn(`Invoice ${invoiceId} not found in SQLite`);
        return null;
      }
      
      logger.info(`Retrieved invoice ${invoiceId} details from SQLite`);
      return result;
    }
  } catch (error) {
    logger.error(`Error retrieving invoice ${invoiceId}: ${error.message}`);
    throw error;
  }
}

/**
 * Create a new invoice in the queue
 * @param {Object} invoiceData - The invoice data to create
 * @returns {Promise<number>} - The ID of the created invoice
 */
async function createInvoice(invoiceData) {
  try {
    if (useOracle) {
      // Get the next invoice ID
      const getNextIdSql = `
        SELECT NVL(MAX(INVOICE_ID), 0) + 1 as NEXT_ID
        FROM INVOICE_API_QUEUE
      `;
      
      const idResult = await db.execute(getNextIdSql);
      const invoiceId = idResult.rows[0].NEXT_ID;
      
      const sql = `
        INSERT INTO INVOICE_API_QUEUE
        (INVOICE_ID, CUSTOMER_ID, BUYER_NAME, SALES_TAX, HS_CODE, STATUS, CREATED_DATE)
        VALUES
        (:invoiceId, :customerId, :buyerName, :salesTax, :hsCode, 'PENDING', SYSDATE)
      `;
      
      const result = await db.execute(sql, [
        invoiceId,
        invoiceData.customerId,
        invoiceData.buyerName,
        invoiceData.salesTax,
        invoiceData.hsCode
      ]);
      
      logger.info(`Created new invoice with ID ${invoiceId} in Oracle`);
      return invoiceId;
    } else {
      // Use SQLite
      const sql = `
        INSERT INTO invoice_api_queue
        (customer_id, buyer_name, sales_tax, hs_code, status, created_at)
        VALUES
        (?, ?, ?, ?, 'pending', datetime('now'))
      `;
      
      const result = await sqlite.run(sql, [
        invoiceData.customerId,
        invoiceData.buyerName,
        invoiceData.salesTax,
        invoiceData.hsCode
      ]);
      
      const invoiceId = result.lastID;
      logger.info(`Created new invoice with ID ${invoiceId} in SQLite`);
      return invoiceId;
    }
  } catch (error) {
    logger.error(`Error creating invoice: ${error.message}`);
    throw error;
  }
}

/**
 * Get all invoices with their response status
 * @returns {Promise<Array>} - Array of invoices with response status
 */
async function getAllInvoices() {
  try {
    if (useOracle) {
      const sql = `
        SELECT iq.INVOICE_ID, iq.CUSTOMER_ID, iq.BUYER_NAME, iq.SALES_TAX, iq.HS_CODE, iq.STATUS, iq.CREATED_DATE,
               ir.STATUS_CODE, ir.RESPONSE_MESSAGE, ir.RESPONSE_DATE
        FROM INVOICE_API_QUEUE iq
        LEFT JOIN INVOICE_API_RESPONSE ir ON iq.INVOICE_ID = ir.INVOICE_ID
        ORDER BY iq.CREATED_DATE DESC
      `;
      
      const result = await db.execute(sql);
      logger.info(`Retrieved ${result.rows.length} invoices from Oracle`);
      return result.rows;
    } else {
      // Use SQLite
      const sql = `
        SELECT iq.id as invoice_id, iq.customer_id, iq.invoice_number as buyer_name, iq.total_amount as sales_tax, 
               'pending' as hs_code, iq.status, iq.created_at as created_date,
               ir.status_code, ir.response_data as response_message, ir.created_at as response_date
        FROM invoice_api_queue iq
        LEFT JOIN invoice_api_response ir ON iq.id = ir.queue_id
        ORDER BY iq.created_at DESC
      `;
      
      const result = await sqlite.allQuery(sql);
      logger.info(`Retrieved ${result.length} invoices from SQLite`);
      return result;
    }
  } catch (error) {
    logger.error(`Error retrieving all invoices: ${error.message}`);
    throw error;
  }
}

/**
 * Get FBR responses for all invoices
 * @returns {Promise<Array>} - Array of invoices with FBR response data
 */
async function getFBRResponses() {
  try {
    if (useOracle) {
      const sql = `
        SELECT 
          iq.INVOICE_ID as id,
          iq.INVOICE_NUMBER as invoice_number,
          iq.TOTAL_AMOUNT as total_amount,
          iq.STATUS as status,
          ir.STATUS_CODE as fbr_status_code,
          ir.RESPONSE_DATA as fbr_response,
          ir.CREATED_AT as response_time
        FROM INVOICE_API_QUEUE iq
        LEFT JOIN INVOICE_API_RESPONSE ir ON iq.INVOICE_ID = ir.QUEUE_ID
        ORDER BY ir.CREATED_AT DESC
      `;
      
      const result = await db.execute(sql);
      logger.info(`Retrieved ${result.rows.length} FBR responses from Oracle`);
      return result.rows;
    } else {
      // Use SQLite
      const sql = `
        SELECT 
          iq.id,
          iq.invoice_number,
          iq.total_amount,
          iq.status,
          ir.status_code as fbr_status_code,
          ir.response_data as fbr_response,
          ir.created_at as response_time
        FROM invoice_api_queue iq
        LEFT JOIN invoice_api_response ir ON iq.id = ir.queue_id
        ORDER BY ir.created_at DESC
      `;
      
      const result = await sqlite.allQuery(sql);
      logger.info(`Retrieved ${result.length} FBR responses from SQLite`);
      return result;
    }
  } catch (error) {
    logger.error(`Error retrieving FBR responses: ${error.message}`);
    throw error;
  }
}

// Export function to manually refresh Oracle availability
async function refreshOracleConnection() {
  await checkOracleAvailability();
  return useOracle;
}

module.exports = {
  getPendingInvoices,
  updateInvoiceStatus,
  saveInvoiceResponse,
  getInvoiceById,
  createInvoice,
  getAllInvoices,
  refreshOracleConnection,
  getFBRResponses
};