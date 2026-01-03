import { Alert, Vibration, Platform, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// KEY untuk menyimpan reminders
const REMINDERS_KEY = '@habits_reminders_v2';
const NOTIFICATION_LOG_KEY = '@notification_logs';

class NotificationSimulator {
  constructor() {
    this.reminders = [];
    this.checkInterval = null;
    this.isChecking = false;
    this.loadReminders();
    this.startChecker();
  }

  // ==================== CORE FUNCTIONS ====================

  // Simulasi notifikasi dengan Alert + Vibration
  static showNotification(title, message, habitId = null, options = {}) {
    console.log(`🔔 [SIM] ${title}: ${message}`);
    
    // 1. VIBRASI (bekerja di semua device)
    Vibration.vibrate([0, 300, 200, 300]);
    
    // 2. ALERT dengan action buttons
    const buttons = [
      {
        text: '✅ Selesai',
        onPress: () => {
          console.log(`✅ Habit ${habitId} marked complete from notification`);
          if (options.onComplete) options.onComplete(habitId);
        }
      },
      {
        text: '⏰ Tunda 5 menit',
        onPress: () => {
          console.log(`⏰ Habit ${habitId} snoozed 5 minutes`);
          if (options.onSnooze) options.onSnooze(habitId, 5);
        }
      },
      {
        text: 'Tutup',
        style: 'cancel',
        onPress: () => {
          console.log(`📌 Notification dismissed`);
        }
      }
    ];

    Alert.alert(title, message, buttons);
    
    // 3. Log ke AsyncStorage
    this.logNotification({
      title,
      message,
      habitId,
      timestamp: new Date().toISOString(),
      type: 'simulated'
    });

    return true;
  }

  // ==================== REMINDER SCHEDULING ====================

  // Jadwal reminder baru
  async scheduleReminder(habit) {
    try {
      const reminder = {
        id: `rem_${Date.now()}_${Math.random()}`,
        habitId: habit.id,
        habitName: habit.name,
        time: habit.reminder, // Format: "08:30"
        days: [0, 1, 2, 3, 4, 5, 6], // Setiap hari
        enabled: true,
        createdAt: new Date().toISOString(),
        lastTriggered: null
      };

      this.reminders.push(reminder);
      await this.saveReminders();

      console.log(`📅 Reminder scheduled: ${habit.name} at ${habit.reminder}`);
      
      return {
        success: true,
        reminder: reminder,
        message: `Pengingat untuk "${habit.name}" pukul ${habit.reminder}`
      };
    } catch (error) {
      console.error('Error scheduling reminder:', error);
      return { success: false, error: error.message };
    }
  }

  // ==================== BACKGROUND CHECKER ====================

  // Mulai pengecekan otomatis
  startChecker() {
    // Hentikan interval sebelumnya jika ada
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }

    // Cek setiap 30 detik
    this.checkInterval = setInterval(() => {
      this.checkDueReminders();
    }, 30000); // 30 detik

    // Cek juga saat app aktif
    AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        this.checkDueReminders();
      }
    });

    console.log('🔄 Notification checker started (30s interval)');
  }

  // Cek reminder yang sudah waktunya
  async checkDueReminders() {
    if (this.isChecking) return;
    
    this.isChecking = true;
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    console.log(`⏰ Checking reminders at ${currentTime}`);
    
    for (const reminder of this.reminders) {
      if (reminder.enabled && reminder.time === currentTime) {
        // Cek apakah sudah ditampilkan hari ini
        const today = new Date().toDateString();
        const lastTriggeredDate = reminder.lastTriggered ? new Date(reminder.lastTriggered).toDateString() : null;
        
        if (lastTriggeredDate !== today) {
          // TAMPILKAN NOTIFIKASI
          NotificationSimulator.showNotification(
            '⏰ Waktunya Habit!',
            `${reminder.habitName}`,
            reminder.habitId,
            {
              onComplete: (habitId) => this.handleComplete(habitId),
              onSnooze: (habitId, minutes) => this.handleSnooze(habitId, minutes)
            }
          );

          // Update last triggered
          reminder.lastTriggered = new Date().toISOString();
          await this.saveReminders();
        }
      }
    }
    
    this.isChecking = false;
  }

  // ==================== HANDLERS ====================

  // Handle ketika habit diselesaikan dari notifikasi
  async handleComplete(habitId) {
    console.log(`🎯 Habit ${habitId} completed via notification`);
    
    // Simpan ke log
    await this.logCompletion(habitId);
    
    // Di sini Anda bisa tambahkan logic untuk update habit di context
    return true;
  }

  // Handle snooze
  async handleSnooze(habitId, minutes) {
    console.log(`⏰ Habit ${habitId} snoozed for ${minutes} minutes`);
    
    // Tunda notifikasi (simulasi dengan setTimeout)
    setTimeout(() => {
      const reminder = this.reminders.find(r => r.habitId === habitId);
      if (reminder) {
        NotificationSimulator.showNotification(
          '⏰ Habit Reminder (Tertunda)',
          `${reminder.habitName}`,
          habitId,
          {
            onComplete: (id) => this.handleComplete(id),
            onSnooze: (id, mins) => this.handleSnooze(id, mins)
          }
        );
      }
    }, minutes * 60 * 1000);
  }

  // ==================== STORAGE FUNCTIONS ====================

  async loadReminders() {
    try {
      const data = await AsyncStorage.getItem(REMINDERS_KEY);
      this.reminders = data ? JSON.parse(data) : [];
      console.log(`📂 Loaded ${this.reminders.length} reminders`);
    } catch (error) {
      console.error('Error loading reminders:', error);
      this.reminders = [];
    }
  }

  async saveReminders() {
    try {
      await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(this.reminders));
    } catch (error) {
      console.error('Error saving reminders:', error);
    }
  }

  async logNotification(data) {
    try {
      const logs = JSON.parse(await AsyncStorage.getItem(NOTIFICATION_LOG_KEY) || '[]');
      logs.push(data);
      await AsyncStorage.setItem(NOTIFICATION_LOG_KEY, JSON.stringify(logs.slice(-50))); // Simpan 50 terakhir
    } catch (error) {
      console.error('Error logging notification:', error);
    }
  }

  async logCompletion(habitId) {
    const completionKey = `@habit_completion_${habitId}`;
    try {
      const completions = JSON.parse(await AsyncStorage.getItem(completionKey) || '[]');
      completions.push({
        date: new Date().toISOString(),
        source: 'notification'
      });
      await AsyncStorage.setItem(completionKey, JSON.stringify(completions));
    } catch (error) {
      console.error('Error logging completion:', error);
    }
  }

  // ==================== PUBLIC API ====================

  // Test notification
  static test() {
    return this.showNotification(
      '🔔 Test Notification',
      'Notifikasi bekerja dengan baik di Expo Go!',
      null
    );
  }

  // Cancel semua reminders
  async cancelAll() {
    this.reminders = [];
    await this.saveReminders();
    console.log('🗑️ All reminders cancelled');
    return true;
  }

  // Cancel reminder untuk habit tertentu
  async cancelForHabit(habitId) {
    const initialCount = this.reminders.length;
    this.reminders = this.reminders.filter(r => r.habitId !== habitId);
    
    if (this.reminders.length < initialCount) {
      await this.saveReminders();
      console.log(`🗑️ Reminder cancelled for habit ${habitId}`);
      return true;
    }
    
    return false;
  }

  // Get all reminders
  getAllReminders() {
    return [...this.reminders];
  }

  // Manual trigger check
  manualCheck() {
    return this.checkDueReminders();
  }

  // Cleanup
  stop() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
    console.log('🛑 Notification checker stopped');
  }
}

// Export singleton instance
const notificationSimulator = new NotificationSimulator();
export default notificationSimulator;