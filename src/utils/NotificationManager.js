import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

// Konfigurasi notifikasi
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

class NotificationManager {
  // ========== PERMISSIONS ==========
  async registerForPushNotificationsAsync() {
    let token;
    
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        alert('Failed to get push token for push notification!');
        return null;
      }
      
      // Dapatkan token (hanya untuk push notifications)
      // Untuk local notifications, kita tidak butuh token
      token = (await Notifications.getExpoPushTokenAsync()).data;
    } else {
      alert('Must use physical device for Push Notifications');
    }

    return token;
  }

  // ========== SCHEDULE DAILY REMINDER ==========
  async scheduleDailyReminder(habit) {
    try {
      // Cancel existing notifications for this habit
      await this.cancelHabitReminder(habit.id);
      
      if (!habit.reminder || !habit.reminder.trim()) {
        console.log('No reminder time set for habit:', habit.name);
        return false;
      }

      // Parse waktu (format: "08:30")
      const [hour, minute] = habit.reminder.split(':').map(Number);
      
      if (isNaN(hour) || isNaN(minute)) {
        console.error('Invalid time format:', habit.reminder);
        return false;
      }

      // Schedule notification
      const identifier = await Notifications.scheduleNotificationAsync({
        content: {
          title: '⏰ Habit Reminder',
          body: `Time for: ${habit.name}`,
          sound: true,
          data: {
            habitId: habit.id,
            habitName: habit.name,
            type: 'daily_reminder'
          },
        },
        trigger: {
          hour,
          minute,
          repeats: true,
        },
      });

      console.log(`✅ Reminder scheduled for ${habit.name} at ${habit.reminder} (ID: ${identifier})`);
      return identifier;
    } catch (error) {
      console.error('Error scheduling notification:', error);
      return false;
    }
  }

  // ========== SCHEDULE WEEKLY REPORT ==========
  async scheduleWeeklyReport() {
    try {
      // Setiap Minggu pukul 20:00
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '📊 Weekly Habit Report',
          body: 'Check your progress for this week!',
          sound: true,
          data: { type: 'weekly_report' },
        },
        trigger: {
          hour: 20,
          minute: 0,
          weekday: 7, // Minggu
          repeats: true,
        },
      });
      
      console.log('✅ Weekly report notification scheduled');
      return true;
    } catch (error) {
      console.error('Error scheduling weekly report:', error);
      return false;
    }
  }

  // ========== CANCEL NOTIFICATIONS ==========
  async cancelHabitReminder(habitId) {
    try {
      const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
      
      for (const notification of scheduledNotifications) {
        if (notification.content.data?.habitId === habitId) {
          await Notifications.cancelScheduledNotificationAsync(notification.identifier);
          console.log(`Cancelled reminder for habit: ${habitId}`);
        }
      }
      
      return true;
    } catch (error) {
      console.error('Error cancelling notification:', error);
      return false;
    }
  }

  async cancelAllNotifications() {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      console.log('All notifications cancelled');
      return true;
    } catch (error) {
      console.error('Error cancelling all notifications:', error);
      return false;
    }
  }

  // ========== TEST NOTIFICATION ==========
  async sendTestNotification() {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🔔 Test Notification',
          body: 'Habit Tracker notifications are working!',
          sound: true,
        },
        trigger: {
          seconds: 2,
        },
      });
      
      console.log('Test notification sent');
      return true;
    } catch (error) {
      console.error('Error sending test notification:', error);
      return false;
    }
  }

  // ========== GET SCHEDULED NOTIFICATIONS ==========
  async getScheduledNotifications() {
    try {
      return await Notifications.getAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('Error getting scheduled notifications:', error);
      return [];
    }
  }

  // ========== RESCHEDULE ALL REMINDERS ==========
  async rescheduleAllReminders(habits) {
    try {
      await this.cancelAllNotifications();
      
      const results = [];
      for (const habit of habits) {
        if (habit.reminder) {
          const result = await this.scheduleDailyReminder(habit);
          results.push({
            habit: habit.name,
            success: !!result,
            time: habit.reminder
          });
        }
      }
      
      // Schedule weekly report
      await this.scheduleWeeklyReport();
      
      console.log('Rescheduled all reminders:', results);
      return results;
    } catch (error) {
      console.error('Error rescheduling reminders:', error);
      return [];
    }
  }
}

export default new NotificationManager();