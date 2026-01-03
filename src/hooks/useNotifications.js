// hooks/useNotifications.js - VERSI DIPERBAIKI
import { useState, useEffect, useCallback } from 'react';
import { Platform, Alert } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

// Konfigurasi notifikasi
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const useNotifications = () => {
  const [notificationsAvailable, setNotificationsAvailable] = useState(false);
  const [expoGoAndroid, setExpoGoAndroid] = useState(false);
  const [scheduledNotifications, setScheduledNotifications] = useState([]);
  const [permissionStatus, setPermissionStatus] = useState(null);

  // Setup notifikasi saat pertama kali
  useEffect(() => {
    setupNotifications();
    loadScheduledNotifications();
  }, []);

  const setupNotifications = async () => {
    // Cek jika di Expo Go Android (notifikasi tidak tersedia)
    if (Platform.OS === 'android' && !Constants.isDevice) {
      console.log('🔕 Notifikasi tidak tersedia di Expo Go untuk Android');
      setExpoGoAndroid(true);
      setNotificationsAvailable(false);
      setPermissionStatus('expo_go_android');
      return;
    }

    try {
      const { status } = await Notifications.requestPermissionsAsync();
      const granted = status === 'granted';
      setNotificationsAvailable(granted);
      setPermissionStatus(status);
      
      if (!granted) {
        console.log('Permission not granted for notifications');
      } else {
        console.log('✅ Notifikasi diaktifkan');
        
        // Setup Android channel
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('habit_reminders', {
            name: 'Habit Reminders',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
            sound: 'default',
          });
        }
      }
    } catch (error) {
      console.error('Error setting up notifications:', error);
      setNotificationsAvailable(false);
      setPermissionStatus('error');
    }
  };

  const loadScheduledNotifications = async () => {
    try {
      const notifications = await Notifications.getAllScheduledNotificationsAsync();
      setScheduledNotifications(notifications);
      console.log(`📋 Loaded ${notifications.length} scheduled notifications`);
    } catch (error) {
      console.error('Error loading scheduled notifications:', error);
    }
  };

  const requestPermissions = async () => {
    if (expoGoAndroid) {
      Alert.alert(
        'Info',
        'Notifikasi hanya tersedia di development build untuk Android.\n\nGunakan "eas build" untuk membuat development build.',
        [{ text: 'OK' }]
      );
      return false;
    }

    try {
      const { status } = await Notifications.requestPermissionsAsync();
      const granted = status === 'granted';
      setNotificationsAvailable(granted);
      setPermissionStatus(status);
      
      if (granted) {
        Alert.alert('Sukses', 'Izin notifikasi telah diberikan');
        
        // Setup Android channel jika berhasil
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('habit_reminders', {
            name: 'Habit Reminders',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
            sound: 'default',
          });
        }
      }
      
      return granted;
    } catch (error) {
      console.error('Error requesting permissions:', error);
      setPermissionStatus('error');
      return false;
    }
  };

  // Schedule daily reminder untuk habit
  const scheduleDailyReminder = useCallback(async (habitId, habitName, reminderTime) => {
    if (!notificationsAvailable) {
      console.log('Notifikasi tidak diaktifkan');
      return { success: false, message: 'Notifikasi tidak diaktifkan' };
    }

    try {
      // Parse time (format: "08:30")
      const [hour, minute] = reminderTime.split(':').map(Number);
      
      if (isNaN(hour) || isNaN(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
        throw new Error('Format waktu tidak valid. Gunakan HH:MM (contoh: 08:30)');
      }
      
      // Cancel existing notification for this habit
      await cancelReminder(habitId);
      
      // Schedule new notification
      const identifier = await Notifications.scheduleNotificationAsync({
        content: {
          title: '⏰ Habit Reminder',
          body: `Time for: ${habitName}`,
          sound: true,
          data: { 
            habitId, 
            habitName,
            type: 'daily_reminder' 
          },
        },
        trigger: {
          hour,
          minute,
          repeats: true,
        },
      });
      
      console.log(`✅ Reminder scheduled: ${habitName} at ${reminderTime} (ID: ${identifier})`);
      
      // Update local state
      await loadScheduledNotifications();
      
      return { 
        success: true, 
        identifier,
        message: `Pengingat dijadwalkan pukul ${reminderTime}` 
      };
    } catch (error) {
      console.error('Error scheduling notification:', error);
      return { 
        success: false, 
        message: `Gagal menjadwalkan: ${error.message}` 
      };
    }
  }, [notificationsAvailable]);

  // Cancel reminder untuk habit tertentu
  const cancelReminder = useCallback(async (habitId) => {
    try {
      const notifications = await Notifications.getAllScheduledNotificationsAsync();
      let cancelledCount = 0;
      
      for (const notification of notifications) {
        if (notification.content.data?.habitId === habitId) {
          await Notifications.cancelScheduledNotificationAsync(notification.identifier);
          cancelledCount++;
          console.log(`Cancelled reminder for habit: ${habitId}`);
        }
      }
      
      if (cancelledCount > 0) {
        await loadScheduledNotifications();
      }
      
      return cancelledCount;
    } catch (error) {
      console.error('Error cancelling notification:', error);
      return 0;
    }
  }, []);

  // Cancel semua reminder
  const cancelAllReminders = async () => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      setScheduledNotifications([]);
      console.log('All reminders cancelled');
      return true;
    } catch (error) {
      console.error('Error cancelling all notifications:', error);
      return false;
    }
  };

  // Test notification (untuk debugging)
  const testNotification = async () => {
    if (!notificationsAvailable) {
      Alert.alert('Info', 'Aktifkan notifikasi terlebih dahulu');
      return false;
    }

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
      
      Alert.alert('Success', 'Test notification will appear in 2 seconds');
      return true;
    } catch (error) {
      console.error('Test notification failed:', error);
      Alert.alert('Error', `Failed to send test: ${error.message}`);
      return false;
    }
  };

  // Get reminder status untuk habit
  const getReminderStatus = useCallback(async (habitId) => {
    try {
      const notifications = await Notifications.getAllScheduledNotificationsAsync();
      const notification = notifications.find(n => n.content.data?.habitId === habitId);
      
      if (notification) {
        const trigger = notification.trigger;
        const hour = trigger.hour?.toString().padStart(2, '0') || '08';
        const minute = trigger.minute?.toString().padStart(2, '0') || '00';
        return {
          scheduled: true,
          time: `${hour}:${minute}`,
          identifier: notification.identifier
        };
      }
      
      return { scheduled: false, time: null };
    } catch (error) {
      console.error('Error getting reminder status:', error);
      return { scheduled: false, time: null, error: error.message };
    }
  }, []);

  // Get all scheduled notifications info
  const getScheduledNotificationsInfo = () => {
    return scheduledNotifications.map(notification => ({
      id: notification.identifier,
      habitId: notification.content.data?.habitId,
      habitName: notification.content.data?.habitName,
      title: notification.content.title,
      body: notification.content.body,
      trigger: notification.trigger,
    }));
  };

  // Check if habit has scheduled notification
  const hasScheduledReminder = useCallback((habitId) => {
    return scheduledNotifications.some(n => n.content.data?.habitId === habitId);
  }, [scheduledNotifications]);

  // Reschedule all notifications (gunakan dari context untuk consistency)
  const rescheduleAllReminders = async (habits) => {
    if (!notificationsAvailable) {
      Alert.alert('Info', 'Notifications are not enabled');
      return false;
    }

    try {
      await cancelAllReminders();
      
      let scheduledCount = 0;
      const results = [];
      
      for (const habit of habits) {
        if (habit.reminder) {
          const result = await scheduleDailyReminder(habit.id, habit.name, habit.reminder);
          results.push({
            habit: habit.name,
            success: result.success,
            time: habit.reminder
          });
          if (result.success) scheduledCount++;
        }
      }
      
      console.log(`Rescheduled ${scheduledCount} reminders`, results);
      return {
        success: true,
        scheduledCount,
        results
      };
    } catch (error) {
      console.error('Error rescheduling reminders:', error);
      return {
        success: false,
        error: error.message
      };
    }
  };

  // Check notification permissions status
  const checkPermissionStatus = async () => {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      setPermissionStatus(status);
      return status;
    } catch (error) {
      console.error('Error checking permission status:', error);
      return null;
    }
  };

  return {
    // State
    notificationsAvailable,
    expoGoAndroid,
    scheduledNotifications,
    permissionStatus,
    
    // Functions
    requestPermissions,
    scheduleDailyReminder,
    cancelReminder,
    cancelAllReminders,
    testNotification,
    getReminderStatus,
    loadScheduledNotifications,
    setupNotifications,
    getScheduledNotificationsInfo,
    hasScheduledReminder,
    rescheduleAllReminders,
    checkPermissionStatus,
  };
};