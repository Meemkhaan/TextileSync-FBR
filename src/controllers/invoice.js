/**
 * TextileSync-FBR Invoice Controller
 * Handles HTTP requests related to invoices
 */

const invoiceModel = require('../models/invoice');
const fbrApi = require('../services/fbrApi');
const { logger } = require('../services/logger');
const Joi = require('joi');

// Validation schema for creating an invoice
const createInvoiceSchema = Joi.object({
  customerId: Joi.number().required(),
  buyerName: Joi.string().required(),
  salesTax: Joi.number().required(),
  hsCode: Joi.string().required()
});

/**
 * Get FBR responses for all invoices
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function getFBRResponses(req, res) {
  try {
    const responses = await invoiceModel.getFBRResponses();
    res.json(responses);
  } catch (error) {
    logger.error(`Error in getFBRResponses: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Process pending invoices in the queue
 * This function is called by a scheduler every 5 minutes
 */
async function processPendingInvoices() {
  try {
    logger.info('Starting to process pending invoices');
    
    // Get pending invoices from the queue (limit to 10 at a time)
    const pendingInvoices = await invoiceModel.getPendingInvoices(10);
    
    if (pendingInvoices.length === 0) {
      logger.info('No pending invoices to process');
      return;
    }
    
    logger.info(`Processing ${pendingInvoices.length} pending invoices`);
    
    // Update status to PROCESSING
    for (const invoice of pendingInvoices) {
      await invoiceModel.updateInvoiceStatus(invoice.INVOICE_ID, 'PROCESSING');
    }
    
    // Format invoices for FBR API submission
    const formattedInvoices = pendingInvoices.map(invoice => ({
      invoiceId: invoice.INVOICE_ID,
      ...fbrApi.formatInvoiceForSubmission(invoice)
    }));
    
    // Submit invoices to FBR API in batch
    const results = await fbrApi.submitInvoiceBatch(formattedInvoices);
    
    // Process results and update database
    for (const result of results) {
      const { invoiceId, success, response, error } = result;
      
      if (success) {
        // Update invoice status to COMPLETED
        await invoiceModel.updateInvoiceStatus(invoiceId, 'COMPLETED');
        
        // Save successful response
        await invoiceModel.saveInvoiceResponse(
          invoiceId,
          response.statusC || 'SUCCESS',
          JSON.stringify(response)
        );
      } else {
        // Update invoice status to FAILED
        await invoiceModel.updateInvoiceStatus(invoiceId, 'FAILED');
        
        // Save error response
        await invoiceModel.saveInvoiceResponse(
          invoiceId,
          'ERROR',
          error || 'Unknown error'
        );
      }
    }
    
    logger.info('Finished processing pending invoices');
  } catch (error) {
    logger.error(`Error processing pending invoices: ${error.message}`);
  }
}

/**
 * Get all invoices
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function getAllInvoices(req, res) {
  try {
    const invoices = await invoiceModel.getAllInvoices();
    res.json(invoices);
  } catch (error) {
    logger.error(`Error in getAllInvoices: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Get invoice by ID
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function getInvoiceById(req, res) {
  try {
    const invoiceId = parseInt(req.params.id);
    
    if (isNaN(invoiceId)) {
      return res.status(400).json({ error: 'Invalid invoice ID' });
    }
    
    const invoice = await invoiceModel.getInvoiceById(invoiceId);
    
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    
    res.json(invoice);
  } catch (error) {
    logger.error(`Error in getInvoiceById: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Create a new invoice
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function createInvoice(req, res) {
  try {
    // Validate request body
    const { error, value } = createInvoiceSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    // Create invoice in database
    const invoiceId = await invoiceModel.createInvoice(value);
    
    res.status(201).json({ 
      message: 'Invoice created successfully', 
      invoiceId 
    });
  } catch (error) {
    logger.error(`Error in createInvoice: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Update an invoice
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function updateInvoice(req, res) {
  try {
    const invoiceId = parseInt(req.params.id);
    
    if (isNaN(invoiceId)) {
      return res.status(400).json({ error: 'Invalid invoice ID' });
    }
    
    // Update invoice logic would go here
    res.json({ message: 'Invoice updated successfully' });
  } catch (error) {
    logger.error(`Error in updateInvoice: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Delete an invoice
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function deleteInvoice(req, res) {
  try {
    const invoiceId = parseInt(req.params.id);
    
    if (isNaN(invoiceId)) {
      return res.status(400).json({ error: 'Invalid invoice ID' });
    }
    
    // Delete invoice logic would go here
    res.json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    logger.error(`Error in deleteInvoice: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Manually trigger processing of pending invoices
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function triggerProcessing(req, res) {
  try {
    // Start processing in background
    processPendingInvoices().catch(err => {
      logger.error(`Background processing error: ${err.message}`);
    });
    
    res.json({ message: 'Invoice processing triggered' });
  } catch (error) {
    logger.error(`Error in triggerProcessing: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  processPendingInvoices,
  getAllInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  deleteInvoice,
  triggerProcessing,
  getFBRResponses
};