import * as React from 'react';
import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

const Dashboard: React.FC = () => {
  const salesChartRef = useRef<HTMLCanvasElement | null>(null);
  const revenueChartRef = useRef<HTMLCanvasElement | null>(null);

  const salesChartInstance = useRef<Chart | null>(null);
  const revenueChartInstance = useRef<Chart | null>(null);

  useEffect(() => {
    // Destroy existing charts
    if (salesChartInstance.current) {
      salesChartInstance.current.destroy();
    }
    if (revenueChartInstance.current) {
      revenueChartInstance.current.destroy();
    }

    // Sample data - replace with actual API data
    const salesData = {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      datasets: [{
        label: 'Monthly Sales',
        data: [65, 59, 80, 81, 56, 55],
        fill: false,
        borderColor: 'rgb(75, 192, 192)',
        tension: 0.1
      }]
    };

    const revenueData = {
      labels: ['Q1', 'Q2', 'Q3', 'Q4'],
      datasets: [{
        label: 'Quarterly Revenue',
        data: [300, 450, 380, 500],
        backgroundColor: [
          'rgba(255, 99, 132, 0.5)',
          'rgba(54, 162, 235, 0.5)',
          'rgba(255, 206, 86, 0.5)',
          'rgba(75, 192, 192, 0.5)'
        ],
        borderColor: [
          'rgba(255, 99, 132, 1)',
          'rgba(54, 162, 235, 1)',
          'rgba(255, 206, 86, 1)',
          'rgba(75, 192, 192, 1)'
        ],
        borderWidth: 1
      }]
    };

    // Initialize charts
    if (salesChartRef.current) {
      salesChartInstance.current = new Chart(salesChartRef.current, {
        type: 'line',
        data: salesData,
        options: {
          responsive: true,
          plugins: {
            title: {
              display: true,
              text: 'Monthly Sales Trend'
            }
          },
          scales: {
            y: {
              beginAtZero: true
            }
          }
        }
      });
    }

    if (revenueChartRef.current) {
      revenueChartInstance.current = new Chart(revenueChartRef.current, {
        type: 'bar',
        data: revenueData,
        options: {
          responsive: true,
          plugins: {
            title: {
              display: true,
              text: 'Quarterly Revenue'
            }
          },
          scales: {
            y: {
              beginAtZero: true
            }
          }
        }
      });
    }
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Dashboard Overview
        </h1>
        <div className="flex space-x-2">
          <button className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 transition-colors duration-200">
            <i className="fas fa-download mr-2"></i>
            Export Report
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full">
              <i className="fas fa-dollar-sign text-blue-500 dark:text-blue-300 text-xl"></i>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Revenue</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">$54,230</p>
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <span className="text-green-500 text-sm font-medium">
              <i className="fas fa-arrow-up mr-1"></i>
              12%
            </span>
            <span className="text-gray-400 text-sm ml-2">from last month</span>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-full">
              <i className="fas fa-shopping-cart text-green-500 dark:text-green-300 text-xl"></i>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Orders</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">845</p>
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <span className="text-green-500 text-sm font-medium">
              <i className="fas fa-arrow-up mr-1"></i>
              8%
            </span>
            <span className="text-gray-400 text-sm ml-2">from last month</span>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-full">
              <i className="fas fa-users text-purple-500 dark:text-purple-300 text-xl"></i>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Customers</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">1,290</p>
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <span className="text-green-500 text-sm font-medium">
              <i className="fas fa-arrow-up mr-1"></i>
              15%
            </span>
            <span className="text-gray-400 text-sm ml-2">from last month</span>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-3 bg-yellow-100 dark:bg-yellow-900 rounded-full">
              <i className="fas fa-box text-yellow-500 dark:text-yellow-300 text-xl"></i>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Products</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">320</p>
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <span className="text-red-500 text-sm font-medium">
              <i className="fas fa-arrow-down mr-1"></i>
              3%
            </span>
            <span className="text-gray-400 text-sm ml-2">from last month</span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <canvas ref={salesChartRef}></canvas>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <canvas ref={revenueChartRef}></canvas>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Activity</h2>
        <div className="space-y-4">
          {[
            { type: 'order', message: 'New order #1234 from John Doe', time: '5 minutes ago' },
            { type: 'customer', message: 'New customer registration: Sarah Smith', time: '1 hour ago' },
            { type: 'product', message: 'Product stock update: Cotton Fabric (10 units added)', time: '2 hours ago' },
            { type: 'invoice', message: 'Invoice #5678 has been paid', time: '3 hours ago' }
          ].map((activity, index) => (
            <div key={index} className="flex items-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div className="flex-shrink-0">
                <i className={`fas fa-${activity.type === 'order' ? 'shopping-cart' : 
                  activity.type === 'customer' ? 'user' :
                  activity.type === 'product' ? 'box' : 'file-invoice'} 
                  text-blue-500 dark:text-blue-400`}></i>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-900 dark:text-white">{activity.message}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{activity.time}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;