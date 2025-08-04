/**
 * TextileSync-FBR Invoice Routes
 * Handles HTTP requests related to invoices
 */

const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoice');

// Get FBR responses (must come before /:id route)
router.get('/fbr-responses', invoiceController.getFBRResponses);

// Trigger invoice processing
router.post('/trigger-processing', invoiceController.triggerProcessing);

// Get all invoices
router.get('/', invoiceController.getAllInvoices);

// Create new invoice
router.post('/', invoiceController.createInvoice);

// Get invoice by ID
router.get('/:id', invoiceController.getInvoiceById);

// Update invoice
router.put('/:id', invoiceController.updateInvoice);

// Delete invoice
router.delete('/:id', invoiceController.deleteInvoice);

module.exports = router;