/**
 * Enterprise Real-Time FBR Monitoring Service
 * Provides live monitoring of FBR API interactions and system health
 * Supports WebSocket connections for real-time updates
 */

const WebSocket = require('ws');
const { logger } = require('./logger');
const fbrApi = require('./fbrApi');
const EventEmitter = require('events');

class RealtimeMonitor extends EventEmitter {
  constructor() {
    super();
    this.connections = new Map();
    this.monitoringInterval = null;
    this.systemStatus = {
      fbrApiStatus: 'UNKNOWN',
      lastCheck: null,
      uptime: 0,
      totalSubmissions: 0,
      successfulSubmissions: 0,
      failedSubmissions: 0,
      averageResponseTime: 0
    };
    this.submissionQueue = [];
    this.processingQueue = false;
  }

  /**
   * Initialize real-time monitoring
   */
  async initialize() {
    logger.info('Initializing real-time FBR monitoring service');
    
    // Start system health monitoring
    this.startSystemMonitoring();
    
    // Start queue processing
    this.processSubmissionQueue();
    
    logger.info('Real-time monitoring service initialized');
  }

  /**
   * Start WebSocket server for real-time updates
   * @param {Object} server - HTTP server instance
   */
  startWebSocketServer(server) {
    this.wss = new WebSocket.Server({ server });
    
    this.wss.on('connection', (ws, req) => {
      const connectionId = this.generateConnectionId();
      this.connections.set(connectionId, {
        ws,
        connectedAt: new Date(),
        lastActivity: new Date(),
        subscriptions: new Set()
      });

      logger.info(`WebSocket client connected: ${connectionId}`);

      // Send initial system status
      ws.send(JSON.stringify({
        type: 'system_status',
        data: this.systemStatus
      }));

      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          this.handleWebSocketMessage(connectionId, data);
        } catch (error) {
          logger.error(`WebSocket message error: ${error.message}`);
        }
      });

      ws.on('close', () => {
        this.connections.delete(connectionId);
        logger.info(`WebSocket client disconnected: ${connectionId}`);
      });

      ws.on('error', (error) => {
        logger.error(`WebSocket error for ${connectionId}: ${error.message}`);
        this.connections.delete(connectionId);
      });
    });

    logger.info('WebSocket server started for real-time FBR monitoring');
  }

  /**
   * Handle WebSocket messages from clients
   * @param {string} connectionId - Connection identifier
   * @param {Object} message - Message data
   */
  handleWebSocketMessage(connectionId, message) {
    const connection = this.connections.get(connectionId);
    if (!connection) return;

    connection.lastActivity = new Date();

    switch (message.type) {
      case 'subscribe':
        if (message.channels) {
          message.channels.forEach(channel => {
            connection.subscriptions.add(channel);
          });
          this.sendToConnection(connectionId, {
            type: 'subscription_confirmed',
            channels: Array.from(connection.subscriptions)
          });
        }
        break;

      case 'unsubscribe':
        if (message.channels) {
          message.channels.forEach(channel => {
            connection.subscriptions.delete(channel);
          });
        }
        break;

      case 'ping':
        this.sendToConnection(connectionId, { type: 'pong' });
        break;

      default:
        logger.warn(`Unknown WebSocket message type: ${message.type}`);
    }
  }

  /**
   * Send message to specific WebSocket connection
   * @param {string} connectionId - Connection identifier
   * @param {Object} message - Message to send
   */
  sendToConnection(connectionId, message) {
    const connection = this.connections.get(connectionId);
    if (connection && connection.ws.readyState === WebSocket.OPEN) {
      try {
        connection.ws.send(JSON.stringify(message));
      } catch (error) {
        logger.error(`Error sending message to ${connectionId}: ${error.message}`);
        this.connections.delete(connectionId);
      }
    }
  }

  /**
   * Broadcast message to all connected clients
   * @param {Object} message - Message to broadcast
   * @param {Array} channels - Optional channels to filter by
   */
  broadcast(message, channels = null) {
    this.connections.forEach((connection, connectionId) => {
      if (channels) {
        const hasSubscription = channels.some(channel => 
          connection.subscriptions.has(channel)
        );
        if (!hasSubscription) return;
      }

      this.sendToConnection(connectionId, message);
    });
  }

  /**
   * Start system health monitoring
   */
  startSystemMonitoring() {
    this.monitoringInterval = setInterval(async () => {
      await this.checkSystemHealth();
    }, 30000); // Check every 30 seconds
  }

  /**
   * Check FBR system health and update status
   */
  async checkSystemHealth() {
    try {
      const status = await fbrApi.getSystemStatus();
      
      this.systemStatus.fbrApiStatus = status.status;
      this.systemStatus.lastCheck = new Date().toISOString();
      this.systemStatus.uptime = Date.now() - this.systemStatus.startTime;

      // Broadcast system status update
      this.broadcast({
        type: 'system_status_update',
        data: this.systemStatus
      }, ['system_status']);

      // Emit event for other services
      this.emit('systemStatusUpdate', this.systemStatus);

    } catch (error) {
      logger.error(`System health check failed: ${error.message}`);
      this.systemStatus.fbrApiStatus = 'ERROR';
      this.systemStatus.lastCheck = new Date().toISOString();
    }
  }

  /**
   * Add invoice submission to real-time queue
   * @param {Object} invoiceData - Invoice data
   * @returns {Promise<Object>} - Submission result
   */
  async queueInvoiceSubmission(invoiceData) {
    const submissionId = this.generateSubmissionId();
    
    const submission = {
      id: submissionId,
      invoiceData,
      status: 'QUEUED',
      createdAt: new Date().toISOString(),
      attempts: 0,
      maxAttempts: 3
    };

    this.submissionQueue.push(submission);
    
    // Broadcast queue update
    this.broadcast({
      type: 'submission_queued',
      data: {
        submissionId,
        invoiceNumber: invoiceData.invoiceNumber,
        status: 'QUEUED'
      }
    }, ['submissions']);

    logger.info(`Invoice ${invoiceData.invoiceNumber} queued for FBR submission (ID: ${submissionId})`);
    
    return { submissionId, status: 'QUEUED' };
  }

  /**
   * Process submission queue with real-time updates
   */
  async processSubmissionQueue() {
    if (this.processingQueue) return;
    
    this.processingQueue = true;
    
    while (true) {
      if (this.submissionQueue.length === 0) {
        await this.delay(1000);
        continue;
      }

      const submission = this.submissionQueue.shift();
      
      try {
        // Update status to processing
        submission.status = 'PROCESSING';
        submission.attempts++;
        
        this.broadcast({
          type: 'submission_status_update',
          data: {
            submissionId: submission.id,
            invoiceNumber: submission.invoiceData.invoiceNumber,
            status: 'PROCESSING',
            attempt: submission.attempts
          }
        }, ['submissions']);

        // Submit to FBR
        const result = await fbrApi.submitInvoice(submission.invoiceData);
        
        // Update statistics
        this.systemStatus.totalSubmissions++;
        if (result.success) {
          this.systemStatus.successfulSubmissions++;
        } else {
          this.systemStatus.failedSubmissions++;
        }

        // Update submission status
        submission.status = result.success ? 'COMPLETED' : 'FAILED';
        submission.result = result;
        submission.completedAt = new Date().toISOString();

        // Broadcast completion
        this.broadcast({
          type: 'submission_completed',
          data: {
            submissionId: submission.id,
            invoiceNumber: submission.invoiceData.invoiceNumber,
            status: submission.status,
            result: result
          }
        }, ['submissions']);

        // Emit event for other services
        this.emit('submissionCompleted', submission);

        logger.info(`FBR submission completed for ${submission.invoiceData.invoiceNumber}: ${submission.status}`);

      } catch (error) {
        submission.status = 'FAILED';
        submission.error = error.message;
        submission.completedAt = new Date().toISOString();

        this.systemStatus.failedSubmissions++;

        this.broadcast({
          type: 'submission_failed',
          data: {
            submissionId: submission.id,
            invoiceNumber: submission.invoiceData.invoiceNumber,
            status: 'FAILED',
            error: error.message
          }
        }, ['submissions']);

        logger.error(`FBR submission failed for ${submission.invoiceData.invoiceNumber}: ${error.message}`);
      }

      // Rate limiting
      await this.delay(2000);
    }
  }

  /**
   * Get real-time statistics
   * @returns {Object} - Current statistics
   */
  getStatistics() {
    return {
      ...this.systemStatus,
      activeConnections: this.connections.size,
      queueLength: this.submissionQueue.length,
      successRate: this.systemStatus.totalSubmissions > 0 
        ? (this.systemStatus.successfulSubmissions / this.systemStatus.totalSubmissions * 100).toFixed(2)
        : 0
    };
  }

  /**
   * Generate unique connection ID
   * @returns {string} - Connection ID
   */
  generateConnectionId() {
    return `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate unique submission ID
   * @returns {string} - Submission ID
   */
  generateSubmissionId() {
    return `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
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
   * Cleanup resources
   */
  cleanup() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }
    
    this.connections.forEach((connection, connectionId) => {
      if (connection.ws.readyState === WebSocket.OPEN) {
        connection.ws.close();
      }
    });
    
    this.connections.clear();
    logger.info('Real-time monitoring service cleaned up');
  }
}

// Export singleton instance
const realtimeMonitor = new RealtimeMonitor();
module.exports = realtimeMonitor; 