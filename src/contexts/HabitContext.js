// contexts/HabitContext.js - REAL NOTIFICATIONS (FIXED VERSION)
import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import { Alert, Platform, Vibration, AppState, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

const STORAGE_KEY = '@habit_tracker_data';
const REMINDERS_KEY = '@habit_reminders_real';
const NOTIFICATION_PERMISSION_KEY = '@notification_permission';
const HabitContext = createContext();

const defaultSettings = {
  isDarkMode: false,
  notificationsEnabled: false, // DEFAULT FALSE - User harus aktifkan manual
  useRealNotifications: true,
  checkIntervalSeconds: 60,
  hasAskedPermission: false, // Track jika sudah minta izin
  permissionDeniedPermanently: false, // Track jika izin ditolak permanen
};

// ========== REAL NOTIFICATION SYSTEM ==========
class RealNotificationSystem {
  static isInitialized = false;
  
  // Initialize notification system
  static async initialize() {
    if (this.isInitialized) return;
    
    try {
      // Setup notification handler
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        }),
      });
      
      // Configure for Android - IMPORTANT FOR TIMELY NOTIFICATIONS
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('habit-reminders', {
          name: 'Habit Reminders',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#4CAF50',
          sound: 'default',
          lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
          bypassDnd: true, // Bypass Do Not Disturb
          showBadge: true,
        });
      }
      
      // Configure for iOS
      if (Platform.OS === 'ios') {
        await Notifications.setNotificationCategoryAsync('habit-reminders', [
          {
            identifier: 'complete',
            buttonTitle: '✅ Selesai',
            options: {
              opensAppToForeground: true,
            },
          },
        ]);
      }
      
      this.isInitialized = true;
      console.log('✅ Notification system initialized');
    } catch (error) {
      console.error('Error initializing notification system:', error);
    }
  }
  
  // ========== FIXED: CHECK PERMISSION STATUS ==========
  static async checkPermissionStatus() {
    try {
      const { status, canAskAgain } = await Notifications.getPermissionsAsync();
      console.log('📊 Current notification permission status:', status, 'canAskAgain:', canAskAgain);
      
      return {
        granted: status === 'granted',
        status,
        canAskAgain: canAskAgain !== false,
        needsPermissionRequest: status === 'undetermined',
        isDenied: status === 'denied',
        isDeniedPermanently: status === 'denied' && canAskAgain === false,
      };
    } catch (error) {
      console.error('Error checking permission:', error);
      return { 
        granted: false, 
        status: 'error',
        canAskAgain: true,
        isDenied: false,
        isDeniedPermanently: false
      };
    }
  }
  
  // ========== FIXED: REQUEST PERMISSIONS ==========
  static async requestPermissions() {
    try {
      console.log('🔔 Requesting notification permissions...');
      
      // Initialize first
      await this.initialize();
      
      // Check current status
      const currentStatus = await Notifications.getPermissionsAsync();
      console.log('Current permission status:', currentStatus.status, 'canAskAgain:', currentStatus.canAskAgain);
      
      // If already granted, return success
      if (currentStatus.status === 'granted') {
        console.log('✅ Permission already granted');
        return {
          granted: true,
          status: 'granted',
          canAskAgain: currentStatus.canAskAgain,
          isDenied: false,
          isDeniedPermanently: false,
        };
      }
      
      // If denied permanently, don't ask again
      if (currentStatus.status === 'denied' && currentStatus.canAskAgain === false) {
        console.log('❌ Permission permanently denied');
        return {
          granted: false,
          status: 'denied',
          canAskAgain: false,
          isDenied: true,
          isDeniedPermanently: true,
          message: 'Izin ditolak secara permanen. Silakan aktifkan manual di pengaturan.'
        };
      }
      
      let finalStatus = currentStatus.status;
      
      // Only ask if never asked before or can ask again
      if (currentStatus.status === 'undetermined' || currentStatus.canAskAgain) {
        console.log('Asking for notification permission...');
        const { status, canAskAgain } = await Notifications.requestPermissionsAsync({
          ios: {
            allowAlert: true,
            allowBadge: true,
            allowSound: true,
            allowDisplayInCarPlay: false,
            allowCriticalAlerts: true,
            provideAppNotificationSettings: true,
            allowProvisional: true,
          },
        });
        finalStatus = status;
        console.log('Final permission status:', finalStatus, 'canAskAgain:', canAskAgain);
      }
      
      // Save permission status
      await AsyncStorage.setItem(NOTIFICATION_PERMISSION_KEY, finalStatus);
      
      return {
        granted: finalStatus === 'granted',
        status: finalStatus,
        canAskAgain: finalStatus === 'denied' && Device.platformApiLevel >= 33,
        isDenied: finalStatus === 'denied',
        isDeniedPermanently: finalStatus === 'denied' && currentStatus.canAskAgain === false,
      };
    } catch (error) {
      console.error('Error requesting notification permissions:', error);
      return { 
        granted: false, 
        error: error.message,
        canAskAgain: true,
        isDenied: false,
        isDeniedPermanently: false
      };
    }
  }
  
  // Schedule daily reminder - OPTIMIZED FOR TIMELY DELIVERY
  static async scheduleReminder(habit) {
    try {
      if (!habit.reminder) {
        console.log('⚠️ No reminder time specified');
        return { success: false, message: 'No reminder time' };
      }
      
      // Parse time
      const [hours, minutes] = habit.reminder.split(':').map(Number);
      
      // Cancel existing notification for this habit
      await this.cancelReminder(habit.id);
      
      console.log(`📅 Scheduling notification for ${habit.name} at ${hours}:${minutes}`);
      
      // Calculate next trigger date
      const now = new Date();
      const triggerDate = new Date();
      triggerDate.setHours(hours, minutes, 0, 0);
      
      // If time has already passed today, schedule for tomorrow
      if (triggerDate <= now) {
        triggerDate.setDate(triggerDate.getDate() + 1);
      }
      
      // Create trigger - Using exact date for more precision
      const trigger = Platform.OS === 'ios' 
        ? {
            type: 'daily',
            hour: hours,
            minute: minutes,
            repeats: true,
            channelId: Platform.OS === 'android' ? 'habit-reminders' : undefined,
          }
        : {
            type: 'date',
            date: triggerDate,
            repeats: true, // This works on Android with exact dates
          };
      
      console.log('Trigger object:', JSON.stringify(trigger));
      console.log('Scheduled for:', triggerDate.toString());
      
      // Schedule notification with higher priority
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '⏰ Waktunya Habit!',
          body: habit.name,
          data: { 
            habitId: habit.id,
            habitName: habit.name,
            type: 'habit-reminder'
          },
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
          ...(Platform.OS === 'android' && { 
            channelId: 'habit-reminders',
            autoCancel: true,
            vibrate: [0, 250, 250, 250],
          }),
        },
        trigger: trigger,
      });
      
      console.log(`✅ Notification scheduled with ID: ${notificationId}`);
      
      // Save to AsyncStorage for persistence
      await this.saveScheduledNotification(habit.id, habit.name, habit.reminder, notificationId);
      
      return {
        success: true,
        notificationId,
        scheduledTime: triggerDate,
        message: `Pengingat untuk "${habit.name}" pukul ${habit.reminder}`
      };
    } catch (error) {
      console.error('Error scheduling real notification:', error);
      return { 
        success: false, 
        error: error.message,
        code: 'SCHEDULE_ERROR'
      };
    }
  }
  
  // Schedule notification with exact time - For immediate testing
  static async scheduleExactNotification(hours, minutes, habitName, habitId) {
    try {
      const triggerDate = new Date();
      triggerDate.setHours(hours, minutes, 0, 0);
      
      // If time has passed, add 1 minute for testing
      if (triggerDate <= new Date()) {
        triggerDate.setMinutes(triggerDate.getMinutes() + 1);
      }
      
      console.log(`🔔 Scheduling exact notification for ${triggerDate.toString()}`);
      
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '⏰ Test Exact Time',
          body: habitName || 'Test Notification',
          data: { 
            habitId: habitId || 'test',
            type: 'test-exact'
          },
          sound: true,
          priority: Notifications.AndroidNotificationPriority.MAX,
        },
        trigger: {
          type: 'date',
          date: triggerDate,
        },
      });
      
      console.log(`✅ Exact notification scheduled: ${notificationId} at ${triggerDate.toLocaleTimeString()}`);
      return { success: true, notificationId, scheduledTime: triggerDate };
    } catch (error) {
      console.error('Error scheduling exact notification:', error);
      return { success: false, error: error.message };
    }
  }
  
  // Save notification info to AsyncStorage
  static async saveScheduledNotification(habitId, habitName, time, notificationId) {
    try {
      const scheduled = await this.getScheduledNotifications();
      const existingIndex = scheduled.findIndex(n => n.habitId === habitId);
      
      const notificationInfo = {
        habitId,
        habitName,
        time,
        notificationId,
        scheduledAt: new Date().toISOString(),
        platform: Platform.OS,
      };
      
      if (existingIndex >= 0) {
        scheduled[existingIndex] = notificationInfo;
      } else {
        scheduled.push(notificationInfo);
      }
      
      await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(scheduled));
      return true;
    } catch (error) {
      console.error('Error saving notification info:', error);
      return false;
    }
  }
  
  // Get scheduled notifications
  static async getScheduledNotifications() {
    try {
      const data = await AsyncStorage.getItem(REMINDERS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting scheduled notifications:', error);
      return [];
    }
  }
  
  // Cancel reminder
  static async cancelReminder(habitId) {
    try {
      const scheduled = await this.getScheduledNotifications();
      const notification = scheduled.find(n => n.habitId === habitId);
      
      if (notification?.notificationId) {
        try {
          await Notifications.cancelScheduledNotificationAsync(notification.notificationId);
          console.log(`🗑️ Cancelled notification for habit: ${habitId}`);
        } catch (error) {
          console.log('Notification might have already been cancelled');
        }
      }
      
      // Remove from storage
      const filtered = scheduled.filter(n => n.habitId !== habitId);
      await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(filtered));
      
      return true;
    } catch (error) {
      console.error('Error cancelling reminder:', error);
      return false;
    }
  }
  
  // Cancel all reminders
  static async cancelAllReminders() {
    try {
      const scheduled = await this.getScheduledNotifications();
      
      // Cancel all notifications
      for (const notification of scheduled) {
        if (notification.notificationId) {
          try {
            await Notifications.cancelScheduledNotificationAsync(notification.notificationId);
          } catch (error) {
            console.log('Error cancelling notification, continuing...');
          }
        }
      }
      
      // Clear storage
      await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify([]));
      
      console.log('🗑️ All notifications cancelled');
      return true;
    } catch (error) {
      console.error('Error cancelling all reminders:', error);
      return false;
    }
  }
  
  // Test notification - IMMEDIATE
  static async testNotification() {
    try {
      await this.initialize();
      
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '🔔 Test Notification',
          body: 'Notifikasi nyata bekerja dengan baik!',
          data: { type: 'test' },
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null, // Show immediately
      });
      
      console.log('✅ Test notification sent:', notificationId);
      return { success: true, notificationId };
    } catch (error) {
      console.error('Error sending test notification:', error);
      return { success: false, error: error.message };
    }
  }
  
  // Test notification with exact time (1 minute from now)
  static async testExactTimeNotification() {
    try {
      await this.initialize();
      
      const triggerDate = new Date();
      triggerDate.setMinutes(triggerDate.getMinutes() + 1);
      
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '⏰ Test Exact Time',
          body: `Notifikasi dijadwalkan untuk ${triggerDate.toLocaleTimeString()}`,
          data: { type: 'test-exact' },
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: {
          type: 'date',
          date: triggerDate,
        },
      });
      
      console.log(`✅ Test exact time scheduled: ${notificationId} at ${triggerDate.toLocaleTimeString()}`);
      return { 
        success: true, 
        notificationId,
        scheduledTime: triggerDate.toLocaleTimeString()
      };
    } catch (error) {
      console.error('Error sending test exact notification:', error);
      return { success: false, error: error.message };
    }
  }
  
  // Get all scheduled notifications from system
  static async getAllScheduledNotificationsFromSystem() {
    try {
      const notifications = await Notifications.getAllScheduledNotificationsAsync();
      console.log(`📋 System has ${notifications.length} scheduled notifications:`);
      
      notifications.forEach((notif, index) => {
        console.log(`${index + 1}. ID: ${notif.identifier}, Title: ${notif.content.title}, Trigger:`, notif.trigger);
      });
      
      return notifications;
    } catch (error) {
      console.error('Error getting system notifications:', error);
      return [];
    }
  }
  
  // Reschedule all notifications (on app start) - OPTIMIZED
  static async rescheduleAllNotifications(habits) {
    try {
      await this.initialize();
      
      const permission = await this.checkPermissionStatus();
      if (!permission.granted) {
        console.log('❌ Cannot reschedule: No permission');
        return 0;
      }
      
      let scheduledCount = 0;
      
      for (const habit of habits) {
        if (habit.reminder) {
          try {
            // Parse time
            const [hours, minutes] = habit.reminder.split(':').map(Number);
            const now = new Date();
            const scheduledTime = new Date();
            scheduledTime.setHours(hours, minutes, 0, 0);
            
            console.log(`Rescheduling ${habit.name} for ${scheduledTime.toLocaleTimeString()}`);
            
            const result = await this.scheduleReminder(habit);
            if (result.success) {
              scheduledCount++;
            }
          } catch (error) {
            console.error(`Error rescheduling habit ${habit.name}:`, error);
          }
        }
      }
      
      console.log(`✅ Rescheduled ${scheduledCount} notifications`);
      return scheduledCount;
    } catch (error) {
      console.error('Error rescheduling notifications:', error);
      return 0;
    }
  }
  
  // Validate and fix notification times
  static async validateNotificationTimes() {
    try {
      const scheduled = await this.getScheduledNotifications();
      const systemNotifications = await this.getAllScheduledNotificationsFromSystem();
      
      console.log(`Validating ${scheduled.length} stored notifications against ${systemNotifications.length} system notifications`);
      
      // Check for discrepancies
      for (const storedNotif of scheduled) {
        const systemNotif = systemNotifications.find(
          n => n.identifier === storedNotif.notificationId
        );
        
        if (!systemNotif) {
          console.log(`⚠️ Notification ${storedNotif.notificationId} for ${storedNotif.habitName} not found in system - may need rescheduling`);
        }
      }
      
      return { storedCount: scheduled.length, systemCount: systemNotifications.length };
    } catch (error) {
      console.error('Error validating notifications:', error);
      return { error: error.message };
    }
  }
}

// ========== SIMULATED NOTIFICATION SYSTEM (Fallback) ==========
class SimulatedNotificationSystem {
  static async showNotification(title, body, habitId = null) {
    console.log(`🔔 [SIM] ${title}: ${body}`);
    
    return new Promise((resolve) => {
      Alert.alert(
        title,
        body,
        [
          {
            text: '✅ Selesai',
            onPress: () => resolve({ action: 'completed', habitId })
          },
          {
            text: 'Tutup',
            style: 'cancel',
            onPress: () => resolve({ action: 'dismissed' })
          }
        ]
      );
    });
  }
  
  static async testNotification() {
    return await this.showNotification(
      '🔔 Test Notification (Simulasi)',
      'Notifikasi simulasi - izin notifikasi belum diberikan',
      null
    );
  }
}

// ========== CONTEXT PROVIDER ==========
export const HabitProvider = ({ children }) => {
  const [habits, setHabits] = useState([]);
  const [settings, setSettingsState] = useState(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(Date.now());
  const [notificationPermission, setNotificationPermission] = useState({
    granted: false,
    status: 'undetermined',
    canAskAgain: true,
    isDenied: false,
    isDeniedPermanently: false,
  });
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);

  // Initialize on mount
  useEffect(() => {
    initializeApp();
  }, []);

  // Initialize app
  const initializeApp = async () => {
    await initializeNotifications();
    await loadData();
  };

  // Initialize notification system with background listener
  const initializeNotifications = async () => {
    try {
      await RealNotificationSystem.initialize();
      
      // Check current permission status
      const status = await RealNotificationSystem.checkPermissionStatus();
      setNotificationPermission(status);
      
      console.log('📊 Initial permission status:', status);
      
      // Listen for notification responses
      const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
        const { habitId, type } = response.notification.request.content.data;
        
        if (type === 'habit-reminder' && habitId) {
          console.log(`📱 User tapped notification for habit: ${habitId}`);
          // You could trigger habit completion here
        }
      });
      
      // Listen for incoming notifications while app is foreground
      const receivedListener = Notifications.addNotificationReceivedListener(notification => {
        console.log('📱 Notification received in foreground:', notification.request.content.title);
      });
      
      // Validate notification times on startup
      setTimeout(() => {
        RealNotificationSystem.validateNotificationTimes();
      }, 3000);
      
      return () => {
        Notifications.removeNotificationSubscription(responseListener);
        Notifications.removeNotificationSubscription(receivedListener);
      };
    } catch (error) {
      console.error('Error initializing notifications:', error);
    }
  };

  // ========== FIXED: NOTIFICATION PERMISSION MANAGEMENT ==========
  const requestNotificationPermission = async () => {
    setIsRequestingPermission(true);
    
    try {
      console.log('🔔 User requested notification permission');
      
      const result = await RealNotificationSystem.requestPermissions();
      console.log('Permission request result:', result);
      
      setNotificationPermission(result);
      
      // Update settings if permission granted
      if (result.granted) {
        // Enable notifications in settings
        const updatedSettings = { 
          ...settings, 
          notificationsEnabled: true, 
          hasAskedPermission: true,
          permissionDeniedPermanently: false,
        };
        setSettingsState(updatedSettings);
        
        // Reschedule all reminders with optimized timing
        setTimeout(async () => {
          const scheduled = await RealNotificationSystem.rescheduleAllNotifications(habits);
          console.log(`Scheduled ${scheduled} notifications after permission grant`);
        }, 500);
        
        // Save settings
        await saveData({ habits, settings: updatedSettings });
        
        return { 
          success: true, 
          granted: true,
          message: 'Notifikasi diaktifkan!'
        };
      } else {
        // Permission denied
        const updatedSettings = { 
          ...settings, 
          hasAskedPermission: true,
          permissionDeniedPermanently: result.isDeniedPermanently || false,
        };
        setSettingsState(updatedSettings);
        
        await saveData({ habits, settings: updatedSettings });
        
        return { 
          success: false, 
          granted: false,
          message: 'Izin notifikasi ditolak',
          isDeniedPermanently: result.isDeniedPermanently,
          canAskAgain: result.canAskAgain,
        };
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return { 
        success: false, 
        granted: false,
        error: error.message 
      };
    } finally {
      setIsRequestingPermission(false);
    }
  };

  // Open app settings
  const openAppSettings = () => {
    Linking.openSettings();
  };

  // ========== FIXED: TOGGLE NOTIFICATIONS (Bell Button) ==========
  const toggleNotifications = async () => {
    console.log('🔔 Toggle bell. Current state:', settings.notificationsEnabled);
    
    if (settings.notificationsEnabled) {
      // Turning OFF
      await RealNotificationSystem.cancelAllReminders();
      
      const updatedSettings = { 
        ...settings, 
        notificationsEnabled: false,
        permissionDeniedPermanently: false,
      };
      setSettingsState(updatedSettings);
      await saveData({ habits, settings: updatedSettings });
      
      console.log('🔕 Bell turned OFF');
      return { 
        success: true, 
        granted: false, 
        message: 'Notifikasi dinonaktifkan' 
      };
    } else {
      // Check current permission first
      const currentStatus = await RealNotificationSystem.checkPermissionStatus();
      console.log('Current permission status before toggle:', currentStatus);
      
      // If already granted, just enable notifications
      if (currentStatus.granted) {
        const updatedSettings = { 
          ...settings, 
          notificationsEnabled: true,
          hasAskedPermission: true,
          permissionDeniedPermanently: false,
        };
        setSettingsState(updatedSettings);
        
        // Schedule all reminders
        let scheduledCount = 0;
        for (const habit of habits) {
          if (habit.reminder) {
            try {
              const result = await RealNotificationSystem.scheduleReminder(habit);
              if (result.success) {
                scheduledCount++;
              }
            } catch (error) {
              console.error(`Error scheduling ${habit.name}:`, error);
            }
          }
        }
        
        await saveData({ habits, settings: updatedSettings });
        
        console.log(`🔔 Bell turned ON with existing permission. Scheduled ${scheduledCount} notifications`);
        return { 
          success: true, 
          granted: true,
          scheduledCount,
          message: `Notifikasi diaktifkan! ${scheduledCount} pengingat dijadwalkan.` 
        };
      }
      
      // If denied permanently, don't ask again
      if (currentStatus.isDeniedPermanently) {
        const updatedSettings = { 
          ...settings, 
          notificationsEnabled: false,
          hasAskedPermission: true,
          permissionDeniedPermanently: true,
        };
        setSettingsState(updatedSettings);
        await saveData({ habits, settings: updatedSettings });
        
        console.log('❌ Permission permanently denied');
        return { 
          success: false, 
          granted: false, 
          message: 'Izin ditolak secara permanen',
          needsSettings: true,
          isDeniedPermanently: true,
        };
      }
      
      // Need to request permission
      return await requestNotificationPermission();
    }
  };

  // ========== DATA MANAGEMENT - FIXED ==========
  const loadData = async () => {
    try {
      setIsLoading(true);
      const json = await AsyncStorage.getItem(STORAGE_KEY);
      
      if (json) {
        const data = JSON.parse(json);
        console.log('📂 Loaded data:', {
          habits: data.habits?.length || 0,
          hasSettings: !!data.settings,
          notificationsEnabled: data.settings?.notificationsEnabled || false,
          isDarkMode: data.settings?.isDarkMode || false
        });
        
        const validatedHabits = (data.habits || []).map(habit => ({
          id: habit.id || `habit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          name: habit.name || 'Unnamed Habit',
          description: habit.description || '',
          goalPerWeek: Number(habit.goalPerWeek) || 1,
          category: habit.category || 'general',
          reminder: habit.reminder || null,
          history: Array.isArray(habit.history) 
            ? habit.history.map(h => ({
                date: h.date || getToday(),
                completed: Boolean(h.completed)
              }))
            : [],
          streak: Number(habit.streak) || 0,
          createdAt: habit.createdAt || new Date().toISOString(),
          color: habit.color || '#4CAF50',
        }));
        
        setHabits(validatedHabits);
        
        // Load settings from storage, preserving dark mode preference
        const loadedSettings = {
          ...defaultSettings,
          ...data.settings,
          // Force notifications to be OFF on app start
          notificationsEnabled: false,
          // But preserve dark mode setting
          isDarkMode: data.settings?.isDarkMode || defaultSettings.isDarkMode,
        };
        
        setSettingsState(loadedSettings);
        console.log('📱 Loaded settings:', {
          isDarkMode: loadedSettings.isDarkMode,
          notificationsEnabled: loadedSettings.notificationsEnabled
        });
        
        // Check permission status when loading data
        const status = await RealNotificationSystem.checkPermissionStatus();
        setNotificationPermission(status);
        
        if (data.settings?.notificationsEnabled && status.granted) {
          console.log('ℹ️ User had notifications enabled before app restart. Bell is now OFF.');
          console.log('ℹ️ User must press bell button to re-enable notifications.');
        }
      } else {
        // No saved data, use default settings
        setSettingsState(defaultSettings);
        console.log('📱 No saved data - Using default settings');
      }
    } catch (error) {
      console.error('❌ Load error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveData = useCallback(async (dataToSave = null) => {
    try {
      const data = dataToSave || { habits, settings };
      const json = JSON.stringify(data);
      await AsyncStorage.setItem(STORAGE_KEY, json);
      console.log('💾 Saved successfully. Settings:', {
        isDarkMode: data.settings.isDarkMode,
        notificationsEnabled: data.settings.notificationsEnabled,
        permissionDeniedPermanently: data.settings.permissionDeniedPermanently
      });
      return true;
    } catch (error) {
      console.error('❌ Save error:', error);
      return false;
    }
  }, [habits, settings]);

  // ========== CRUD OPERATIONS dengan NOTIFIKASI ==========
  const addHabit = useCallback(async (habitData) => {
    const newHabit = {
      id: `habit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      ...habitData,
      history: [],
      streak: 0,
      createdAt: new Date().toISOString(),
      color: habitData.color || '#4CAF50',
    };
    
    const updatedHabits = [...habits, newHabit];
    setHabits(updatedHabits);
    setLastUpdate(Date.now());
    
    // Schedule notification if reminder exists and notifications enabled
    if (habitData.reminder && settings.notificationsEnabled) {
      console.log(`🔔 Attempting to schedule notification for ${newHabit.name}`);
      
      if (notificationPermission.granted) {
        const result = await RealNotificationSystem.scheduleReminder(newHabit);
        
        if (result.success) {
          console.log('✅ Real notification scheduled successfully');
          // Show success message with time
          Alert.alert(
            'Pengingat Dijadwalkan',
            `Pengingat untuk "${newHabit.name}" akan muncul setiap hari pukul ${habitData.reminder}`,
            [{ text: 'OK' }]
          );
        } else {
          console.warn('⚠️ Failed to schedule real notification:', result.error);
          
          // Fallback to simulated if no permission
          if (result.error === 'NO_PERMISSION') {
            Alert.alert(
              'Izin Notifikasi',
              'Aktifkan notifikasi di pengaturan untuk menerima pengingat.',
              [
                { text: 'Nanti', style: 'cancel' },
                { text: 'Aktifkan', onPress: toggleNotifications }
              ]
            );
          }
        }
      } else {
        console.log('ℹ️ Not scheduling notification - no permission');
      }
    }
    
    await saveData({ habits: updatedHabits, settings });
    return newHabit;
  }, [habits, settings, saveData, notificationPermission.granted, toggleNotifications]);

  const updateHabit = useCallback(async (habitId, updatedData) => {
    const updatedHabits = habits.map(habit => 
      habit.id === habitId ? { ...habit, ...updatedData } : { ...habit }
    );
    
    setHabits(updatedHabits);
    setLastUpdate(Date.now());
    
    // Handle reminder changes
    if (updatedData.reminder !== undefined) {
      const habit = updatedHabits.find(h => h.id === habitId);
      
      // Cancel existing notification
      await RealNotificationSystem.cancelReminder(habitId);
      
      // Schedule new notification if time provided and notifications enabled
      if (updatedData.reminder && settings.notificationsEnabled && notificationPermission.granted) {
        console.log(`🔔 Updating notification for ${habit.name}`);
        const result = await RealNotificationSystem.scheduleReminder(habit);
        
        if (result.success) {
          Alert.alert(
            'Pengingat Diperbarui',
            `Pengingat untuk "${habit.name}" sekarang pukul ${updatedData.reminder}`,
            [{ text: 'OK' }]
          );
        }
      }
    }
    
    await saveData({ habits: updatedHabits, settings });
  }, [habits, settings, saveData, notificationPermission.granted]);

  const deleteHabit = useCallback(async (habitId) => {
    const habitToDelete = habits.find(h => h.id === habitId);
    const updatedHabits = habits.filter(habit => habit.id !== habitId);
    
    setHabits(updatedHabits);
    setLastUpdate(Date.now());
    
    // Cancel notification if exists
    if (habitToDelete?.reminder) {
      await RealNotificationSystem.cancelReminder(habitId);
    }
    
    await saveData({ habits: updatedHabits, settings });
  }, [habits, settings, saveData]);

  // ========== SETTINGS MANAGEMENT - FIXED ==========
  const setSettings = useCallback(async (newSettings) => {
    console.log('🔄 Updating settings:', newSettings);
    
    const updatedSettings = { ...settings, ...newSettings };
    setSettingsState(updatedSettings);
    
    // If notifications disabled, cancel all
    if (newSettings.notificationsEnabled === false && settings.notificationsEnabled) {
      await RealNotificationSystem.cancelAllReminders();
      console.log('🔕 Notifications disabled - all notifications cancelled');
    }
    
    // If notifications enabled, check permission first
    if (newSettings.notificationsEnabled === true && !settings.notificationsEnabled) {
      // Permission check will be handled by toggleNotifications function
      console.log('🔔 Notifications enabled requested - will check permission');
    }
    
    // Save to AsyncStorage
    const success = await saveData({ habits, settings: updatedSettings });
    console.log('💾 Settings saved to storage:', success);
    
    return success;
  }, [habits, settings, saveData]);

  // ========== TOGGLE DARK MODE - FIXED ==========
  const toggleDarkMode = useCallback(async () => {
    console.log('🌓 Toggling dark mode. Current:', settings.isDarkMode);
    
    const newSettings = {
      ...settings,
      isDarkMode: !settings.isDarkMode
    };
    
    setSettingsState(newSettings);
    
    // Save to AsyncStorage
    const success = await saveData({ habits, settings: newSettings });
    console.log(`🌓 Dark mode ${newSettings.isDarkMode ? 'enabled' : 'disabled'}. Saved:`, success);
    
    return success;
  }, [habits, settings, saveData]);

  // ========== NOTIFICATION FUNCTIONS - ENHANCED ==========
  const testNotification = async () => {
    if (notificationPermission.granted && settings.notificationsEnabled) {
      return await RealNotificationSystem.testNotification();
    } else {
      return await SimulatedNotificationSystem.testNotification();
    }
  };

  const testExactTimeNotification = async () => {
    if (!notificationPermission.granted) {
      Alert.alert('Izin Dibutuhkan', 'Anda perlu mengizinkan notifikasi terlebih dahulu.');
      return { success: false };
    }
    
    return await RealNotificationSystem.testExactTimeNotification();
  };

  const scheduleExactNotification = async (hours, minutes, habitName = 'Test Habit') => {
    if (!notificationPermission.granted) {
      return { 
        success: false, 
        message: 'Izin notifikasi diperlukan' 
      };
    }
    
    return await RealNotificationSystem.scheduleExactNotification(
      hours, 
      minutes, 
      habitName,
      'test-exact-id'
    );
  };

  const scheduleDailyReminder = async (habitId, habitName, reminderTime) => {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return { success: false, message: 'Habit not found' };
    
    if (!notificationPermission.granted || !settings.notificationsEnabled) {
      return { 
        success: false, 
        error: 'NOTIFICATIONS_DISABLED',
        message: 'Notifications are not enabled' 
      };
    }
    
    const updatedHabit = { ...habit, reminder: reminderTime };
    return await RealNotificationSystem.scheduleReminder(updatedHabit);
  };

  const cancelReminder = async (habitId) => {
    return await RealNotificationSystem.cancelReminder(habitId);
  };

  const cancelAllReminders = async () => {
    return await RealNotificationSystem.cancelAllReminders();
  };

  const getReminderStatus = async (habitId) => {
    const scheduled = await RealNotificationSystem.getScheduledNotifications();
    const reminder = scheduled.find(r => r.habitId === habitId);
    
    if (reminder) {
      return {
        scheduled: true,
        time: reminder.time,
        notificationId: reminder.notificationId,
        scheduledAt: reminder.scheduledAt,
        isRealNotification: true
      };
    }
    
    return { scheduled: false, time: null };
  };

  const getAllScheduledNotifications = async () => {
    return await RealNotificationSystem.getAllScheduledNotificationsFromSystem();
  };

  const checkCurrentPermission = async () => {
    const status = await RealNotificationSystem.checkPermissionStatus();
    setNotificationPermission(status);
    return status;
  };

  // ========== EXPORT FUNCTIONS ==========
  return (
    <HabitContext.Provider
      value={{
        // Data
        habits,
        settings,
        isLoading,
        lastUpdate,
        notificationPermission,
        isRequestingPermission,
        notificationsAvailable: true,
        
        // Habit Functions
        toggleHabitCompletion: useCallback(async (habitId) => {
          const today = getToday();
          const updatedHabits = habits.map(habit => {
            if (habit.id === habitId) {
              const currentHistory = [...(habit.history || [])];
              const todayIndex = currentHistory.findIndex(h => h.date === today);
              
              let newHistory;
              if (todayIndex >= 0) {
                newHistory = currentHistory.filter((_, index) => index !== todayIndex);
              } else {
                newHistory = [...currentHistory, { date: today, completed: true }];
              }
              
              const newStreak = calculateCurrentStreak(newHistory);
              
              return {
                ...habit,
                history: newHistory,
                streak: newStreak,
                lastUpdated: new Date().toISOString()
              };
            }
            return habit;
          });
          
          setHabits(updatedHabits);
          setLastUpdate(Date.now());
          await saveData({ habits: updatedHabits, settings });
          
          return updatedHabits.find(h => h.id === habitId);
        }, [habits, settings, saveData]),
        
        addHabit,
        updateHabit,
        deleteHabit,
        getHabitStats: useCallback((habitId) => {
          const habit = habits.find(h => h.id === habitId);
          if (!habit) return null;
          
          const today = getToday();
          const startOfWeek = getStartOfWeek();
          const history = habit.history || [];
          
          const isCompletedToday = history.some(h => h.date === today);
          const weeklyCompleted = history.filter(h => 
            h.date >= startOfWeek && h.date <= today
          ).length;
          
          const goalPerWeek = habit.goalPerWeek || 1;
          const completionRate = Math.round((weeklyCompleted / goalPerWeek) * 100);
          
          return {
            isCompletedToday,
            weeklyCompleted,
            completionRate,
            streak: habit.streak || 0,
            goalPerWeek,
            totalCompleted: history.length,
            lastUpdated: habit.lastUpdated
          };
        }, [habits]),
        
        getOverallProgress: useCallback(() => {
          const today = getToday();
          const startOfWeek = getStartOfWeek();
          
          let totalWeekly = 0;
          let totalGoal = 0;
          let bestStreak = 0;
          
          habits.forEach(habit => {
            const history = habit.history || [];
            const weeklyCompleted = history.filter(h => 
              h.date >= startOfWeek && h.date <= today
            ).length;
            
            totalWeekly += weeklyCompleted;
            totalGoal += (habit.goalPerWeek || 1);
            
            if (habit.streak > bestStreak) {
              bestStreak = habit.streak;
            }
          });
          
          const averageWeekly = totalGoal > 0 
            ? Math.round((totalWeekly / totalGoal) * 100) 
            : 0;
          
          return {
            totalWeekly,
            averageWeekly,
            bestStreak,
            totalHabits: habits.length,
            habitsWithReminders: habits.filter(h => h.reminder).length,
            notificationsEnabled: settings.notificationsEnabled,
            notificationPermission: notificationPermission.granted,
            permissionDeniedPermanently: settings.permissionDeniedPermanently,
            lastUpdate,
            isDarkMode: settings.isDarkMode
          };
        }, [habits, settings, notificationPermission, lastUpdate]),
        
        // Notification Functions - ENHANCED
        toggleNotifications,
        testNotification,
        testExactTimeNotification,
        scheduleExactNotification,
        scheduleDailyReminder,
        cancelReminder,
        cancelAllReminders,
        getReminderStatus,
        getAllScheduledNotifications,
        checkCurrentPermission,
        openAppSettings,
        requestNotificationPermission,
        
        // Settings Functions - ADDED toggleDarkMode
        setSettings,
        toggleDarkMode,
        
        // Utility Functions
        refreshData: loadData,
        forceUpdate: () => setLastUpdate(Date.now()),
        resetData: async () => {
          try {
            await RealNotificationSystem.cancelAllReminders();
            await AsyncStorage.removeItem(STORAGE_KEY);
            await AsyncStorage.removeItem(REMINDERS_KEY);
            await AsyncStorage.removeItem(NOTIFICATION_PERMISSION_KEY);
            setHabits([]);
            setSettingsState(defaultSettings);
            setNotificationPermission({
              granted: false,
              status: 'undetermined',
              canAskAgain: true,
              isDenied: false,
              isDeniedPermanently: false,
            });
            setLastUpdate(Date.now());
            Alert.alert('Success', 'All data has been reset');
            return true;
          } catch (error) {
            console.error('Error resetting data:', error);
            Alert.alert('Error', 'Failed to reset data');
            return false;
          }
        },
      }}
    >
      {children}
    </HabitContext.Provider>
  );
};

// Helper functions
const getToday = () => new Date().toISOString().split('T')[0];

const getStartOfWeek = () => {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 0 ? 6 : day - 1;
  
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - diff);
  startOfWeek.setHours(0, 0, 0, 0);
  
  return startOfWeek.toISOString().split('T')[0];
};

const calculateCurrentStreak = (history) => {
  if (!history || history.length === 0) return 0;
  
  const sortedDates = [...history]
    .map(h => h.date)
    .sort((a, b) => b.localeCompare(a));
  
  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  for (let i = 0; i < 365; i++) {
    const checkDate = new Date(today);
    checkDate.setDate(today.getDate() - i);
    checkDate.setHours(0, 0, 0, 0);
    const dateStr = checkDate.toISOString().split('T')[0];
    
    if (sortedDates.includes(dateStr)) {
      streak++;
    } else {
      break;
    }
  }
  
  return streak;
};

export const useHabits = () => {
  const context = useContext(HabitContext);
  
  if (!context) {
    throw new Error('useHabits must be used within HabitProvider');
  }
  
  return context;
};