# 🚀 TextileSync-FBR Enterprise - Vercel Deployment Guide

## 📋 Prerequisites

1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
2. **GitHub Repository**: Push your code to GitHub
3. **Node.js 18+**: Ensure compatibility
4. **Environment Variables**: Prepare your production environment

## 🔧 Deployment Steps

### 1. **Prepare Your Repository**

```bash
# Ensure all files are committed
git add .
git commit -m "Prepare for Vercel deployment"
git push origin main
```

### 2. **Environment Variables Setup**

Create a `.env` file for local testing and set up Vercel environment variables:

```env
# Database Configuration
DB_USER=your_oracle_user
DB_PASSWORD=your_oracle_password
DB_CONNECTION_STRING=your_oracle_connection_string

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=24h

# FBR API Configuration
FBR_API_URL=https://fbr.gov.pk/api
FBR_API_KEY=your_fbr_api_key
FBR_API_SECRET=your_fbr_api_secret

# Production Settings
NODE_ENV=production
PORT=3000

# CORS Origins (Update with your domain)
ALLOWED_ORIGINS=https://your-app.vercel.app,https://your-domain.com
```

### 3. **Vercel Dashboard Setup**

1. **Connect Repository**:
   - Go to [vercel.com/dashboard](https://vercel.com/dashboard)
   - Click "New Project"
   - Import your GitHub repository

2. **Configure Build Settings**:
   - **Framework Preset**: Node.js
   - **Root Directory**: `./` (root of project)
   - **Build Command**: `npm run build`
   - **Output Directory**: `textile-sync-fbr-frontend/dist`
   - **Install Command**: `npm install`

3. **Environment Variables**:
   - Add all environment variables from your `.env` file
   - **Important**: Update `ALLOWED_ORIGINS` with your Vercel domain

### 4. **Deploy Configuration**

The `vercel.json` file is already configured for:
- ✅ **API Routes**: All `/api/*` routes go to the Node.js backend
- ✅ **Static Files**: Frontend build served from `/dist`
- ✅ **SPA Routing**: React Router handled properly
- ✅ **Security Headers**: Helmet.js configured
- ✅ **Rate Limiting**: Express rate limiting enabled

### 5. **Deploy**

```bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Deploy
vercel --prod
```

## 🔒 **Production Security Checklist**

### ✅ **Environment Variables**
- [ ] `JWT_SECRET` (strong, unique key)
- [ ] `FBR_API_KEY` (real FBR credentials)
- [ ] `FBR_API_SECRET` (real FBR credentials)
- [ ] `DB_PASSWORD` (secure database password)
- [ ] `ALLOWED_ORIGINS` (your production domains)

### ✅ **Security Headers**
- [ ] Helmet.js configured
- [ ] CORS properly set
- [ ] Rate limiting enabled
- [ ] Content Security Policy active

### ✅ **Database Security**
- [ ] Oracle connection encrypted
- [ ] SQLite file permissions secure
- [ ] Database credentials rotated

## 🌐 **Domain Configuration**

### **Custom Domain Setup**
1. **Add Domain in Vercel**:
   - Go to Project Settings → Domains
   - Add your custom domain
   - Update DNS records as instructed

2. **Update Environment Variables**:
   ```env
   ALLOWED_ORIGINS=https://your-domain.com,https://www.your-domain.com
   ```

3. **SSL Certificate**:
   - Vercel automatically provides SSL
   - No additional configuration needed

## 📊 **Monitoring & Analytics**

### **Vercel Analytics**
- **Performance Monitoring**: Built-in
- **Error Tracking**: Automatic
- **Real-time Logs**: Available in dashboard

### **Health Checks**
```bash
# Test your deployed API
curl https://your-app.vercel.app/health
```

Expected Response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": 3600,
  "fbrStatus": "ONLINE",
  "activeConnections": 0,
  "queueLength": 0,
  "successRate": 100
}
```

## 🔧 **Post-Deployment Verification**

### **1. API Endpoints Test**
```bash
# Health Check
curl https://your-app.vercel.app/health

# FBR Responses
curl https://your-app.vercel.app/api/invoices/fbr-responses

# Real-time Stats
curl https://your-app.vercel.app/api/realtime/stats
```

### **2. Frontend Functionality**
- [ ] Login/Logout works
- [ ] Dashboard loads
- [ ] FBR Response Viewer accessible
- [ ] Real-time monitoring active
- [ ] Dark mode toggle works

### **3. Database Connectivity**
- [ ] SQLite working (fallback)
- [ ] Oracle connection (if configured)
- [ ] Data persistence verified

## 🚨 **Important Considerations**

### **⚠️ Oracle Database**
- **Vercel Limitations**: Oracle connections may not work in serverless environment
- **Solution**: Use SQLite for production or external database service
- **Recommendation**: Consider PlanetScale, Supabase, or AWS RDS

### **⚠️ WebSocket Limitations**
- **Vercel Serverless**: WebSocket connections have limitations
- **Alternative**: Use external WebSocket service (Socket.io, Pusher)
- **Real-time Updates**: May need to implement polling instead

### **⚠️ File System**
- **Read-only**: Vercel file system is read-only
- **SQLite**: Database file will be reset on each deployment
- **Solution**: Use external database service

## 🔄 **Continuous Deployment**

### **Automatic Deployments**
- **GitHub Integration**: Automatic deployment on push to main
- **Preview Deployments**: Automatic for pull requests
- **Environment Variables**: Inherited from production

### **Deployment Commands**
```bash
# Deploy to production
vercel --prod

# Deploy to preview
vercel

# Rollback to previous version
vercel --prod --force
```

## 📈 **Performance Optimization**

### **Frontend Optimization**
- ✅ **Code Splitting**: React.lazy() implemented
- ✅ **Bundle Optimization**: Vite build optimized
- ✅ **Image Optimization**: Vercel handles automatically
- ✅ **CDN**: Global CDN included

### **Backend Optimization**
- ✅ **Rate Limiting**: 100 requests per 15 minutes
- ✅ **Compression**: Automatic gzip compression
- ✅ **Caching**: Vercel edge caching
- ✅ **Security**: Helmet.js headers

## 🆘 **Troubleshooting**

### **Common Issues**

1. **Build Failures**:
   ```bash
   # Check build logs
   vercel logs your-app-name
   ```

2. **Environment Variables**:
   - Verify all required variables are set
   - Check for typos in variable names

3. **CORS Errors**:
   - Update `ALLOWED_ORIGINS` with your domain
   - Check browser console for specific errors

4. **Database Issues**:
   - SQLite file permissions
   - Oracle connection strings
   - Network connectivity

### **Support Resources**
- **Vercel Documentation**: [vercel.com/docs](https://vercel.com/docs)
- **Community Forum**: [github.com/vercel/vercel/discussions](https://github.com/vercel/vercel/discussions)
- **Status Page**: [vercel-status.com](https://vercel-status.com)

## 🎉 **Success Checklist**

- [ ] **Deployment Successful**: No build errors
- [ ] **Health Check Passing**: `/health` endpoint responding
- [ ] **Frontend Loading**: React app accessible
- [ ] **Authentication Working**: Login/logout functional
- [ ] **API Endpoints**: All routes responding
- [ ] **Database Connected**: Data persistence verified
- [ ] **Real-time Features**: Monitoring active
- [ ] **Security Headers**: Helmet.js active
- [ ] **SSL Certificate**: HTTPS working
- [ ] **Custom Domain**: Configured (if applicable)

## 🚀 **Go Live!**

Your TextileSync-FBR Enterprise application is now ready for production use! 

**Production URL**: `https://your-app.vercel.app`

**Demo Credentials**: 
- **Username**: demo@example.com
- **Password**: demo123

---

*For enterprise support and custom configurations, contact the development team.* 