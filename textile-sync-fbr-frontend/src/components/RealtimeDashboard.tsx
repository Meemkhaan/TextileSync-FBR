import * as React from 'react';
import { useState, useEffect, useRef } from 'react';

interface SystemStatus {
  fbrApiStatus: string;
  lastCheck: string;
  uptime: number;
  totalSubmissions: number;
  successfulSubmissions: number;
  failedSubmissions: number;
  averageResponseTime: number;
  activeConnections: number;
  queueLength: number;
  successRate: number;
}

interface SubmissionUpdate {
  submissionId: string;
  invoiceNumber: string;
  status: string;
  attempt?: number;
  result?: any;
  error?: string;
}

const RealtimeDashboard: React.FC = () => {
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionUpdate[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    connectWebSocket();
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const connectWebSocket = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      setConnectionError(null);
      console.log('WebSocket connected');
      
      // Subscribe to channels
      ws.send(JSON.stringify({
        type: 'subscribe',
        channels: ['system_status', 'submissions']
      }));
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        handleWebSocketMessage(message);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      console.log('WebSocket disconnected');
    };

    ws.onerror = (error) => {
      setConnectionError('WebSocket connection failed');
      console.error('WebSocket error:', error);
    };
  };

  const handleWebSocketMessage = (message: any) => {
    switch (message.type) {
      case 'system_status':
      case 'system_status_update':
        setSystemStatus(message.data);
        break;
      
      case 'submission_queued':
        setSubmissions(prev => [{
          submissionId: message.data.submissionId,
          invoiceNumber: message.data.invoiceNumber,
          status: 'QUEUED',
          timestamp: new Date().toISOString()
        }, ...prev.slice(0, 9)]); // Keep last 10
        break;
      
      case 'submission_status_update':
        setSubmissions(prev => prev.map(sub => 
          sub.submissionId === message.data.submissionId 
            ? { ...sub, status: message.data.status, attempt: message.data.attempt }
            : sub
        ));
        break;
      
      case 'submission_completed':
      case 'submission_failed':
        setSubmissions(prev => prev.map(sub => 
          sub.submissionId === message.data.submissionId 
            ? { 
                ...sub, 
                status: message.data.status, 
                result: message.data.result,
                error: message.data.error
              }
            : sub
        ));
        break;
      
      default:
        console.log('Unknown message type:', message.type);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ONLINE':
      case 'COMPLETED':
        return 'text-green-600 bg-green-100';
      case 'OFFLINE':
      case 'FAILED':
        return 'text-red-600 bg-red-100';
      case 'PROCESSING':
        return 'text-yellow-600 bg-yellow-100';
      case 'QUEUED':
        return 'text-blue-600 bg-blue-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const formatUptime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  if (!systemStatus) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Connection Status */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
          Real-Time FBR Dashboard
        </h2>
        <div className="flex items-center space-x-4">
          <div className={`flex items-center space-x-2 ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
            <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className="text-sm font-medium">
              {isConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          {connectionError && (
            <button
              onClick={connectWebSocket}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Reconnect
            </button>
          )}
        </div>
      </div>

      {/* System Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">FBR API Status</p>
              <p className={`text-lg font-semibold ${getStatusColor(systemStatus.fbrApiStatus)}`}>
                {systemStatus.fbrApiStatus}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Success Rate</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {systemStatus.successRate}%
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
              <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Queue Length</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {systemStatus.queueLength}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Connections</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {systemStatus.activeConnections}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Submission Statistics</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Total Submissions</span>
              <span className="font-semibold">{systemStatus.totalSubmissions}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Successful</span>
              <span className="font-semibold text-green-600">{systemStatus.successfulSubmissions}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Failed</span>
              <span className="font-semibold text-red-600">{systemStatus.failedSubmissions}</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">System Information</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Uptime</span>
              <span className="font-semibold">{formatUptime(systemStatus.uptime)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Last Check</span>
              <span className="font-semibold">
                {systemStatus.lastCheck ? new Date(systemStatus.lastCheck).toLocaleTimeString() : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Avg Response Time</span>
              <span className="font-semibold">{systemStatus.averageResponseTime}ms</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Live Submissions</h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {submissions.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-sm">No recent submissions</p>
            ) : (
              submissions.map((submission, index) => (
                <div key={submission.submissionId} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
                  <div>
                    <p className="text-sm font-medium">{submission.invoiceNumber}</p>
                    <p className="text-xs text-gray-500">{submission.status}</p>
                  </div>
                  <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(submission.status)}`}>
                    {submission.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Connection Error */}
      {connectionError && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">
          <strong className="font-bold">Connection Error!</strong>
          <span className="block sm:inline"> {connectionError}</span>
        </div>
      )}
    </div>
  );
};

export default RealtimeDashboard; 