/**
 * Enterprise FBR API Integration Service
 * Handles real-time communication with FBR's digital invoicing system
 * Compliant with Pakistan's FBR requirements and PRAL integration
 */

const axios = require('axios');
const { logger } = require('./logger');
const crypto = require('crypto');

class FBRAPIService {
  constructor() {
    this.baseURL = process.env.FBR_API_URL || 'https://fbr.gov.pk/api/v1';
    this.apiKey = process.env.FBR_API_KEY;
    this.clientId = process.env.FBR_CLIENT_ID;
    this.clientSecret = process.env.FBR_CLIENT_SECRET;
    this.ntnNumber = process.env.FBR_NTN_NUMBER;
    this.strnNumber = process.env.FBR_STRN_NUMBER;
    this.maxRetries = 3;
    this.retryDelay = 2000; // 2 seconds
    this.sessionToken = null;
    this.tokenExpiry = null;
  }

  /**
   * Generate FBR-compliant invoice hash for security
   * @param {Object} invoiceData - Invoice data
   * @returns {string} - SHA256 hash
   */
  generateInvoiceHash(invoiceData) {
    const hashString = `${invoiceData.invoiceNumber}${invoiceData.totalAmount}${invoiceData.date}${this.ntnNumber}`;
    return crypto.createHash('sha256').update(hashString).digest('hex');
  }

  /**
   * Authenticate with FBR API and get session token
   * @returns {Promise<string>} - Session token
   */
  async authenticate() {
    try {
      if (this.sessionToken && this.tokenExpiry && Date.now() < this.tokenExpiry) {
        return this.sessionToken;
      }

      const authData = {
        clientId: this.clientId,
        clientSecret: this.clientSecret,
        ntnNumber: this.ntnNumber,
        strnNumber: this.strnNumber,
        timestamp: new Date().toISOString()
      };

      const response = await axios.post(`${this.baseURL}/auth/token`, authData, {
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.apiKey
        },
        timeout: 10000
      });

      if (response.data.success && response.data.token) {
        this.sessionToken = response.data.token;
        this.tokenExpiry = Date.now() + (response.data.expiresIn * 1000);
        logger.info('FBR authentication successful');
        return this.sessionToken;
      } else {
        throw new Error('FBR authentication failed: Invalid response');
      }
    } catch (error) {
      logger.error(`FBR authentication error: ${error.message}`);
      throw new Error(`FBR authentication failed: ${error.message}`);
    }
  }

  /**
   * Format invoice data according to FBR requirements
   * @param {Object} invoiceData - Raw invoice data
   * @returns {Object} - FBR-compliant invoice format
   */
  formatInvoiceForFBR(invoiceData) {
    const fbrInvoice = {
      // FBR Required Fields
      invoiceNumber: invoiceData.invoiceNumber,
      invoiceDate: new Date(invoiceData.date).toISOString().split('T')[0],
      ntnNumber: this.ntnNumber,
      strnNumber: this.strnNumber,
      buyerName: invoiceData.buyerName,
      buyerNtn: invoiceData.buyerNtn || '',
      buyerStrn: invoiceData.buyerStrn || '',
      buyerPhone: invoiceData.buyerPhone || '',
      buyerAddress: invoiceData.buyerAddress || '',

      // Financial Details
      totalAmount: parseFloat(invoiceData.totalAmount),
      salesTax: parseFloat(invoiceData.salesTax),
      federalExcise: parseFloat(invoiceData.federalExcise || 0),
      discount: parseFloat(invoiceData.discount || 0),
      netAmount: parseFloat(invoiceData.totalAmount) - parseFloat(invoiceData.discount || 0),

      // Product Details
      items: invoiceData.items.map(item => ({
        itemName: item.name,
        itemCode: item.hsCode,
        quantity: parseFloat(item.quantity),
        unitPrice: parseFloat(item.unitPrice),
        totalPrice: parseFloat(item.totalPrice),
        salesTaxRate: parseFloat(item.salesTaxRate || 17),
        salesTaxAmount: parseFloat(item.salesTaxAmount)
      })),

      // Compliance Fields
      invoiceType: invoiceData.invoiceType || 'STANDARD',
      paymentMode: invoiceData.paymentMode || 'CASH',
      currency: 'PKR',
      exchangeRate: 1,
      
      // Security
      invoiceHash: this.generateInvoiceHash(invoiceData),
      timestamp: new Date().toISOString(),
      
      // Additional FBR Fields
      posId: process.env.FBR_POS_ID || '',
      posUser: process.env.FBR_POS_USER || '',
      deviceId: process.env.FBR_DEVICE_ID || '',
      deviceType: 'WEB',
      integrationType: 'API'
    };

    return fbrInvoice;
  }

  /**
   * Submit single invoice to FBR with retry mechanism
   * @param {Object} invoiceData - Invoice data
   * @returns {Promise<Object>} - FBR response
   */
  async submitInvoice(invoiceData) {
    let lastError = null;
    
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const token = await this.authenticate();
        const fbrInvoice = this.formatInvoiceForFBR(invoiceData);
        
        logger.info(`Submitting invoice ${invoiceData.invoiceNumber} to FBR (attempt ${attempt})`);
        
        const response = await axios.post(`${this.baseURL}/invoices/submit`, fbrInvoice, {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            'X-API-Key': this.apiKey,
            'X-Request-ID': crypto.randomUUID()
          },
          timeout: 30000
        });

        const result = {
          success: response.data.success,
          invoiceNumber: invoiceData.invoiceNumber,
          fbrInvoiceId: response.data.fbrInvoiceId,
          qrCode: response.data.qrCode,
          responseData: response.data,
          statusCode: response.status,
          timestamp: new Date().toISOString()
        };

        logger.info(`FBR submission successful for invoice ${invoiceData.invoiceNumber}`);
        return result;

      } catch (error) {
        lastError = error;
        logger.warn(`FBR submission attempt ${attempt} failed for invoice ${invoiceData.invoiceNumber}: ${error.message}`);
        
        if (attempt < this.maxRetries) {
          await this.delay(this.retryDelay * attempt);
        }
      }
    }

    logger.error(`FBR submission failed for invoice ${invoiceData.invoiceNumber} after ${this.maxRetries} attempts`);
    throw new Error(`FBR submission failed: ${lastError.message}`);
  }

  /**
   * Submit multiple invoices in batch with real-time tracking
   * @param {Array} invoices - Array of invoice data
   * @returns {Promise<Array>} - Array of submission results
   */
  async submitInvoiceBatch(invoices) {
    const results = [];
    const batchId = crypto.randomUUID();
    
    logger.info(`Starting FBR batch submission with ${invoices.length} invoices (Batch ID: ${batchId})`);
    
    for (let i = 0; i < invoices.length; i++) {
      const invoice = invoices[i];
      try {
        const result = await this.submitInvoice(invoice);
        result.batchId = batchId;
        result.batchIndex = i + 1;
        result.batchTotal = invoices.length;
        results.push(result);
        
        // Real-time progress logging
        logger.info(`Batch progress: ${i + 1}/${invoices.length} invoices processed`);
        
      } catch (error) {
        const errorResult = {
          success: false,
          invoiceNumber: invoice.invoiceNumber,
          error: error.message,
          batchId: batchId,
          batchIndex: i + 1,
          batchTotal: invoices.length,
          timestamp: new Date().toISOString()
        };
        results.push(errorResult);
        logger.error(`Batch submission error for invoice ${invoice.invoiceNumber}: ${error.message}`);
      }
      
      // Rate limiting - FBR API has rate limits
      if (i < invoices.length - 1) {
        await this.delay(1000); // 1 second delay between submissions
      }
    }
    
    const successCount = results.filter(r => r.success).length;
    logger.info(`FBR batch submission completed: ${successCount}/${invoices.length} successful`);
    
    return results;
  }

  /**
   * Get real-time invoice status from FBR
   * @param {string} fbrInvoiceId - FBR invoice ID
   * @returns {Promise<Object>} - Invoice status
   */
  async getInvoiceStatus(fbrInvoiceId) {
    try {
      const token = await this.authenticate();
      
      const response = await axios.get(`${this.baseURL}/invoices/status/${fbrInvoiceId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'X-API-Key': this.apiKey
        },
        timeout: 10000
      });

      return {
        success: true,
        fbrInvoiceId: fbrInvoiceId,
        status: response.data.status,
        statusDetails: response.data.statusDetails,
        lastUpdated: response.data.lastUpdated,
        responseData: response.data
      };
    } catch (error) {
      logger.error(`Error getting FBR invoice status for ${fbrInvoiceId}: ${error.message}`);
      throw new Error(`FBR status check failed: ${error.message}`);
    }
  }

  /**
   * Validate invoice data against FBR requirements
   * @param {Object} invoiceData - Invoice data to validate
   * @returns {Object} - Validation result
   */
  validateInvoiceData(invoiceData) {
    const errors = [];
    const warnings = [];

    // Required field validation
    if (!invoiceData.invoiceNumber) {
      errors.push('Invoice number is required');
    }
    if (!invoiceData.buyerName) {
      errors.push('Buyer name is required');
    }
    if (!invoiceData.totalAmount || invoiceData.totalAmount <= 0) {
      errors.push('Valid total amount is required');
    }
    if (!invoiceData.salesTax || invoiceData.salesTax < 0) {
      errors.push('Valid sales tax amount is required');
    }
    if (!invoiceData.items || invoiceData.items.length === 0) {
      errors.push('At least one item is required');
    }

    // FBR-specific validations
    if (invoiceData.totalAmount > 50000 && !invoiceData.buyerNtn) {
      warnings.push('NTN number recommended for invoices above PKR 50,000');
    }
    if (invoiceData.totalAmount > 100000 && !invoiceData.buyerStrn) {
      warnings.push('STRN number recommended for invoices above PKR 100,000');
    }

    // Item-level validations
    invoiceData.items.forEach((item, index) => {
      if (!item.hsCode) {
        errors.push(`HS Code is required for item ${index + 1}`);
      }
      if (!item.name) {
        errors.push(`Item name is required for item ${index + 1}`);
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Get FBR system status and health
   * @returns {Promise<Object>} - System status
   */
  async getSystemStatus() {
    try {
      const response = await axios.get(`${this.baseURL}/system/status`, {
        headers: {
          'X-API-Key': this.apiKey
        },
        timeout: 5000
      });

      return {
        success: true,
        status: response.data.status,
        message: response.data.message,
        timestamp: response.data.timestamp,
        version: response.data.version
      };
    } catch (error) {
      logger.error(`FBR system status check failed: ${error.message}`);
      return {
        success: false,
        status: 'OFFLINE',
        message: 'Unable to connect to FBR system',
        error: error.message
      };
    }
  }

  /**
   * Utility function for delays
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise} - Promise that resolves after delay
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Log FBR API interaction for audit purposes
   * @param {string} action - API action performed
   * @param {Object} data - Data involved in action
   * @param {Object} result - Result of action
   */
  logAPIAudit(action, data, result) {
    const auditLog = {
      timestamp: new Date().toISOString(),
      action,
      data: {
        invoiceNumber: data.invoiceNumber,
        totalAmount: data.totalAmount,
        ntnNumber: this.ntnNumber
      },
      result: {
        success: result.success,
        statusCode: result.statusCode,
        fbrInvoiceId: result.fbrInvoiceId
      },
      sessionId: crypto.randomUUID()
    };

    logger.info(`FBR API Audit: ${JSON.stringify(auditLog)}`);
  }
}

// Export singleton instance
const fbrApi = new FBRAPIService();
module.exports = fbrApi;