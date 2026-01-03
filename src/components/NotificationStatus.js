import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useHabits } from '../contexts/HabitContext';

const NotificationStatus = () => {
  const { isBackgroundCheckerRunning, settings } = useHabits();
  
  return (
    <View style={styles.container}>
      <Text style={styles.statusText}>
        🔔 Notifikasi: {settings.notificationsEnabled ? 'AKTIF' : 'NONAKTIF'}
      </Text>
      <Text style={styles.statusText}>
        🏃 Background Checker: {isBackgroundCheckerRunning ? 'BERJALAN' : 'BERHENTI'}
      </Text>
      <Text style={styles.helpText}>
        Notifikasi akan muncul otomatis pada jam yang ditentukan
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f0f0f0',
    padding: 10,
    borderRadius: 8,
    margin: 10,
  },
  statusText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  helpText: {
    fontSize: 10,
    color: '#888',
    fontStyle: 'italic',
    marginTop: 4,
  },
});

export default NotificationStatus;