/**
 * TextileSync-FBR Invoice Tests
 * Tests for invoice-related functionality
 */

const invoiceController = require('../src/controllers/invoice');
const invoiceModel = require('../src/models/invoice');
const fbrApi = require('../src/services/fbrApi');

// Mock dependencies
jest.mock('../src/models/invoice');
jest.mock('../src/services/fbrApi');
jest.mock('../src/services/logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn()
  }
}));

describe('Invoice Controller', () => {
  // Reset mocks before each test
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('processPendingInvoices', () => {
    it('should process pending invoices successfully', async () => {
      // Mock data
      const mockPendingInvoices = [
        { INVOICE_ID: 1, BUYER_NAME: 'Textile Traders', SALES_TAX: 1500, HS_CODE: '52081110' }
      ];
      
      const mockApiResponse = { $id: '123', version: '1.0', statusC: 'SUCCESS' };
      
      // Setup mocks
      invoiceModel.getPendingInvoices.mockResolvedValue(mockPendingInvoices);
      invoiceModel.updateInvoiceStatus.mockResolvedValue(true);
      invoiceModel.saveInvoiceResponse.mockResolvedValue(true);
      
      fbrApi.formatInvoiceForSubmission.mockReturnValue({
        buyerName: 'Textile Traders',
        salesTax: 1500,
        hsCode: '52081110'
      });
      
      fbrApi.submitInvoiceBatch.mockResolvedValue([
        { invoiceId: 1, success: true, response: mockApiResponse }
      ]);
      
      // Call the function
      await invoiceController.processPendingInvoices();
      
      // Assertions
      expect(invoiceModel.getPendingInvoices).toHaveBeenCalledWith(10);
      expect(invoiceModel.updateInvoiceStatus).toHaveBeenCalledWith(1, 'PROCESSING');
      expect(fbrApi.formatInvoiceForSubmission).toHaveBeenCalledWith(mockPendingInvoices[0]);
      expect(fbrApi.submitInvoiceBatch).toHaveBeenCalled();
      expect(invoiceModel.updateInvoiceStatus).toHaveBeenCalledWith(1, 'COMPLETED');
      expect(invoiceModel.saveInvoiceResponse).toHaveBeenCalledWith(
        1,
        'SUCCESS',
        JSON.stringify(mockApiResponse)
      );
    });
    
    it('should handle API errors gracefully', async () => {
      // Mock data
      const mockPendingInvoices = [
        { INVOICE_ID: 1, BUYER_NAME: 'Textile Traders', SALES_TAX: 1500, HS_CODE: '52081110' }
      ];
      
      // Setup mocks
      invoiceModel.getPendingInvoices.mockResolvedValue(mockPendingInvoices);
      invoiceModel.updateInvoiceStatus.mockResolvedValue(true);
      invoiceModel.saveInvoiceResponse.mockResolvedValue(true);
      
      fbrApi.formatInvoiceForSubmission.mockReturnValue({
        buyerName: 'Textile Traders',
        salesTax: 1500,
        hsCode: '52081110'
      });
      
      fbrApi.submitInvoiceBatch.mockResolvedValue([
        { invoiceId: 1, success: false, error: 'API Error' }
      ]);
      
      // Call the function
      await invoiceController.processPendingInvoices();
      
      // Assertions
      expect(invoiceModel.updateInvoiceStatus).toHaveBeenCalledWith(1, 'FAILED');
      expect(invoiceModel.saveInvoiceResponse).toHaveBeenCalledWith(
        1,
        'ERROR',
        'API Error'
      );
    });
    
    it('should handle empty pending invoices', async () => {
      // Setup mocks
      invoiceModel.getPendingInvoices.mockResolvedValue([]);
      
      // Call the function
      await invoiceController.processPendingInvoices();
      
      // Assertions
      expect(invoiceModel.updateInvoiceStatus).not.toHaveBeenCalled();
      expect(fbrApi.submitInvoiceBatch).not.toHaveBeenCalled();
    });
  });
  
  describe('getAllInvoices', () => {
    it('should return all invoices', async () => {
      // Mock data
      const mockInvoices = [
        { INVOICE_ID: 1, BUYER_NAME: 'Textile Traders' },
        { INVOICE_ID: 2, BUYER_NAME: 'Fabric World' }
      ];
      
      // Setup mocks
      invoiceModel.getAllInvoices.mockResolvedValue(mockInvoices);
      
      // Mock Express req and res
      const req = {};
      const res = {
        json: jest.fn()
      };
      
      // Call the function
      await invoiceController.getAllInvoices(req, res);
      
      // Assertions
      expect(invoiceModel.getAllInvoices).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith(mockInvoices);
    });
    
    it('should handle errors', async () => {
      // Setup mocks
      invoiceModel.getAllInvoices.mockRejectedValue(new Error('Database error'));
      
      // Mock Express req and res
      const req = {};
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      
      // Call the function
      await invoiceController.getAllInvoices(req, res);
      
      // Assertions
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });
  
  describe('getInvoiceById', () => {
    it('should return an invoice by ID', async () => {
      // Mock data
      const mockInvoice = { INVOICE_ID: 1, BUYER_NAME: 'Textile Traders' };
      
      // Setup mocks
      invoiceModel.getInvoiceById.mockResolvedValue(mockInvoice);
      
      // Mock Express req and res
      const req = {
        params: { id: '1' }
      };
      const res = {
        json: jest.fn()
      };
      
      // Call the function
      await invoiceController.getInvoiceById(req, res);
      
      // Assertions
      expect(invoiceModel.getInvoiceById).toHaveBeenCalledWith(1);
      expect(res.json).toHaveBeenCalledWith(mockInvoice);
    });
    
    it('should return 404 if invoice not found', async () => {
      // Setup mocks
      invoiceModel.getInvoiceById.mockResolvedValue(null);
      
      // Mock Express req and res
      const req = {
        params: { id: '999' }
      };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      
      // Call the function
      await invoiceController.getInvoiceById(req, res);
      
      // Assertions
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ error: 'Invoice not found' });
    });
  });
  
  describe('createInvoice', () => {
    it('should create a new invoice', async () => {
      // Mock data
      const mockInvoiceData = {
        customerId: 1,
        buyerName: 'Textile Traders',
        salesTax: 1500,
        hsCode: '52081110'
      };
      
      // Setup mocks
      invoiceModel.createInvoice.mockResolvedValue(1);
      
      // Mock Express req and res
      const req = {
        body: mockInvoiceData
      };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      
      // Call the function
      await invoiceController.createInvoice(req, res);
      
      // Assertions
      expect(invoiceModel.createInvoice).toHaveBeenCalledWith(mockInvoiceData);
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Invoice created successfully',
        invoiceId: 1
      });
    });
    
    it('should validate request body', async () => {
      // Mock data with missing required field
      const mockInvoiceData = {
        customerId: 1,
        // Missing buyerName
        salesTax: 1500,
        hsCode: '52081110'
      };
      
      // Mock Express req and res
      const req = {
        body: mockInvoiceData
      };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      
      // Call the function
      await invoiceController.createInvoice(req, res);
      
      // Assertions
      expect(invoiceModel.createInvoice).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        error: expect.stringContaining('required')
      });
    });
  });
});