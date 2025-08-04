import axios from 'axios';

// Determine API base URL based on environment
const getApiBaseUrl = () => {
  if (process.env.NODE_ENV === 'production') {
    // In production, use relative URLs for Vercel deployment
    return '/api';
  }
  // In development, use the proxy configuration
  return '/api';
};

const API_BASE_URL = getApiBaseUrl();

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

class ApiService {
  private getHeaders() {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    };
  }

  // Authentication
  async login(email: string, password: string): Promise<ApiResponse<any>> {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/login`, {
        email,
        password
      });
      
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Login failed'
      };
    }
  }

  async register(userData: any): Promise<ApiResponse<any>> {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/register`, userData);
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Registration failed'
      };
    }
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  // Invoices
  async getInvoices(): Promise<ApiResponse<any[]>> {
    try {
      const response = await axios.get(`${API_BASE_URL}/invoices`, {
        headers: this.getHeaders()
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to fetch invoices'
      };
    }
  }

  async createInvoice(invoiceData: any): Promise<ApiResponse<any>> {
    try {
      const response = await axios.post(`${API_BASE_URL}/invoices`, invoiceData, {
        headers: this.getHeaders()
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to create invoice'
      };
    }
  }

  async getInvoiceById(id: string): Promise<ApiResponse<any>> {
    try {
      const response = await axios.get(`${API_BASE_URL}/invoices/${id}`, {
        headers: this.getHeaders()
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to fetch invoice'
      };
    }
  }

  // FBR Responses
  async getFBRResponses(): Promise<ApiResponse<any[]>> {
    try {
      const response = await axios.get(`${API_BASE_URL}/invoices/fbr-responses`, {
        headers: this.getHeaders()
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to fetch FBR responses'
      };
    }
  }

  // Real-time Stats
  async getRealTimeStats(): Promise<ApiResponse<any>> {
    try {
      const response = await axios.get(`${API_BASE_URL}/realtime/stats`, {
        headers: this.getHeaders()
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to fetch real-time stats'
      };
    }
  }

  // Customers
  async getCustomers(): Promise<ApiResponse<any[]>> {
    try {
      const response = await axios.get(`${API_BASE_URL}/customers`, {
        headers: this.getHeaders()
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to fetch customers'
      };
    }
  }

  // Products
  async getProducts(): Promise<ApiResponse<any[]>> {
    try {
      const response = await axios.get(`${API_BASE_URL}/products`, {
        headers: this.getHeaders()
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to fetch products'
      };
    }
  }

  // Todos
  async getTodos(): Promise<ApiResponse<any[]>> {
    try {
      const response = await axios.get(`${API_BASE_URL}/todos`, {
        headers: this.getHeaders()
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to fetch todos'
      };
    }
  }

  async createTodo(todoData: any): Promise<ApiResponse<any>> {
    try {
      const response = await axios.post(`${API_BASE_URL}/todos`, todoData, {
        headers: this.getHeaders()
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to create todo'
      };
    }
  }

  async updateTodo(id: string, todoData: any): Promise<ApiResponse<any>> {
    try {
      const response = await axios.put(`${API_BASE_URL}/todos/${id}`, todoData, {
        headers: this.getHeaders()
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to update todo'
      };
    }
  }

  async deleteTodo(id: string): Promise<ApiResponse<any>> {
    try {
      const response = await axios.delete(`${API_BASE_URL}/todos/${id}`, {
        headers: this.getHeaders()
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to delete todo'
      };
    }
  }

  // Health check
  async getHealth(): Promise<ApiResponse<any>> {
    try {
      const response = await axios.get('/health');
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Health check failed'
      };
    }
  }
}

export const API = new ApiService();