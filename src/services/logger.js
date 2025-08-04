/**
 * TextileSync-FBR Logger Service
 * Configures Winston logger for application-wide logging
 */

const { createLogger, format, transports } = require('winston');
const { combine, timestamp, printf, colorize } = format;
const path = require('path');

// Define log format
const logFormat = printf(({ level, message, timestamp }) => {
  return `${timestamp} [TextileSync-FBR] ${level}: ${message}`;
});

// Create the logger
const logger = createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    logFormat
  ),
  defaultMeta: { service: 'TextileSync-FBR' },
  transports: [
    // Console transport
    new transports.Console({
      format: combine(
        colorize(),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        logFormat
      )
    }),
    // Error log file transport
    new transports.File({ 
      filename: path.join('logs', 'error.log'), 
      level: 'error' 
    }),
    // Combined log file transport
    new transports.File({ 
      filename: path.join('logs', 'combined.log') 
    })
  ],
  exitOnError: false
});

// Create a stream object with a write function that will be used by Morgan
const stream = {
  write: (message) => {
    logger.info(message.trim());
  }
};

module.exports = {
  logger,
  stream
};