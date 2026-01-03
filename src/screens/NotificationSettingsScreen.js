import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Switch,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useNotifications } from '../hooks/useNotifications';
import { useHabits } from '../contexts/HabitContext';

const NotificationSettingsScreen = ({ navigation, isDarkMode }) => {
  const {
    notificationsAvailable,
    expoGoAndroid,
    scheduledNotifications,
    notificationStatus,
    requestPermissions,
    testNotification,
    cancelAllReminders,
    rescheduleAllReminders,
    loadNotificationStatus,
  } = useNotifications();

  const { habits } = useHabits();
  const [isLoading, setIsLoading] = useState(false);
  const [notificationEnabled, setNotificationEnabled] = useState(true);

  useEffect(() => {
    loadNotificationStatus();
  }, []);

  const handleEnableNotifications = async () => {
    setIsLoading(true);
    const granted = await requestPermissions();
    
    if (granted) {
      Alert.alert('Success', 'Notifications enabled successfully!');
      
      // Reschedule semua reminders setelah permission diberikan
      if (habits.length > 0) {
        await rescheduleAllReminders(habits.filter(h => h.reminder));
      }
    }
    
    setIsLoading(false);
  };

  const handleTestNotification = async () => {
    const success = await testNotification();
    
    if (success) {
      Alert.alert('Success', 'Test notification sent! It will appear in 2 seconds.');
    }
  };

  const handleCancelAllReminders = async () => {
    Alert.alert(
      'Cancel All Reminders',
      'Are you sure you want to cancel all scheduled reminders?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: async () => {
            await cancelAllReminders();
            Alert.alert('Success', 'All reminders cancelled');
            loadNotificationStatus();
          },
        },
      ]
    );
  };

  const handleRescheduleAll = async () => {
    setIsLoading(true);
    const habitsWithReminders = habits.filter(h => h.reminder);
    
    if (habitsWithReminders.length === 0) {
      Alert.alert('Info', 'No habits have reminders configured');
      setIsLoading(false);
      return;
    }

    const results = await rescheduleAllReminders(habitsWithReminders);
    
    Alert.alert(
      'Rescheduled',
      `Successfully rescheduled ${results.length} reminders`
    );
    
    setIsLoading(false);
    loadNotificationStatus();
  };

  if (expoGoAndroid) {
    return (
      <View style={[styles.container, { backgroundColor: isDarkMode ? '#1a1a1a' : '#f5f5f5' }]}>
        <View style={[styles.warningCard, { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }]}>
          <Text style={[styles.warningTitle, { color: isDarkMode ? '#fff' : '#333' }]}>
            ⚠️ Notifications Not Available
          </Text>
          <Text style={[styles.warningText, { color: isDarkMode ? '#aaa' : '#666' }]}>
            Notifications are not available in Expo Go for Android.
          </Text>
          <Text style={[styles.warningText, { color: isDarkMode ? '#aaa' : '#666' }]}>
            To use notifications:
          </Text>
          <View style={styles.steps}>
            <Text style={[styles.step, { color: isDarkMode ? '#aaa' : '#666' }]}>
              1. Create a development build using: {'\n'}
              <Text style={styles.code}>eas build --platform android</Text>
            </Text>
            <Text style={[styles.step, { color: isDarkMode ? '#aaa' : '#666' }]}>
              2. Install the APK on your device
            </Text>
            <Text style={[styles.step, { color: isDarkMode ? '#aaa' : '#666' }]}>
              3. Enable notifications in the app
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: isDarkMode ? '#1a1a1a' : '#f5f5f5' }]}>
      {/* Status Card */}
      <View style={[styles.card, { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }]}>
        <Text style={[styles.sectionTitle, { color: isDarkMode ? '#fff' : '#333' }]}>
          Notification Status
        </Text>
        
        <View style={styles.statusRow}>
          <Text style={[styles.statusLabel, { color: isDarkMode ? '#aaa' : '#666' }]}>
            Permission:
          </Text>
          <View style={[
            styles.statusBadge,
            { backgroundColor: notificationsAvailable ? '#4CAF50' : '#f44336' }
          ]}>
            <Text style={styles.statusBadgeText}>
              {notificationsAvailable ? 'GRANTED' : 'DENIED'}
            </Text>
          </View>
        </View>
        
        <View style={styles.statusRow}>
          <Text style={[styles.statusLabel, { color: isDarkMode ? '#aaa' : '#666' }]}>
            Scheduled Reminders:
          </Text>
          <Text style={[styles.statusValue, { color: isDarkMode ? '#fff' : '#333' }]}>
            {scheduledNotifications.length}
          </Text>
        </View>
        
        <View style={styles.statusRow}>
          <Text style={[styles.statusLabel, { color: isDarkMode ? '#aaa' : '#666' }]}>
            Platform:
          </Text>
          <Text style={[styles.statusValue, { color: isDarkMode ? '#fff' : '#333' }]}>
            {Platform.OS.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Actions Card */}
      <View style={[styles.card, { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }]}>
        <Text style={[styles.sectionTitle, { color: isDarkMode ? '#fff' : '#333' }]}>
          Actions
        </Text>
        
        {!notificationsAvailable ? (
          <TouchableOpacity
            style={[styles.button, styles.enableButton]}
            onPress={handleEnableNotifications}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Enable Notifications</Text>
            )}
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity
              style={[styles.button, styles.testButton]}
              onPress={handleTestNotification}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>Send Test Notification</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.button, styles.rescheduleButton]}
              onPress={handleRescheduleAll}
              disabled={isLoading || habits.filter(h => h.reminder).length === 0}
            >
              <Text style={styles.buttonText}>
                Reschedule All Reminders ({habits.filter(h => h.reminder).length})
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={handleCancelAllReminders}
              disabled={isLoading || scheduledNotifications.length === 0}
            >
              <Text style={styles.buttonText}>Cancel All Reminders</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Scheduled Reminders Card */}
      {scheduledNotifications.length > 0 && (
        <View style={[styles.card, { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }]}>
          <Text style={[styles.sectionTitle, { color: isDarkMode ? '#fff' : '#333' }]}>
            Scheduled Reminders
          </Text>
          
          {scheduledNotifications.map((notification, index) => {
            const habitName = notification.content.data?.habitName || 'Unknown Habit';
            const trigger = notification.trigger;
            const time = `${trigger.hour?.toString().padStart(2, '0') || '00'}:${trigger.minute?.toString().padStart(2, '0') || '00'}`;
            
            return (
              <View key={notification.identifier} style={styles.reminderItem}>
                <View style={styles.reminderInfo}>
                  <Text style={[styles.reminderName, { color: isDarkMode ? '#fff' : '#333' }]}>
                    {habitName}
                  </Text>
                  <Text style={[styles.reminderTime, { color: isDarkMode ? '#aaa' : '#666' }]}>
                    Daily at {time}
                  </Text>
                </View>
                <Text style={[styles.reminderId, { color: isDarkMode ? '#777' : '#999' }]}>
                  #{index + 1}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {/* Info Card */}
      <View style={[styles.card, { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }]}>
        <Text style={[styles.sectionTitle, { color: isDarkMode ? '#fff' : '#333' }]}>
          How Notifications Work
        </Text>
        
        <Text style={[styles.infoText, { color: isDarkMode ? '#aaa' : '#666' }]}>
          • Daily reminders are scheduled for each habit with a reminder time{'\n'}
          • Notifications will appear at the specified time every day{'\n'}
          • Weekly progress reports are sent every Sunday at 8 PM{'\n'}
          • Notifications work even when the app is closed{'\n'}
          • Android requires a development build (not Expo Go)
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  warningCard: {
    margin: 20,
    padding: 20,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  warningTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  warningText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  steps: {
    marginTop: 16,
    paddingLeft: 12,
  },
  step: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 8,
  },
  code: {
    fontFamily: 'monospace',
    backgroundColor: '#f0f0f0',
    padding: 4,
    borderRadius: 4,
  },
  card: {
    borderRadius: 12,
    padding: 20,
    margin: 16,
    marginBottom: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  statusLabel: {
    fontSize: 16,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  statusValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  button: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  enableButton: {
    backgroundColor: '#4CAF50',
  },
  testButton: {
    backgroundColor: '#2196F3',
  },
  rescheduleButton: {
    backgroundColor: '#FF9800',
  },
  cancelButton: {
    backgroundColor: '#f44336',
  },
  reminderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  reminderInfo: {
    flex: 1,
  },
  reminderName: {
    fontSize: 16,
    fontWeight: '500',
  },
  reminderTime: {
    fontSize: 14,
    marginTop: 2,
  },
  reminderId: {
    fontSize: 12,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
});

export default NotificationSettingsScreen;