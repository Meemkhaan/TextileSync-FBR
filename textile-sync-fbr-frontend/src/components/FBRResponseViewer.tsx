import * as React from 'react';
import { useState, useEffect } from 'react';
import { API } from '../services/api';

interface FBRResponse {
  id: number;
  invoice_id: number;
  invoice_number: string;
  total_amount: number;
  status: string;
  fbr_status_code?: number;
  fbr_response?: string;
  response_time?: string;
}

const FBRResponseViewer: React.FC = () => {
  const [responses, setResponses] = useState<FBRResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedResponse, setSelectedResponse] = useState<FBRResponse | null>(null);

  useEffect(() => {
    fetchFBRResponses();
  }, []);

  const fetchFBRResponses = async () => {
    try {
      setLoading(true);
      const response = await API.getFBRResponses();
      if (response.success && response.data) {
        setResponses(response.data);
        setError(null);
      } else {
        setError(response.error || 'Failed to fetch FBR responses');
      }
    } catch (_err) {
      setError('Failed to fetch FBR responses');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string, fbrStatusCode?: number) => {
    if (fbrStatusCode === 200) return 'bg-green-100 text-green-800';
    if (fbrStatusCode && fbrStatusCode >= 400) return 'bg-red-100 text-red-800';
    if (status === 'completed') return 'bg-green-100 text-green-800';
    if (status === 'failed') return 'bg-red-100 text-red-800';
    if (status === 'pending') return 'bg-yellow-100 text-yellow-800';
    return 'bg-gray-100 text-gray-800';
  };

  const getStatusText = (status: string, fbrStatusCode?: number) => {
    if (fbrStatusCode === 200) return 'SUCCESS';
    if (fbrStatusCode && fbrStatusCode >= 400) return 'FAILED';
    return status.toUpperCase();
  };

  const parseFBRResponse = (responseData: string) => {
    try {
      return JSON.parse(responseData);
    } catch {
      return { error: 'Invalid JSON response' };
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
        <strong className="font-bold">Error!</strong>
        <span className="block sm:inline"> {error}</span>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">FBR Response Viewer</h2>
        <button
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
          onClick={fetchFBRResponses}
        >
          Refresh
        </button>
      </div>

      {responses.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500 dark:text-gray-400">No FBR responses found.</p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">
            Create some invoices first to see FBR responses.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Response List */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">FBR Submissions</h3>
            <div className="space-y-3">
              {responses.map((response) => (
                <div
                  key={response.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedResponse?.id === response.id
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                  }`}
                  onClick={() => setSelectedResponse(response)}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">
                        {response.invoice_number}
                      </h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Amount: ${response.total_amount?.toFixed(2) || '0.00'}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {response.response_time ? new Date(response.response_time).toLocaleString() : 'No response time'}
                      </p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(response.status, response.fbr_status_code)}`}>
                      {getStatusText(response.status, response.fbr_status_code)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Response Details */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Response Details</h3>
            {selectedResponse ? (
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white">Invoice Information</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      <strong>Invoice Number:</strong> {selectedResponse.invoice_number}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      <strong>Amount:</strong> ${selectedResponse.total_amount?.toFixed(2) || '0.00'}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      <strong>Status:</strong> {selectedResponse.status}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white">FBR Response</h4>
                    {selectedResponse.fbr_status_code ? (
                      <>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Status Code:</strong> {selectedResponse.fbr_status_code}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Response Time:</strong> {selectedResponse.response_time ? new Date(selectedResponse.response_time).toLocaleString() : 'N/A'}
                        </p>
                        {selectedResponse.fbr_response && (
                          <div className="mt-2">
                            <p className="text-sm font-medium text-gray-900 dark:text-white mb-2">Response Data:</p>
                            <pre className="bg-gray-100 dark:bg-gray-600 p-3 rounded text-xs overflow-x-auto">
                              {JSON.stringify(parseFBRResponse(selectedResponse.fbr_response), null, 2)}
                            </pre>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No FBR response available</p>
                    )}
                  </div>

                  {/* QR Code Display */}
                  {selectedResponse.fbr_response && (() => {
                    const parsed = parseFBRResponse(selectedResponse.fbr_response);
                    if (parsed.qrCode && selectedResponse.fbr_status_code === 200) {
                      return (
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white mb-2">QR Code</h4>
                          <img 
                            src={parsed.qrCode} 
                            alt="FBR QR Code" 
                            className="w-32 h-32 border rounded"
                          />
                        </div>
                      );
                    }
                    return null;
                  })()}
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg text-center">
                <p className="text-gray-500 dark:text-gray-400">Select a response to view details</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Statistics */}
      {responses.length > 0 && (
        <div className="mt-8">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">FBR Response Statistics</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-gray-700 p-4 rounded-lg border">
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Submissions</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{responses.length}</p>
            </div>
            <div className="bg-white dark:bg-gray-700 p-4 rounded-lg border">
              <p className="text-sm text-gray-500 dark:text-gray-400">Successful</p>
              <p className="text-2xl font-bold text-green-600">
                {responses.filter(r => r.fbr_status_code === 200).length}
              </p>
            </div>
            <div className="bg-white dark:bg-gray-700 p-4 rounded-lg border">
              <p className="text-sm text-gray-500 dark:text-gray-400">Failed</p>
              <p className="text-2xl font-bold text-red-600">
                {responses.filter(r => r.fbr_status_code && r.fbr_status_code >= 400).length}
              </p>
            </div>
            <div className="bg-white dark:bg-gray-700 p-4 rounded-lg border">
              <p className="text-sm text-gray-500 dark:text-gray-400">Success Rate</p>
              <p className="text-2xl font-bold text-blue-600">
                {responses.length > 0 
                  ? Math.round((responses.filter(r => r.fbr_status_code === 200).length / responses.length) * 100)
                  : 0}%
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FBRResponseViewer; 