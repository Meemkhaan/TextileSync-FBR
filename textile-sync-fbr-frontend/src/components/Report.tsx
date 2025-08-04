import * as React from 'react';
import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import { API } from '../services/api';

interface ReportData {
  salesOverTime: {
    labels: string[];
    data: number[];
  };
  topProducts: {
    name: string;
    sales: number;
  }[];
  customerStats: {
    total: number;
    new: number;
    returning: number;
  };
  revenueStats: {
    total: number;
    monthly: number;
    growth: number;
  };
}

const Report: React.FC = () => {
  const salesChartRef = useRef<HTMLCanvasElement | null>(null);
  const productsChartRef = useRef<HTMLCanvasElement | null>(null);

  const salesChartInstance = useRef<Chart | null>(null);
  const productsChartInstance = useRef<Chart | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await API.getReports('all', new Date().toISOString().split('T')[0], new Date().toISOString().split('T')[0]);
        const data: ReportData = response.data;

        // Destroy existing charts
        if (salesChartInstance.current) {
          salesChartInstance.current.destroy();
        }
        if (productsChartInstance.current) {
          productsChartInstance.current.destroy();
        }

        // Sales Over Time Chart
        if (salesChartRef.current) {
          salesChartInstance.current = new Chart(salesChartRef.current, {
            type: 'line',
            data: {
              labels: data.salesOverTime.labels,
              datasets: [{
                label: 'Sales',
                data: data.salesOverTime.data,
                borderColor: '#4F46E5',
                backgroundColor: 'rgba(79, 70, 229, 0.1)',
                fill: true,
                tension: 0.4
              }]
            },
            options: {
              responsive: true,
              plugins: {
                legend: {
                  display: false
                },
                tooltip: {
                  mode: 'index',
                  intersect: false
                }
              },
              scales: {
                y: {
                  beginAtZero: true,
                  grid: {
                    color: 'rgba(156, 163, 175, 0.1)'
                  },
                  ticks: {
                    callback: (value) => `$${value}`
                  }
                },
                x: {
                  grid: {
                    color: 'rgba(156, 163, 175, 0.1)'
                  }
                }
              }
            }
          });
        }

        // Top Products Chart
        if (productsChartRef.current) {
          productsChartInstance.current = new Chart(productsChartRef.current, {
            type: 'bar',
            data: {
              labels: data.topProducts.map(p => p.name),
              datasets: [{
                label: 'Sales',
                data: data.topProducts.map(p => p.sales),
                backgroundColor: '#4F46E5',
                borderRadius: 4
              }]
            },
            options: {
              responsive: true,
              plugins: {
                legend: {
                  display: false
                }
              },
              scales: {
                y: {
                  beginAtZero: true,
                  grid: {
                    color: 'rgba(156, 163, 175, 0.1)'
                  },
                  ticks: {
                    callback: (value) => `$${value}`
                  }
                },
                x: {
                  grid: {
                    display: false
                  }
                }
              }
            }
          });
        }
      } catch (error) {
        console.error('Failed to fetch report data:', error);
      }
    };

    fetchData();

    return () => {
      if (salesChartInstance.current) salesChartInstance.current.destroy();
      if (productsChartInstance.current) productsChartInstance.current.destroy();
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Revenue Stats */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Revenue</h3>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Revenue</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">$123,456</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Monthly Revenue</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">$12,345</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Growth</p>
              <p className="text-2xl font-semibold text-green-600">+15.3%</p>
            </div>
          </div>
        </div>

        {/* Customer Stats */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Customers</h3>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Customers</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">1,234</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">New Customers</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">123</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Returning Customers</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">1,111</p>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Quick Actions</h3>
          <div className="space-y-4">
            <button className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded">
              Generate Monthly Report
            </button>
            <button className="w-full bg-white hover:bg-gray-50 text-gray-900 font-medium py-2 px-4 rounded border border-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white dark:border-gray-600">
              Export Data
            </button>
            <button className="w-full bg-white hover:bg-gray-50 text-gray-900 font-medium py-2 px-4 rounded border border-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white dark:border-gray-600">
              Schedule Report
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Sales Over Time Chart */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Sales Over Time</h3>
          <div className="h-64">
            <canvas ref={salesChartRef}></canvas>
          </div>
        </div>

        {/* Top Products Chart */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Top Products</h3>
          <div className="h-64">
            <canvas ref={productsChartRef}></canvas>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Report;