// screens/NotificationPermissionScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Button, Alert } from 'react-native';
import { useHabits } from '../contexts/HabitContext';

export default function NotificationPermissionScreen({ navigation }) {
  const { checkNotificationPermission, notificationPermission } = useHabits();
  const [isChecking, setIsChecking] = useState(false);

  const handleRequestPermission = async () => {
    setIsChecking(true);
    const result = await checkNotificationPermission();
    setIsChecking(false);
    
    if (result.granted) {
      Alert.alert(
        'Berhasil!',
        'Notifikasi telah diaktifkan. Anda akan menerima pengingat untuk habit Anda.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } else {
      Alert.alert(
        'Izin Ditolak',
        'Anda perlu mengaktifkan notifikasi di pengaturan perangkat untuk menerima pengingat.',
        [
          { text: 'Nanti', style: 'cancel' },
          { text: 'Buka Pengaturan', onPress: () => {
            // Bisa navigasi ke settings screen
            // Atau minta izin lagi
            handleRequestPermission();
          }}
        ]
      );
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔔 Aktifkan Notifikasi</Text>
      <Text style={styles.description}>
        Untuk mengirimkan pengingat habit Anda, aplikasi memerlukan izin notifikasi.
      </Text>
      
      <View style={styles.permissionStatus}>
        <Text style={styles.statusText}>
          Status: {notificationPermission?.granted ? '✅ Diberikan' : '❌ Belum'}
        </Text>
      </View>
      
      <Button
        title={isChecking ? 'Memproses...' : 'Aktifkan Notifikasi'}
        onPress={handleRequestPermission}
        disabled={isChecking}
        color="#4CAF50"
      />
      
      <Text style={styles.note}>
        Anda dapat mengubah izin ini nanti di Pengaturan perangkat.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    color: '#666',
    lineHeight: 22,
  },
  permissionStatus: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 30,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '500',
  },
  note: {
    marginTop: 20,
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});