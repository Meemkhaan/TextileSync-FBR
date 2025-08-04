# FBR Response Guide for TextileSync-FBR

This guide explains how to check and understand FBR (Federal Board of Revenue) API responses in the TextileSync-FBR application.

## How FBR Responses Are Tracked

### 1. **Database Storage**
FBR responses are stored in the `invoice_api_response` table with the following structure:

```sql
-- SQLite Schema
CREATE TABLE invoice_api_response (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    queue_id INTEGER,
    response_data TEXT,
    status_code INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (queue_id) REFERENCES invoice_api_queue(id)
);
```

### 2. **Response Tracking Process**

1. **Invoice Submission**: Invoice data is sent to FBR API
2. **Response Capture**: API response is logged and stored
3. **Status Update**: Invoice status is updated based on response
4. **Error Handling**: Failed submissions are retried

## How to Check FBR Responses

### **Method 1: Application Logs**

Check the application logs for FBR API responses:

```bash
# View recent logs
tail -f logs/combined.log | grep "FBR API"

# View error logs
tail -f logs/error.log | grep "FBR"
```

**Example Log Entries:**
```
2025-08-04 01:20:30 [TextileSync-FBR] info: Submitting invoice to FBR API: {"buyerName":"Textile Traders","salesTax":1500,"hsCode":"5208.11.00"}
2025-08-04 01:20:30 [TextileSync-FBR] info: FBR API response received: {"status":"success","invoiceNumber":"FBR-2024-001","qrCode":"data:image/png;base64,..."}
2025-08-04 01:20:30 [TextileSync-FBR] error: FBR API error response: {"Message":"No HTTP resource was found that matches the request URI"}
```

### **Method 2: Database Queries**

Query the database directly to check FBR responses:

```sql
-- Check all FBR responses
SELECT 
    iq.invoice_id,
    iq.buyer_name,
    iq.sales_tax,
    iq.status as invoice_status,
    ir.status_code as fbr_status_code,
    ir.response_data as fbr_response,
    ir.created_at as response_time
FROM invoice_api_queue iq
LEFT JOIN invoice_api_response ir ON iq.invoice_id = ir.queue_id
ORDER BY ir.created_at DESC;

-- Check failed FBR submissions
SELECT 
    iq.invoice_id,
    iq.buyer_name,
    ir.status_code,
    ir.response_data
FROM invoice_api_queue iq
JOIN invoice_api_response ir ON iq.invoice_id = ir.queue_id
WHERE ir.status_code != 200
ORDER BY ir.created_at DESC;
```

### **Method 3: API Endpoints**

Use the application's API endpoints to check responses:

```bash
# Get all invoices with FBR responses
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:3000/api/invoices

# Get specific invoice with FBR response
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:3000/api/invoices/1
```

### **Method 4: Frontend Dashboard**

1. **Login** to the application: http://localhost:5173
2. **Navigate** to the Invoices section
3. **View** invoice details including FBR response status
4. **Check** the Reports section for FBR submission statistics

## Understanding FBR Response Types

### **Successful Responses**

```json
{
  "status": "success",
  "invoiceNumber": "FBR-2024-001",
  "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
  "timestamp": "2024-08-04T06:50:49Z",
  "fbrReference": "FBR-REF-123456"
}
```

### **Error Responses**

```json
{
  "status": "error",
  "errorCode": "INVALID_HS_CODE",
  "message": "HS Code 5208.11.00 is not valid for textile products",
  "timestamp": "2024-08-04T06:50:49Z"
}
```

### **Common FBR Error Codes**

| Error Code | Description | Solution |
|------------|-------------|----------|
| `INVALID_HS_CODE` | HS Code not found in FBR database | Update HS code to valid textile code |
| `INVALID_AMOUNT` | Sales tax amount exceeds limits | Verify tax calculation |
| `DUPLICATE_INVOICE` | Invoice already submitted | Check for duplicate submissions |
| `AUTHENTICATION_FAILED` | API key invalid or expired | Renew FBR API credentials |
| `SERVICE_UNAVAILABLE` | FBR system temporarily down | Retry after some time |

## FBR Response Status Codes

### **HTTP Status Codes**

- **200**: Success - Invoice submitted successfully
- **400**: Bad Request - Invalid data format
- **401**: Unauthorized - Invalid API credentials
- **403**: Forbidden - Insufficient permissions
- **404**: Not Found - API endpoint not available
- **500**: Internal Server Error - FBR system error

### **Application Status Codes**

- **PENDING**: Invoice queued for submission
- **PROCESSING**: Invoice being submitted to FBR
- **COMPLETED**: FBR submission successful
- **FAILED**: FBR submission failed
- **RETRY**: Scheduled for retry

## Monitoring FBR Responses

### **Real-time Monitoring**

```javascript
// Check FBR response status every 5 minutes
setInterval(async () => {
  const pendingInvoices = await getPendingInvoices();
  for (const invoice of pendingInvoices) {
    console.log(`Invoice ${invoice.invoice_id}: ${invoice.status}`);
  }
}, 5 * 60 * 1000);
```

### **Response Analytics**

```sql
-- FBR submission success rate
SELECT 
    COUNT(*) as total_submissions,
    SUM(CASE WHEN ir.status_code = 200 THEN 1 ELSE 0 END) as successful,
    SUM(CASE WHEN ir.status_code != 200 THEN 1 ELSE 0 END) as failed,
    ROUND(SUM(CASE WHEN ir.status_code = 200 THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) as success_rate
FROM invoice_api_queue iq
LEFT JOIN invoice_api_response ir ON iq.invoice_id = ir.queue_id
WHERE ir.created_at >= datetime('now', '-7 days');
```

## Troubleshooting FBR Responses

### **1. Check API Configuration**

Verify FBR API settings in `.env`:

```env
FBR_API_URL=https://fbr.gov.pk/api/invoice
FBR_API_KEY=your_fbr_api_key_here
```

### **2. Test API Connection**

```bash
# Test FBR API connectivity
curl -X POST $FBR_API_URL \
  -H "Authorization: $FBR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"test": "connection"}'
```

### **3. Verify Invoice Data Format**

Ensure invoice data matches FBR requirements:

```json
{
  "buyerName": "Textile Traders",
  "salesTax": 1500.00,
  "stWithheldAtSource": 0,
  "extraTax": 0,
  "furtherTax": 1,
  "hsCode": "5208.11.00"
}
```

### **4. Check Network Connectivity**

```bash
# Test network connectivity to FBR
ping fbr.gov.pk
telnet fbr.gov.pk 443
```

## FBR Response Best Practices

### **1. Always Log Responses**
- Log both successful and failed responses
- Include request data for debugging
- Store response timestamps

### **2. Implement Retry Logic**
- Retry failed submissions with exponential backoff
- Set maximum retry attempts
- Alert on persistent failures

### **3. Monitor Response Times**
- Track average response time
- Alert on slow responses
- Optimize batch processing

### **4. Validate Response Data**
- Verify response format
- Check for required fields
- Validate QR code generation

## Current Application Status

Based on the logs, the application is currently:

✅ **Successfully connecting** to SQLite database  
✅ **Logging FBR API attempts**  
⚠️ **Getting 404 errors** from FBR API (expected - no real FBR endpoint configured)  
✅ **Storing response data** in database  
✅ **Handling errors gracefully**  

The application is ready for production FBR integration once the actual FBR API credentials and endpoints are configured. 