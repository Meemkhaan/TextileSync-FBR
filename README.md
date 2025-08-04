# TextileSync-FBR Enterprise

**Enterprise-grade FBR (Federal Board of Revenue) Digital Invoicing Integration System for Pakistan**

A comprehensive, real-time solution for textile companies to integrate with Pakistan's FBR digital invoicing system, providing live monitoring, compliance management, and enterprise-level features.

## 🚀 Enterprise Features

### **Real-Time FBR Integration**
- **Live WebSocket Monitoring**: Real-time status updates of FBR submissions
- **Enterprise API Service**: Robust FBR API integration with retry mechanisms
- **Compliance Management**: Full adherence to FBR digital invoicing requirements
- **Audit Trail**: Complete logging of all FBR interactions for compliance

### **Advanced Dashboard**
- **Real-Time Dashboard**: Live system status, submission tracking, and performance metrics
- **FBR Response Viewer**: Detailed view of all FBR submissions with QR codes
- **Enterprise Monitoring**: System health, uptime, and performance analytics
- **Live Submissions**: Real-time tracking of invoice submissions to FBR

### **Enterprise Architecture**
- **Hybrid Database**: Oracle (primary) + SQLite (fallback) architecture
- **WebSocket Server**: Real-time communication for live updates
- **Queue Management**: Robust submission queue with retry logic
- **Security**: JWT authentication, encryption, and audit logging

## 📋 FBR Compliance Features

### **Digital Invoicing Requirements**
- ✅ **NTN/STRN Integration**: Automatic NTN and STRN number validation
- ✅ **HS Code Management**: Proper HS code handling for textile products
- ✅ **Tax Calculation**: Accurate sales tax and federal excise calculations
- ✅ **QR Code Generation**: FBR-compliant QR codes for successful submissions
- ✅ **Real-time Validation**: Pre-submission validation against FBR requirements

### **Data Security & Compliance**
- ✅ **Encrypted Communication**: Secure API communication with FBR
- ✅ **Audit Logging**: Complete trail of all FBR interactions
- ✅ **Data Retention**: 7-year compliance data retention
- ✅ **Access Control**: Role-based access and authentication

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   FBR API       │
│   (React)       │◄──►│   (Node.js)     │◄──►│   (Pakistan)    │
│                 │    │                 │    │                 │
│ • Real-time     │    │ • WebSocket     │    │ • Digital       │
│ • Dashboard     │    │ • Queue Mgmt    │    │   Invoicing     │
│ • FBR Viewer    │    │ • Oracle/SQLite │    │ • QR Codes      │
│ • Live Updates  │    │ • Enterprise    │    │ • Compliance    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🛠️ Technology Stack

### **Backend**
- **Node.js 18+** with Express.js
- **Oracle Database** (Primary) + **SQLite** (Fallback)
- **WebSocket** for real-time communication
- **JWT** for authentication
- **Winston** for enterprise logging

### **Frontend**
- **React 18** with TypeScript
- **Vite** for fast development
- **Tailwind CSS** for styling
- **WebSocket** for live updates
- **Chart.js** for analytics

### **FBR Integration**
- **RESTful API** communication
- **Retry mechanisms** with exponential backoff
- **Rate limiting** to comply with FBR requirements
- **Real-time status** monitoring

## 📦 Installation

### **Prerequisites**
- Node.js 18+ 
- Oracle Database 21c (optional - SQLite fallback available)
- FBR API credentials (for production)

### **Quick Start**

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-org/textile-sync-fbr.git
   cd textile-sync-fbr
   ```

2. **Install dependencies**
   ```bash
   npm install
   cd textile-sync-fbr-frontend
   npm install
   cd ..
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your FBR credentials and database settings
   ```

4. **Start the application**
   ```bash
   # Development mode (recommended)
   npm run dev:full
   
   # Production mode
   cd textile-sync-fbr-frontend
   npm run build
   cd ..
   npm start
   ```

## 🎯 Usage

### **Access the Application**
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **Health Check**: http://localhost:3000/health
- **Real-time Stats**: http://localhost:3000/api/realtime/stats

### **Demo Account**
- **Email**: demo@example.com
- **Password**: demo123

### **Key Features**

#### **1. Real-Time Dashboard**
- Live FBR API status monitoring
- Real-time submission tracking
- System performance metrics
- WebSocket connection status

#### **2. FBR Response Viewer**
- Complete FBR submission history
- Detailed response analysis
- QR code display for successful submissions
- Error tracking and resolution

#### **3. Enterprise Monitoring**
- System health checks
- Performance analytics
- Queue management
- Success rate tracking

## 🔧 Configuration

### **Environment Variables**

Create a `.env` file with the following configuration:

```env
# FBR API Configuration
FBR_API_URL=https://fbr.gov.pk/api/v1
FBR_API_KEY=your_api_key
FBR_CLIENT_ID=your_client_id
FBR_CLIENT_SECRET=your_client_secret
FBR_NTN_NUMBER=your_ntn_number
FBR_STRN_NUMBER=your_strn_number

# Database Configuration
ORACLE_HOST=localhost
ORACLE_PORT=1521
ORACLE_SERVICE=XE
ORACLE_USER=textile_sync
ORACLE_PASSWORD=your_password

# Security
JWT_SECRET=your_jwt_secret
BCRYPT_ROUNDS=12

# Real-time Configuration
WS_HEARTBEAT_INTERVAL=30000
HEALTH_CHECK_INTERVAL=30000
```

### **FBR Integration Setup**

1. **Obtain FBR Credentials**
   - Register with FBR for digital invoicing
   - Get API credentials from PRAL
   - Configure NTN and STRN numbers

2. **Configure Business Information**
   - Set up company details
   - Configure tax rates
   - Set up product HS codes

3. **Test Integration**
   - Use sandbox environment first
   - Validate invoice formats
   - Test QR code generation

## 📊 API Endpoints

### **Authentication**
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout

### **Invoices**
- `GET /api/invoices` - Get all invoices
- `POST /api/invoices` - Create new invoice
- `GET /api/invoices/fbr-responses` - Get FBR responses
- `POST /api/invoices/trigger-processing` - Trigger processing

### **Real-time**
- `GET /api/realtime/stats` - Get real-time statistics
- `GET /health` - System health check

### **WebSocket Events**
- `system_status` - System status updates
- `submission_queued` - New submission queued
- `submission_status_update` - Submission status change
- `submission_completed` - Submission completed
- `submission_failed` - Submission failed

## 🔒 Security Features

### **Authentication & Authorization**
- JWT-based authentication
- Role-based access control
- Session management
- Secure password hashing

### **Data Protection**
- Encrypted communication with FBR
- Secure API key management
- Audit trail logging
- Data retention compliance

### **Enterprise Security**
- CORS configuration
- Rate limiting
- Input validation
- SQL injection prevention

## 📈 Monitoring & Analytics

### **Real-Time Metrics**
- FBR API response times
- Submission success rates
- Queue length monitoring
- System uptime tracking

### **Performance Analytics**
- Average response times
- Error rate tracking
- Throughput monitoring
- Resource utilization

### **Compliance Reporting**
- FBR submission reports
- Audit trail exports
- Tax calculation reports
- Error analysis reports

## 🚀 Deployment

### **Production Setup**

1. **Environment Configuration**
   ```bash
   NODE_ENV=production
   PORT=3000
   SSL_ENABLED=true
   ```

2. **Database Setup**
   ```bash
   # Oracle Database
   npm run db:migrate
   npm run db:seed
   
   # Or SQLite (fallback)
   npm run db:init
   ```

3. **SSL Configuration**
   ```bash
   SSL_CERT_PATH=/path/to/certificate.crt
   SSL_KEY_PATH=/path/to/private.key
   ```

4. **Process Management**
   ```bash
   # Using PM2
   npm install -g pm2
   pm2 start ecosystem.config.js
   ```

### **Docker Deployment**

```bash
# Build the application
docker build -t textilesync-fbr .

# Run with environment variables
docker run -p 3000:3000 \
  -e FBR_API_KEY=your_key \
  -e FBR_CLIENT_ID=your_id \
  textilesync-fbr
```

## 🔧 Development

### **Development Mode**
```bash
# Start both backend and frontend
npm run dev:full

# Backend only
npm run dev

# Frontend only
cd textile-sync-fbr-frontend
npm run dev
```

### **Testing**
```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage
```

### **Code Quality**
```bash
# Lint code
npm run lint

# Format code
npm run format
```

## 📋 FBR Compliance Checklist

### **✅ Digital Invoicing Requirements**
- [x] NTN/STRN number integration
- [x] HS code management
- [x] Tax calculation accuracy
- [x] QR code generation
- [x] Real-time validation
- [x] Secure API communication

### **✅ Data Management**
- [x] 7-year data retention
- [x] Audit trail logging
- [x] Encrypted data storage
- [x] Access control
- [x] Backup procedures

### **✅ System Requirements**
- [x] High availability
- [x] Real-time monitoring
- [x] Error handling
- [x] Performance optimization
- [x] Security compliance

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the ISC License.

## 🆘 Support

### **Documentation**
- [API Documentation](./docs/api.md)
- [FBR Integration Guide](./docs/fbr-integration.md)
- [Deployment Guide](./docs/deployment.md)

### **Contact**
- **Email**: support@textilesync.com
- **Phone**: +92-300-1234567
- **Website**: https://textilesync.com

## 🔄 Version History

### **v2.0.0 (Current)**
- ✅ Enterprise real-time monitoring
- ✅ WebSocket live updates
- ✅ FBR compliance management
- ✅ Advanced dashboard
- ✅ Queue management system

### **v1.0.0**
- ✅ Basic FBR integration
- ✅ Invoice management
- ✅ SQLite database
- ✅ React frontend

---

**TextileSync-FBR Enterprise** - Empowering textile businesses with real-time FBR digital invoicing integration.