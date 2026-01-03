export const COLORS = {
  primary: '#4CAF50',
  primaryLight: '#80E27E',
  primaryDark: '#087F23',
  secondary: '#2196F3',
  secondaryLight: '#6EC6FF',
  secondaryDark: '#0069C0',
  accent: '#FF9800',
  success: '#4CAF50',
  warning: '#FFC107',
  error: '#F44336',
  info: '#2196F3',
  
  // Light theme
  light: {
    background: '#F5F5F5',
    surface: '#FFFFFF',
    text: '#212121',
    textSecondary: '#757575',
    border: '#E0E0E0',
    card: '#FFFFFF',
  },
  
  // Dark theme
  dark: {
    background: '#121212',
    surface: '#1E1E1E',
    text: '#FFFFFF',
    textSecondary: '#B0B0B0',
    border: '#424242',
    card: '#2D2D2D',
  },
};

export const HABIT_CATEGORIES = [
  { id: 'health', name: 'Kesehatan', icon: '🏃‍♂️', color: '#4CAF50' },
  { id: 'study', name: 'Belajar', icon: '📚', color: '#2196F3' },
  { id: 'work', name: 'Pekerjaan', icon: '💼', color: '#FF9800' },
  { id: 'personal', name: 'Personal', icon: '🌟', color: '#9C27B0' },
  { id: 'social', name: 'Sosial', icon: '👥', color: '#3F51B5' },
  { id: 'finance', name: 'Keuangan', icon: '💰', color: '#4CAF50' },
];

export const HABIT_FREQUENCY = [
  { id: 'daily', name: 'Setiap Hari', description: 'Dilakukan setiap hari' },
  { id: 'weekly', name: 'Mingguan', description: 'Dilakukan beberapa kali seminggu' },
  { id: 'monthly', name: 'Bulanan', description: 'Dilakukan beberapa kali sebulan' },
];

export const NOTIFICATION_TIMES = [
  '06:00', '07:00', '08:00', '09:00', '10:00',
  '12:00', '15:00', '18:00', '20:00', '21:00'
];

export const STORAGE_KEYS = {
  HABITS: '@habits',
  SETTINGS: '@settings',
  NOTIFICATIONS: '@notifications',
};

export const DEFAULT_SETTINGS = {
  isDarkMode: false,
  notificationsEnabled: true,
  weeklyGoal: 5,
  language: 'id',
  firstDayOfWeek: 1, // 0 = Sunday, 1 = Monday
  showStreak: true,
  showProgressChart: true,
  vibrationEnabled: true,
  soundEnabled: true,
};

export const WEEK_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const WEEK_DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const ACHIEVEMENTS = {
  WEEKLY_STREAK: {
    title: 'Konsisten Mingguan',
    description: 'Selesaikan semua habit selama 7 hari berturut-turut',
    icon: '🔥',
  },
  MONTHLY_MASTER: {
    title: 'Master Bulanan',
    description: 'Selesaikan ≥90% habit dalam sebulan',
    icon: '🏆',
  },
  HABIT_FORMER: {
    title: 'Pembentuk Kebiasaan',
    description: 'Buat 5 habit berbeda',
    icon: '⭐',
  },
  EARLY_BIRD: {
    title: 'Early Bird',
    description: 'Selesaikan habit sebelum jam 7 pagi selama 5 hari',
    icon: '🐦',
  },
};