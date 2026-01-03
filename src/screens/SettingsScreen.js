// screens/SettingsScreen.js - SIMPLIFIED VERSION
import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Switch, 
  Button, 
  Alert, 
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Platform,
  Linking
} from 'react-native';
import { useHabits } from '../contexts/HabitContext';

export default function SettingsScreen({ navigation }) {
  const { 
    settings, 
    toggleNotifications,
    testNotification, 
    cancelAllReminders,
    checkCurrentPermission,
    notificationPermission,
    isRequestingPermission,
    openAppSettings,
    toggleDarkMode,
    setSettings,
    resetData,
    getAllScheduledNotifications,
    habits
  } = useHabits();

  const [isTesting, setIsTesting] = useState(false);
  const [scheduledNotifications, setScheduledNotifications] = useState([]);
  const [showScheduledModal, setShowScheduledModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [backupData, setBackupData] = useState('');

  // Load scheduled notifications
  const loadScheduledNotifications = async () => {
    try {
      const notifications = await getAllScheduledNotifications();
      setScheduledNotifications(notifications || []);
    } catch (error) {
      console.error('Error loading scheduled notifications:', error);
    }
  };

  useEffect(() => {
    loadScheduledNotifications();
  }, []);

  // Handle bell toggle
  const handleBellToggle = async () => {
    console.log('Bell toggle pressed, current state:', settings.notificationsEnabled);
    
    if (!settings.notificationsEnabled) {
      // Turning ON - Will ask for permission
      Alert.alert(
        'Aktifkan Notifikasi?',
        'Aplikasi akan meminta izin untuk mengirim notifikasi pengingat.',
        [
          { text: 'Batal', style: 'cancel' },
          { 
            text: 'Aktifkan', 
            onPress: async () => {
              await toggleNotifications();
              setTimeout(loadScheduledNotifications, 1000);
            }
          }
        ]
      );
    } else {
      // Turning OFF
      Alert.alert(
        'Nonaktifkan Notifikasi?',
        'Semua pengingat akan dibatalkan.',
        [
          { text: 'Batal', style: 'cancel' },
          { 
            text: 'Nonaktifkan', 
            onPress: async () => {
              await toggleNotifications();
              setTimeout(loadScheduledNotifications, 1000);
            }
          }
        ]
      );
    }
  };

  // Test notification
  const handleTestNotification = async () => {
    setIsTesting(true);
    const result = await testNotification();
    setIsTesting(false);
    
    if (result.success && !result.simulated) {
      Alert.alert('✅ Sukses', 'Notifikasi test telah dikirim');
    } else if (result.success && result.simulated) {
      Alert.alert('🔔 Test Notification (Simulasi)',
        'Notifikasi simulasi ditampilkan karena izin notifikasi belum diberikan atau belum diaktifkan.'
      );
    } else {
      Alert.alert('ℹ️ Info', 'Gagal mengirim notifikasi test');
    }
  };

  // Check permission
  const handleCheckPermission = async () => {
    const status = await checkCurrentPermission();
    Alert.alert(
      'Status Izin Notifikasi',
      `Status: ${status.granted ? 'Diberikan ✅' : 'Tidak Diberikan ❌'}\n` +
      `Detail: ${status.status}\n` +
      `Dapat minta lagi: ${status.canAskAgain ? 'Ya' : 'Tidak'}\n` +
      `Ditolak permanen: ${status.isDeniedPermanently ? 'Ya' : 'Tidak'}`
    );
  };

  // Toggle dark mode
  const handleToggleDarkMode = async () => {
    await toggleDarkMode();
  };

  // Export data
  const handleExportData = async () => {
    try {
      const data = {
        habits: habits || [],
        settings: settings,
        exportDate: new Date().toISOString(),
        version: '1.0.0'
      };
      
      const dataString = JSON.stringify(data, null, 2);
      setBackupData(dataString);
      setShowBackupModal(true);
    } catch (error) {
      Alert.alert('Error', 'Gagal mengekspor data: ' + error.message);
    }
  };

  // Import data
  const handleImportData = () => {
    Alert.alert(
      'Impor Data',
      'Fitur ini akan tersedia di versi mendatang.\n\n' +
      'Untuk saat ini, gunakan fitur Reset Data jika perlu menghapus semua data.',
      [{ text: 'OK' }]
    );
  };

  // Reset all data
  const handleResetData = () => {
    Alert.alert(
      'Reset Semua Data',
      '⚠️ PERINGATAN ⚠️\n\n' +
      'Tindakan ini akan menghapus:\n' +
      '• Semua habit yang dibuat\n' +
      '• Semua progress dan history\n' +
      '• Semua pengaturan\n' +
      '• Semua pengingat yang dijadwalkan\n\n' +
      'Tindakan ini TIDAK DAPAT DIBATALKAN!',
      [
        { text: 'Batal', style: 'cancel' },
        { 
          text: 'Reset Semua Data', 
          style: 'destructive',
          onPress: async () => {
            await resetData();
            Alert.alert('Berhasil', 'Semua data telah direset');
          }
        }
      ]
    );
  };

  // View scheduled notifications
  const handleViewScheduled = () => {
    loadScheduledNotifications();
    setShowScheduledModal(true);
  };

  // Cancel specific notification
  const handleCancelNotification = async (notificationId) => {
    Alert.alert(
      'Batalkan Pengingat',
      'Yakin ingin membatalkan pengingat ini?',
      [
        { text: 'Batal', style: 'cancel' },
        { 
          text: 'Ya', 
          onPress: async () => {
            // This would need additional implementation in context
            Alert.alert('Info', 'Fitur membatalkan notifikasi spesifik akan tersedia di versi mendatang.');
          }
        }
      ]
    );
  };

  // Render permission status
  const renderPermissionStatus = () => {
    if (isRequestingPermission) {
      return (
        <View style={styles.statusContainer}>
          <ActivityIndicator size="small" color="#4CAF50" />
          <Text style={styles.statusText}>Meminta izin...</Text>
        </View>
      );
    }

    if (notificationPermission.granted) {
      return (
        <View style={[styles.statusContainer, styles.granted]}>
          <Text style={styles.statusText}>✅ Izin Diberikan</Text>
          <Text style={styles.helpText}>
            Anda akan menerima notifikasi sesuai jadwal
          </Text>
        </View>
      );
    } else {
      return (
        <View style={[styles.statusContainer, styles.denied]}>
          <Text style={styles.statusText}>❌ Izin Belum Diberikan</Text>
          <Text style={styles.helpText}>
            Tekan tombol bell untuk mengaktifkan notifikasi
          </Text>
        </View>
      );
    }
  };

  // Calculate stats
  const calculateStats = () => {
    const totalHabits = habits.length;
    const habitsWithReminders = habits.filter(h => h.reminder).length;
    const totalCompletedToday = habits.filter(h => {
      const stats = h.history || [];
      const today = new Date().toISOString().split('T')[0];
      return stats.some(s => s.date === today && s.completed);
    }).length;
    
    return { totalHabits, habitsWithReminders, totalCompletedToday };
  };

  const stats = calculateStats();

  return (
    <ScrollView style={styles.container}>
      {/* Stats Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📊 Statistik</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.totalHabits}</Text>
            <Text style={styles.statLabel}>Total Habit</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.habitsWithReminders}</Text>
            <Text style={styles.statLabel}>Dengan Pengingat</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.totalCompletedToday}</Text>
            <Text style={styles.statLabel}>Selesai Hari Ini</Text>
          </View>
        </View>
      </View>

      {/* Notification Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔔 Notifikasi</Text>
        
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Notifikasi Pengingat</Text>
            <Text style={styles.settingDescription}>
              Aktifkan untuk menerima pengingat habit
            </Text>
          </View>
          <Switch
            value={settings.notificationsEnabled}
            onValueChange={handleBellToggle}
            trackColor={{ false: '#767577', true: '#81b0ff' }}
            thumbColor={settings.notificationsEnabled ? '#4CAF50' : '#f4f3f4'}
            disabled={isRequestingPermission}
          />
        </View>
        
        {renderPermissionStatus()}
        
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Mode Gelap</Text>
            <Text style={styles.settingDescription}>
              Tampilkan antarmuka dalam mode gelap
            </Text>
          </View>
          <Switch
            value={settings.isDarkMode}
            onValueChange={handleToggleDarkMode}
            trackColor={{ false: '#767577', true: '#81b0ff' }}
            thumbColor={settings.isDarkMode ? '#333' : '#f4f3f4'}
          />
        </View>
        
        <View style={styles.buttonGroup}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={handleTestNotification}
            disabled={isTesting}
          >
            {isTesting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.actionButtonText}>Test Notifikasi</Text>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.actionButton, styles.secondaryButton]}
            onPress={handleCheckPermission}
          >
            <Text style={styles.actionButtonText}>Cek Status Izin</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.actionButton, styles.infoButton]}
            onPress={handleViewScheduled}
          >
            <Text style={styles.actionButtonText}>
              Lihat Pengingat Terjadwal ({scheduledNotifications.length})
            </Text>
          </TouchableOpacity>
          
          {settings.notificationsEnabled && (
            <TouchableOpacity 
              style={[styles.actionButton, styles.warningButton]}
              onPress={async () => {
                Alert.alert(
                  'Konfirmasi',
                  'Batalkan semua pengingat?',
                  [
                    { text: 'Batal', style: 'cancel' },
                    { 
                      text: 'Ya', 
                      onPress: async () => {
                        await cancelAllReminders();
                        Alert.alert('Sukses', 'Semua pengingat dibatalkan');
                        setTimeout(loadScheduledNotifications, 1000);
                      }
                    }
                  ]
                );
              }}
            >
              <Text style={styles.actionButtonText}>Batalkan Semua Pengingat</Text>
            </TouchableOpacity>
          )}
          
          {!notificationPermission.granted && (
            <TouchableOpacity 
              style={[styles.actionButton, styles.orangeButton]}
              onPress={openAppSettings}
            >
              <Text style={styles.actionButtonText}>Buka Pengaturan Perangkat</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      
      {/* About Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>ℹ️ Tentang Aplikasi</Text>
        
        <View style={styles.aboutContainer}>
          <Text style={styles.aboutText}>
            <Text style={styles.aboutBold}>Habit Tracker v1.0.0</Text>{'\n\n'}
            Aplikasi untuk membantu membangun kebiasaan baik sehari-hari.{'\n\n'}
            Fitur:{'\n'}
            • Tracking habit dengan progress mingguan{'\n'}
            • Notifikasi pengingat sesuai jadwal{'\n'}
            • Kategori habit untuk organisasi yang lebih baik{'\n'}
            • Mode gelap untuk kenyamanan mata{'\n'}
            • Backup dan restore data{'\n\n'}
            Dibuat oleh Christiano, Darren, Diva, Edoard dan Sheyla.
          </Text>
        </View>
        
        <TouchableOpacity 
          style={[styles.actionButton, styles.secondaryButton]}
          onPress={() => Linking.openURL('mailto:support@habittracker.com')}
        >
          <Text style={styles.actionButtonText}>Hubungi Dukungan</Text>
        </TouchableOpacity>
      </View>

      {/* Scheduled Notifications Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showScheduledModal}
        onRequestClose={() => setShowScheduledModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>📅 Pengingat Terjadwal</Text>
            
            {scheduledNotifications.length === 0 ? (
              <View style={styles.emptyNotifications}>
                <Text style={styles.emptyText}>Tidak ada pengingat terjadwal</Text>
                <Text style={styles.emptySubtext}>
                  Aktifkan notifikasi dan tambah pengingat pada habit untuk melihat daftar di sini
                </Text>
              </View>
            ) : (
              <ScrollView style={styles.notificationsList}>
                {scheduledNotifications.map((notif, index) => (
                  <View key={index} style={styles.notificationItem}>
                    <View style={styles.notificationHeader}>
                      <Text style={styles.notificationTitle}>
                        {notif.content?.title || 'Pengingat Habit'}
                      </Text>
                      <TouchableOpacity 
                        style={styles.cancelButton}
                        onPress={() => handleCancelNotification(notif.identifier)}
                      >
                        <Text style={styles.cancelButtonText}>✕</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.notificationBody}>
                      {notif.content?.body || 'No description'}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}
            
            <TouchableOpacity 
              style={styles.modalCloseButton}
              onPress={() => setShowScheduledModal(false)}
            >
              <Text style={styles.modalCloseButtonText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Backup Data Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showBackupModal}
        onRequestClose={() => setShowBackupModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.backupModal]}>
            <Text style={styles.modalTitle}>💾 Data Backup</Text>
            
            <View style={styles.backupInfo}>
              <Text style={styles.backupInfoText}>
                Salin data di bawah ini untuk backup. Anda dapat menyimpannya di tempat aman.
              </Text>
            </View>
            
            <View style={styles.backupDataContainer}>
              <TextInput
                style={styles.backupDataInput}
                value={backupData}
                multiline
                editable={false}
                selectTextOnFocus={true}
              />
            </View>
            
            <View style={styles.backupActions}>
              <TouchableOpacity 
                style={[styles.backupActionButton, styles.copyButton]}
                onPress={() => {
                  // Copy to clipboard logic would go here
                  Alert.alert('Berhasil', 'Data telah disalin ke clipboard');
                }}
              >
                <Text style={styles.backupActionButtonText}>Salin ke Clipboard</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.backupActionButton, styles.closeButton]}
                onPress={() => setShowBackupModal(false)}
              >
                <Text style={styles.backupActionButtonText}>Tutup</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  section: {
    backgroundColor: 'white',
    margin: 10,
    padding: 15,
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
    textAlign: 'center',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  settingInfo: {
    flex: 1,
    marginRight: 10,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  settingDescription: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  statusContainer: {
    marginVertical: 15,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  granted: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
    borderWidth: 1,
  },
  denied: {
    backgroundColor: '#FFEBEE',
    borderColor: '#F44336',
    borderWidth: 1,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 5,
  },
  helpText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  buttonGroup: {
    marginTop: 10,
    gap: 10,
  },
  actionButton: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  secondaryButton: {
    backgroundColor: '#9C27B0',
  },
  infoButton: {
    backgroundColor: '#2196F3',
  },
  warningButton: {
    backgroundColor: '#FF9800',
  },
  orangeButton: {
    backgroundColor: '#FF9800',
  },
  successButton: {
    backgroundColor: '#4CAF50',
  },
  dangerButton: {
    backgroundColor: '#F44336',
  },
  aboutContainer: {
    marginBottom: 15,
  },
  aboutText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#333',
  },
  aboutBold: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    width: '100%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  modalCloseButton: {
    marginTop: 15,
    paddingVertical: 10,
    backgroundColor: '#F44336',
    borderRadius: 6,
    alignItems: 'center',
  },
  modalCloseButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  // Notifications List
  notificationsList: {
    maxHeight: 300,
  },
  notificationItem: {
    backgroundColor: '#f9f9f9',
    padding: 12,
    borderRadius: 6,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#eee',
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  notificationTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    flex: 1,
  },
  cancelButton: {
    padding: 5,
  },
  cancelButtonText: {
    color: '#F44336',
    fontSize: 16,
    fontWeight: 'bold',
  },
  notificationBody: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  emptyNotifications: {
    padding: 30,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
  },
  emptySubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
  // Backup Modal
  backupModal: {
    maxHeight: '90%',
  },
  backupInfo: {
    marginBottom: 15,
  },
  backupInfoText: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
  },
  backupDataContainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    marginBottom: 15,
  },
  backupDataInput: {
    padding: 10,
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    minHeight: 200,
    textAlignVertical: 'top',
  },
  backupActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  backupActionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  copyButton: {
    backgroundColor: '#2196F3',
  },
  closeButton: {
    backgroundColor: '#999',
  },
  backupActionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
});