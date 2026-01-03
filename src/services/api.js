// Mock API untuk simulasi backend
const MOCK_API_URL = 'https://api.habit-tracker.mock/v1';
const MOCK_TOKEN = 'mock_token_12345';

class ApiService {
  constructor() {
    this.token = MOCK_TOKEN;
    this.isConnected = false;
  }

  // Simulate network delay
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Simulate login/get token
  async login(username, password) {
    await this.delay(1000);
    this.token = `mock_token_${Date.now()}`;
    this.isConnected = true;
    
    return {
      success: true,
      token: this.token,
      user: {
        id: 'user_123',
        username: username || 'demo_user',
        email: 'user@example.com'
      }
    };
  }

  // Sync habits to "backend"
  async syncHabits(habits) {
    if (!this.isConnected) {
      throw new Error('Not connected to API');
    }

    await this.delay(500);
    
    console.log('📤 Syncing habits to API:', habits.length);
    
    // Simulate API response
    return {
      success: true,
      timestamp: new Date().toISOString(),
      syncedCount: habits.length,
      data: habits.map(habit => ({
        ...habit,
        syncedAt: new Date().toISOString(),
        serverId: `server_${habit.id}`
      }))
    };
  }

  // Get habits from "backend"
  async getHabits() {
    if (!this.isConnected) {
      throw new Error('Not connected to API');
    }

    await this.delay(800);
    
    // Return mock data
    return {
      success: true,
      habits: [
        {
          id: 'mock_1',
          name: 'Olahraga Pagi',
          description: 'Lari atau workout 30 menit',
          category: 'health',
          goalPerWeek: 5,
          reminder: '06:30',
          color: '#4CAF50',
          history: [],
          streak: 0,
          createdAt: new Date().toISOString()
        }
      ]
    };
  }

  // Upload stats/analytics
  async uploadStats(stats) {
    await this.delay(300);
    
    return {
      success: true,
      received: stats,
      processedAt: new Date().toISOString()
    };
  }

  // Check connection
  async checkConnection() {
    await this.delay(200);
    return {
      connected: this.isConnected,
      timestamp: new Date().toISOString()
    };
  }

  // Logout/disconnect
  logout() {
    this.isConnected = false;
    this.token = null;
  }
}

export default new ApiService();