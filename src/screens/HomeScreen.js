// screens/HomeScreen.js - COMPLETE FIXED VERSION WITH WEEKLY PROGRESS SYSTEM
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
  Modal,
} from 'react-native';
import { useHabits } from '../contexts/HabitContext';

// Data kategori
const CATEGORIES = [
  { id: 'all', name: 'Semua Habit', icon: '📋', color: '#9E9E9E' },
  { id: 'health', name: 'Kesehatan', icon: '🏃‍♂️', color: '#4CAF50' },
  { id: 'study', name: 'Belajar', icon: '📚', color: '#2196F3' },
  { id: 'work', name: 'Pekerjaan', icon: '💼', color: '#FF9800' },
  { id: 'personal', name: 'Personal', icon: '🌟', color: '#9C27B0' },
  { id: 'social', name: 'Sosial', icon: '👥', color: '#3F51B5' },
  { id: 'finance', name: 'Keuangan', icon: '💰', color: '#FF5722' },
  { id: 'general', name: 'Umum', icon: '⭐', color: '#607D8B' },
];

// Import komponen dengan error handling
let ProgressSummary, EmptyState, LoadingState, HabitItem, HabitModal;

try {
  const mod = require('../components/ProgressSummary');
  ProgressSummary = mod.default || mod.ProgressSummary || mod;
} catch (e) {
  console.log('❌ ProgressSummary error:', e.message);
  ProgressSummary = ({ isDarkMode, weeklyProgress }) => (
    <View style={[styles.debugContainer, { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }]}>
      <Text style={{ color: isDarkMode ? '#fff' : '#333' }}>Progress Summary</Text>
      {weeklyProgress && (
        <Text style={{ color: isDarkMode ? '#fff' : '#333', fontSize: 12, marginTop: 5 }}>
          Progress Mingguan: {weeklyProgress.totalCompleted}/{weeklyProgress.totalGoal} ({weeklyProgress.percentage}%)
        </Text>
      )}
    </View>
  );
}

try {
  const mod = require('../components/EmptyState');
  EmptyState = mod.default || mod.EmptyState || mod;
} catch (e) {
  EmptyState = ({ isDarkMode }) => (
    <View style={[styles.debugContainer, { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }]}>
      <Text style={{ color: isDarkMode ? '#fff' : '#333' }}>No habits yet</Text>
    </View>
  );
}

try {
  const mod = require('../components/LoadingState');
  LoadingState = mod.default || mod.LoadingState || mod;
} catch (e) {
  LoadingState = () => (
    <View style={styles.debugLoading}>
      <ActivityIndicator size="large" color="#4CAF50" />
      <Text style={styles.debugText}>Loading...</Text>
    </View>
  );
}

try {
  const mod = require('../components/HabitItem');
  HabitItem = mod.default || mod.HabitItem || mod;
} catch (e) {
  HabitItem = ({ habit, isDarkMode, onEdit, onDelete, onToggleComplete, habitStats }) => (
    <View style={[styles.debugContainer, { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }]}>
      <Text style={{ color: isDarkMode ? '#fff' : '#333' }}>Habit: {habit?.name || 'Unnamed'}</Text>
      {habitStats && (
        <Text style={{ color: isDarkMode ? '#fff' : '#333', fontSize: 12 }}>
          Progress: {habitStats.weeklyCompleted}/{habit.goalPerWeek}
        </Text>
      )}
      <TouchableOpacity onPress={() => onToggleComplete && onToggleComplete(habit.id)}>
        <Text style={{ color: '#4CAF50' }}>Toggle Complete</Text>
      </TouchableOpacity>
    </View>
  );
}

try {
  const mod = require('../components/HabitModal');
  HabitModal = mod.default || mod.HabitModal || mod;
} catch (e) {
  HabitModal = ({ visible, onClose, isDarkMode }) => {
    if (!visible) return null;
    return (
      <View style={styles.debugModalOverlay}>
        <View style={[styles.debugModal, { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }]}>
          <Text style={{ color: isDarkMode ? '#fff' : '#333' }}>Habit Modal</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={{ color: '#4CAF50' }}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };
}

const HomeScreen = ({ navigation }) => {
  const {
    habits,
    isLoading,
    settings,
    toggleNotifications,
    testNotification,
    deleteHabit,
    resetData,
    notificationPermission,
    isRequestingPermission,
    toggleDarkMode,
    openAppSettings,
    toggleHabitCompletion,
    getOverallProgress,
    getHabitStats,
  } = useHabits();

  const [modalVisible, setModalVisible] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [weeklyProgress, setWeeklyProgress] = useState(null);
  const [overallProgress, setOverallProgress] = useState(null);

  // Update tanggal setiap menit untuk memeriksa perubahan hari
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      setCurrentDate(now);
    }, 60000); // Periksa setiap menit

    return () => clearInterval(interval);
  }, []);

  // Update progress ketika habits berubah
  useEffect(() => {
    if (habits.length > 0) {
      const progress = calculateWeeklyProgress();
      setWeeklyProgress(progress);
      
      const overall = getOverallProgress();
      setOverallProgress(overall);
    } else {
      setWeeklyProgress(null);
      setOverallProgress(null);
    }
  }, [habits, currentDate]);

  // ========== FIXED: CALCULATE WEEKLY PROGRESS ==========
  const calculateWeeklyProgress = () => {
    const today = getTodayString();
    const startOfWeek = getStartOfWeekString();
    
    let totalCompleted = 0;
    let totalGoal = 0;
    
    habits.forEach(habit => {
      const history = habit.history || [];
      // Hitung berapa kali habit diselesaikan dalam minggu ini
      const weeklyCompleted = history.filter(h => {
        const completedDate = h.date;
        return completedDate >= startOfWeek && completedDate <= today && h.completed;
      }).length;
      
      totalCompleted += weeklyCompleted;
      totalGoal += (habit.goalPerWeek || 1);
    });
    
    const percentage = totalGoal > 0 ? Math.round((totalCompleted / totalGoal) * 100) : 0;
    
    return {
      totalCompleted,
      totalGoal,
      percentage,
      startOfWeek,
      today
    };
  };

  // Helper functions untuk tanggal
  const getTodayString = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const getStartOfWeekString = () => {
    const now = new Date();
    const day = now.getDay();
    const diff = day === 0 ? 6 : day - 1; // Senin sebagai awal minggu
    
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - diff);
    startOfWeek.setHours(0, 0, 0, 0);
    
    return startOfWeek.toISOString().split('T')[0];
  };

  // ========== FIXED: HANDLE TOGGLE HABIT COMPLETION ==========
  const handleToggleHabitCompletion = async (habitId) => {
    const result = await toggleHabitCompletion(habitId);
    
    if (result) {
      // Update progress setelah toggle
      const progress = calculateWeeklyProgress();
      setWeeklyProgress(progress);
      
      const overall = getOverallProgress();
      setOverallProgress(overall);
      
      // Tampilkan feedback
      const habit = habits.find(h => h.id === habitId);
      const stats = getHabitStats(habitId);
      
      if (stats) {
        const message = stats.isCompletedToday 
          ? `✅ "${habit?.name}" ditandai selesai hari ini! (${stats.weeklyCompleted}/${habit?.goalPerWeek})`
          : `↩️ "${habit?.name}" dikembalikan ke belum selesai hari ini. (${stats.weeklyCompleted}/${habit?.goalPerWeek})`;
        
        // Show toast-like notification
        setTimeout(() => {
          Alert.alert(
            stats.isCompletedToday ? 'Berhasil!' : 'Status Diubah',
            message,
            [{ text: 'OK' }]
          );
        }, 100);
      }
    }
  };

  const handleAddHabit = () => {
    setEditingHabit(null);
    setModalVisible(true);
  };

  const handleEditHabit = (habit) => {
    setEditingHabit(habit);
    setModalVisible(true);
  };

  const handleDeleteHabit = (habitId) => {
    Alert.alert(
      'Hapus Habit',
      'Yakin ingin menghapus habit ini? Semua data progress akan hilang.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => deleteHabit(habitId)
        }
      ]
    );
  };

  const handleResetData = () => {
    Alert.alert(
      'Reset Data',
      'Yakin ingin menghapus semua data? Tindakan ini tidak dapat dibatalkan.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            resetData();
            Alert.alert('Success', 'Semua data telah direset');
          }
        }
      ]
    );
  };

  // ========== FIXED: BELL TOGGLE FUNCTION ==========
  const handleNotificationToggle = async () => {
    console.log('🔔 Bell toggle pressed. Current state:', settings.notificationsEnabled);
    
    if (settings.notificationsEnabled) {
      // Jika mau mematikan - Show confirmation
      Alert.alert(
        'Nonaktifkan Notifikasi?',
        'Semua pengingat akan dibatalkan.',
        [
          { text: 'Batal', style: 'cancel' },
          { 
            text: 'Nonaktifkan', 
            onPress: async () => {
              const result = await toggleNotifications();
              if (result.success) {
                Alert.alert('Berhasil', 'Notifikasi dinonaktifkan');
              }
            }
          }
        ]
      );
    } else {
      // Jika mau mengaktifkan - Tampilkan modal permission
      setShowPermissionModal(true);
    }
  };

  // ========== FIXED: PERMISSION HANDLERS ==========
  const handleGrantPermission = async () => {
    setShowPermissionModal(false);
    const result = await toggleNotifications();
    
    console.log('Permission toggle result:', result);
    
    if (result.granted) {
      Alert.alert(
        '✅ Berhasil!', 
        'Notifikasi diaktifkan. Anda akan menerima pengingat untuk habit Anda.',
        [{ text: 'OK' }]
      );
    } else if (result.needsSettings) {
      // Izin ditolak permanen, perlu buka pengaturan
      Alert.alert(
        '❌ Izin Ditolak Secara Permanen',
        'Anda telah menolak izin notifikasi secara permanen.\n\n' +
        'Untuk mengaktifkan notifikasi, Anda perlu:\n\n' +
        '1. Buka Pengaturan perangkat\n' +
        '2. Cari aplikasi Habit Tracker\n' +
        '3. Aktifkan izin Notifikasi',
        [
          { text: 'Batal', style: 'cancel' },
          { 
            text: 'Buka Pengaturan', 
            onPress: () => openAppSettings()
          }
        ]
      );
    } else {
      // Izin ditolak biasa
      Alert.alert(
        '❌ Izin Ditolak',
        'Notifikasi tidak dapat diaktifkan karena izin ditolak.\n\n' +
        'Anda dapat mengaktifkan izin nanti di Pengaturan perangkat.',
        [
          { text: 'OK', style: 'cancel' },
          { 
            text: 'Buka Pengaturan', 
            onPress: () => openAppSettings()
          }
        ]
      );
    }
  };

  // ========== FIXED: DENY PERMISSION HANDLER ==========
  const handleDenyPermission = () => {
    setShowPermissionModal(false);
    
    Alert.alert(
      'Izin Ditolak',
      'Anda dapat mengaktifkan notifikasi nanti melalui tombol bell atau di Pengaturan.',
      [
        { 
          text: 'Pengaturan', 
          onPress: () => navigation.navigate('Settings')
        },
        { text: 'OK', style: 'cancel' }
      ]
    );
  };

  // ========== FIXED: BELL STATUS FUNCTION ==========
  const getNotificationStatus = () => {
    if (isRequestingPermission) {
      return { icon: '⏳', text: 'Meminta izin...', color: '#FF9800' };
    }
    
    if (settings.notificationsEnabled && notificationPermission.granted) {
      return { icon: '🔔', text: 'ON', color: '#4CAF50' };
    }
    
    if (settings.notificationsEnabled && !notificationPermission.granted) {
      return { 
        icon: '🔔', 
        text: 'Izin ditolak', 
        color: '#F44336',
        isDeniedPermanently: settings.permissionDeniedPermanently
      };
    }
    
    // DEFAULT: Bell OFF (abu-abu)
    return { icon: '🔕', text: 'OFF', color: '#9E9E9E' };
  };

  const notificationStatus = getNotificationStatus();

  // ========== FIXED: TEST NOTIFICATION ==========
  const handleTestNotification = async () => {
    const result = await testNotification();
    if (result.success && !result.simulated) {
      Alert.alert('✅ Sukses', 'Notifikasi test telah dikirim');
    } else if (result.success && result.simulated) {
      Alert.alert(
        '🔔 Test Notification (Simulasi)',
        'Notifikasi simulasi ditampilkan karena izin notifikasi belum diberikan atau belum diaktifkan.\n\n' +
        'Aktifkan bell untuk mencoba notifikasi nyata.',
        [{ text: 'OK' }]
      );
    } else {
      Alert.alert(
        'ℹ️ Info', 
        'Notifikasi simulasi ditampilkan (bell belum aktif atau izin belum diberikan).\n\n' +
        'Aktifkan bell untuk mencoba notifikasi nyata.',
        [{ text: 'OK' }]
      );
    }
  };

  // ========== FIXED: DARK MODE TOGGLE ==========
  const handleToggleDarkMode = async () => {
    console.log('🌓 Toggling dark mode. Current:', settings.isDarkMode);
    
    // Gunakan fungsi toggleDarkMode dari context
    const success = await toggleDarkMode();
    
    if (success) {
      console.log('🌓 Dark mode toggled successfully');
    } else {
      console.log('⚠️ Failed to toggle dark mode');
    }
  };

  // ========== CATEGORY FUNCTIONS ==========
  const handleSelectCategory = (categoryId) => {
    setSelectedCategory(categoryId);
    setShowCategoryDropdown(false);
    console.log(`📁 Selected category: ${categoryId}`);
  };

  // Toggle dropdown kategori
  const toggleCategoryDropdown = () => {
    setShowCategoryDropdown(!showCategoryDropdown);
  };

  // Filter habits berdasarkan kategori yang dipilih
  const filteredHabits = React.useMemo(() => {
    if (selectedCategory === 'all') {
      return habits || [];
    }
    return (habits || []).filter(habit => habit.category === selectedCategory);
  }, [habits, selectedCategory]);

  // Dapatkan kategori yang sedang dipilih
  const getSelectedCategory = () => {
    return CATEGORIES.find(cat => cat.id === selectedCategory) || CATEGORIES[0];
  };

  // Hitung jumlah habit dalam kategori yang dipilih
  const getCategoryCount = (categoryId) => {
    if (categoryId === 'all') {
      return habits?.length || 0;
    }
    return habits?.filter(habit => habit.category === categoryId).length || 0;
  };

  if (isLoading) {
    return <LoadingState />;
  }

  const isDarkMode = settings?.isDarkMode || false;
  const safeHabits = habits || [];
  const hasHabits = safeHabits.length > 0;
  const hasFilteredHabits = filteredHabits.length > 0;
  const selectedCategoryObj = getSelectedCategory();

  // ========== FIXED: TODAY'S DATE DISPLAY ==========
  const today = new Date();
  const dayName = today.toLocaleDateString('id-ID', { weekday: 'long' });
  const dateStr = today.toLocaleDateString('id-ID', { 
    day: 'numeric', 
    month: 'long', 
    year: 'numeric' 
  });

  return (
    <View style={[
      styles.container,
      { backgroundColor: isDarkMode ? '#1a1a1a' : '#f5f5f5' }
    ]}>
      {/* Header */}
      <View style={[
        styles.header,
        { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }
      ]}>
        <View style={styles.headerLeft}>
          <Text style={[
            styles.title,
            { color: isDarkMode ? '#fff' : '#333' }
          ]}>
            Habit Tracker
          </Text>
        </View>

        <View style={styles.headerActions}>
          {/* Settings Button */}
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={[
              styles.settingsIcon,
              { color: isDarkMode ? '#fff' : '#333' }
            ]}>
              ⚙️
            </Text>
          </TouchableOpacity>

          {/* Dark Mode Switch */}
          <View style={styles.switchContainer}>
            <Text style={styles.switchLabel}>
              {isDarkMode ? '🌙' : '☀️'}
            </Text>
            <Switch
              value={isDarkMode}
              onValueChange={handleToggleDarkMode}
              trackColor={{ false: '#767577', true: '#4CAF50' }}
              thumbColor={isDarkMode ? '#f4f3f4' : '#f4f3f4'}
              ios_backgroundColor="#3e3e3e"
            />
          </View>
          
          {/* ========== FIXED: NOTIFICATION BELL BADGE ========== */}
          <View style={styles.notificationBadgeContainer}>
            <TouchableOpacity
              style={[
                styles.notificationBadge,
                { backgroundColor: notificationStatus.color }
              ]}
              onPress={handleNotificationToggle}
              disabled={isRequestingPermission}
            >
              {isRequestingPermission ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.notificationBadgeText}>
                  {notificationStatus.icon} {notificationStatus.text}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* ========== FIXED: STATUS INFO BANNER ========== */}
      {!settings.notificationsEnabled && (
        <View style={[
          styles.infoBanner,
          { 
            backgroundColor: notificationStatus.color,
            opacity: 0.9
          }
        ]}>
          <View style={styles.infoContent}>
            <Text style={styles.infoText}>
              {notificationPermission.granted 
                ? '🔔 Aktifkan notifikasi untuk menerima pengingat'
                : '🔕 Notifikasi belum diaktifkan'
              }
            </Text>
            
            {/* Settings Button - Show when permission is denied */}
            {settings.notificationsEnabled && !notificationPermission.granted && (
              <TouchableOpacity 
                onPress={() => navigation.navigate('Settings')}
                style={styles.infoButton}
              >
                <Text style={styles.infoButtonText}>Atur</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Content */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: hasHabits ? 120 : 80 }
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Progress Summary */}
        {hasHabits && (
          <>
            <ProgressSummary 
              isDarkMode={isDarkMode} 
              weeklyProgress={weeklyProgress}
              overallProgress={overallProgress}
            />
          </>
        )}

        {/* Habits List */}
        {!hasHabits ? (
          <EmptyState isDarkMode={isDarkMode} />
        ) : (
          <>
            {/* Habits Header with Category Dropdown */}
            <View style={styles.habitsHeader}>
              <Text style={[
                styles.habitsTitle,
                { color: isDarkMode ? '#fff' : '#333' }
              ]}>
                Habits Anda
              </Text>
              
              {/* Category Dropdown Button */}
              <View style={styles.categoryDropdownContainer}>
                <TouchableOpacity
                  style={[
                    styles.categoryDropdownButton,
                    { 
                      backgroundColor: isDarkMode ? '#3a3a3a' : '#f5f5f5',
                      borderColor: isDarkMode ? '#555' : '#ddd'
                    }
                  ]}
                  onPress={toggleCategoryDropdown}
                >
                  <Text style={[
                    styles.categoryButtonIcon,
                    { color: selectedCategoryObj.color }
                  ]}>
                    {selectedCategoryObj.icon}
                  </Text>
                  <Text style={[
                    styles.categoryButtonText,
                    { color: isDarkMode ? '#fff' : '#333' }
                  ]}>
                    {selectedCategory === 'all' 
                      ? 'Semua Kategori' 
                      : selectedCategoryObj.name
                    }
                  </Text>
                  <Text style={[
                    styles.categoryButtonArrow,
                    { color: isDarkMode ? '#aaa' : '#666' }
                  ]}>
                    {showCategoryDropdown ? '▲' : '▼'}
                  </Text>
                </TouchableOpacity>
                
                {/* Dropdown Menu */}
                {showCategoryDropdown && (
                  <View style={[
                    styles.dropdownMenu,
                    { 
                      backgroundColor: isDarkMode ? '#2a2a2a' : '#fff',
                      borderColor: isDarkMode ? '#444' : '#ddd'
                    }
                  ]}>
                    {CATEGORIES.map((category) => {
                      const isSelected = selectedCategory === category.id;
                      const habitCount = getCategoryCount(category.id);
                      
                      return (
                        <TouchableOpacity
                          key={category.id}
                          style={[
                            styles.dropdownItem,
                            isSelected && { backgroundColor: isDarkMode ? '#3a3a3a' : '#f0f0f0' }
                          ]}
                          onPress={() => handleSelectCategory(category.id)}
                        >
                          <View style={styles.dropdownItemLeft}>
                            <Text style={[
                              styles.dropdownItemIcon,
                              { color: category.color }
                            ]}>
                              {category.icon}
                            </Text>
                            <Text style={[
                              styles.dropdownItemText,
                              { color: isDarkMode ? '#fff' : '#333' }
                            ]}>
                              {category.name}
                            </Text>
                          </View>
                          <View style={styles.dropdownItemRight}>
                            {habitCount > 0 && (
                              <View style={[
                                styles.dropdownItemBadge,
                                { backgroundColor: category.color }
                              ]}>
                                <Text style={styles.dropdownItemBadgeText}>
                                  {habitCount}
                                </Text>
                              </View>
                            )}
                            {isSelected && (
                              <Text style={[
                                styles.dropdownItemCheck,
                                { color: category.color }
                              ]}>
                                ✓
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
            
            {/* No Habits in Category Message */}
            {!hasFilteredHabits && selectedCategory !== 'all' ? (
              <View style={[
                styles.noHabitsContainer,
                { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }
              ]}>
                <Text style={[
                  styles.noHabitsIcon,
                  { color: isDarkMode ? '#666' : '#999' }
                ]}>
                  📭
                </Text>
                <Text style={[
                  styles.noHabitsTitle,
                  { color: isDarkMode ? '#fff' : '#333' }
                ]}>
                  Tidak ada habit di kategori ini
                </Text>
                <Text style={[
                  styles.noHabitsText,
                  { color: isDarkMode ? '#aaa' : '#666' }
                ]}>
                  Tidak ada habit dengan kategori "{selectedCategoryObj.name}"
                </Text>
                <TouchableOpacity
                  style={[
                    styles.addCategoryButton,
                    { backgroundColor: isDarkMode ? '#4CAF50' : '#2196F3' }
                  ]}
                  onPress={handleAddHabit}
                >
                  <Text style={styles.addCategoryButtonText}>
                    + Tambah Habit {selectedCategoryObj.name}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.changeCategoryButton,
                    { borderColor: isDarkMode ? '#4CAF50' : '#2196F3' }
                  ]}
                  onPress={() => handleSelectCategory('all')}
                >
                  <Text style={[
                    styles.changeCategoryButtonText,
                    { color: isDarkMode ? '#4CAF50' : '#2196F3' }
                  ]}>
                    Lihat Semua Habit
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              // List Habits
              filteredHabits.map(habit => {
                const stats = getHabitStats(habit.id);
                return (
                  <HabitItem
                    key={habit.id}
                    habit={habit}
                    habitStats={stats}
                    onEdit={() => handleEditHabit(habit)}
                    onDelete={() => handleDeleteHabit(habit.id)}
                    onToggleComplete={handleToggleHabitCompletion}
                    isDarkMode={isDarkMode}
                  />
                );
              })
            )}
          </>
        )}
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={[
          styles.fab,
          { backgroundColor: isDarkMode ? '#4CAF50' : '#2196F3' }
        ]}
        onPress={handleAddHabit}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Reset Button */}
      {hasHabits && (
        <TouchableOpacity
          style={[
            styles.resetButton,
            { backgroundColor: isDarkMode ? '#ff4444' : '#ff6666' }
          ]}
          onPress={handleResetData}
        >
          <Text style={styles.resetButtonText}>Reset All Data</Text>
        </TouchableOpacity>
      )}

      {/* Habit Modal */}
      <HabitModal
        visible={modalVisible}
        onClose={() => {
          setModalVisible(false);
          setEditingHabit(null);
        }}
        habit={editingHabit}
        isDarkMode={isDarkMode}
      />

      {/* ========== FIXED: PERMISSION REQUEST MODAL ========== */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showPermissionModal}
        onRequestClose={() => setShowPermissionModal(false)}
      >
        <View style={styles.permissionModalOverlay}>
          <View style={[
            styles.permissionModal,
            { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }
          ]}>
            <Text style={[
              styles.permissionModalTitle,
              { color: isDarkMode ? '#fff' : '#333' }
            ]}>
              🔔 Aktifkan Notifikasi?
            </Text>
            
            <Text style={[
              styles.permissionModalText,
              { color: isDarkMode ? '#aaa' : '#666' }
            ]}>
              Aplikasi memerlukan izin untuk mengirim notifikasi pengingat habit Anda sesuai jadwal yang ditentukan.
            </Text>
            
            <View style={styles.permissionModalBenefits}>
              <Text style={[
                styles.permissionModalBenefitsTitle,
                { color: isDarkMode ? '#fff' : '#333' }
              ]}>
                Manfaat:
              </Text>
              <Text style={[
                styles.permissionModalBenefitsText,
                { color: isDarkMode ? '#aaa' : '#666' }
              ]}>
                • Menerima pengingat sesuai jadwal{'\n'}
                • Notifikasi akan muncul meski app ditutup{'\n'}
                • Dapat menyelesaikan habit langsung dari notifikasi
              </Text>
            </View>
            
            <View style={styles.permissionModalButtons}>
              <TouchableOpacity
                style={[styles.permissionButton, styles.permissionButtonDanger]}
                onPress={handleDenyPermission}
              >
                <Text style={styles.permissionButtonDangerText}>
                  Tolak
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.permissionButton, styles.permissionButtonPrimary]}
                onPress={handleGrantPermission}
              >
                <Text style={styles.permissionButtonPrimaryText}>
                  Izinkan
                </Text>
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity
              style={styles.settingsLink}
              onPress={() => {
                setShowPermissionModal(false);
                navigation.navigate('Settings');
              }}
            >
              <Text style={[
                styles.settingsLinkText,
                { color: isDarkMode ? '#4CAF50' : '#2196F3' }
              ]}>
                Atur Izin di Pengaturan
              </Text>
            </TouchableOpacity>
            
            <Text style={[
              styles.permissionModalNote,
              { color: isDarkMode ? '#888' : '#999' }
            ]}>
              Anda dapat mengubah izin ini kapan saja di Pengaturan perangkat
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  headerLeft: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  dateText: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingsButton: {
    marginRight: 15,
    padding: 5,
  },
  settingsIcon: {
    fontSize: 22,
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 10,
  },
  switchLabel: {
    fontSize: 18,
    marginRight: 5,
  },
  notificationBadgeContainer: {
    marginLeft: 10,
  },
  notificationBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    minWidth: 80,
    alignItems: 'center',
  },
  notificationBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  infoBanner: {
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flex: 1,
  },
  infoText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  infoButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 4,
    marginLeft: 8,
  },
  infoButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  habitsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 16,
  },
  habitsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  categoryDropdownContainer: {
    position: 'relative',
    zIndex: 1000,
  },
  categoryDropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 150,
  },
  categoryButtonIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  categoryButtonText: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  categoryButtonArrow: {
    fontSize: 10,
    marginLeft: 4,
  },
  dropdownMenu: {
    position: 'absolute',
    top: 40,
    right: 0,
    width: 200,
    borderRadius: 8,
    borderWidth: 1,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    maxHeight: 300,
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  dropdownItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dropdownItemIcon: {
    fontSize: 16,
    marginRight: 8,
    width: 24,
  },
  dropdownItemText: {
    fontSize: 14,
    flex: 1,
  },
  dropdownItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dropdownItemBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 8,
  },
  dropdownItemBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  dropdownItemCheck: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  noHabitsContainer: {
    borderRadius: 12,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  noHabitsIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  noHabitsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  noHabitsText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  addCategoryButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 10,
    width: '100%',
    alignItems: 'center',
  },
  addCategoryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  changeCategoryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    width: '100%',
    alignItems: 'center',
  },
  changeCategoryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  fabText: {
    fontSize: 30,
    color: '#fff',
    fontWeight: 'bold',
  },
  resetButton: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  resetButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  
  // ========== FIXED: PERMISSION MODAL STYLES ==========
  permissionModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  permissionModal: {
    width: '100%',
    borderRadius: 16,
    padding: 24,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  permissionModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
  },
  permissionModalText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  permissionModalBenefits: {
    backgroundColor: 'rgba(0,0,0,0.05)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  permissionModalBenefitsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  permissionModalBenefitsText: {
    fontSize: 12,
    lineHeight: 18,
  },
  permissionModalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  permissionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  permissionButtonDanger: {
    backgroundColor: '#ff4444',
  },
  permissionButtonPrimary: {
    backgroundColor: '#4CAF50',
  },
  permissionButtonDangerText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  permissionButtonPrimaryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  settingsLink: {
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 8,
  },
  settingsLinkText: {
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  permissionModalNote: {
    fontSize: 11,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  
  // Debug styles
  debugContainer: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
  },
  debugLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  debugText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  debugModalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  debugModal: {
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
  },
});

export default HomeScreen;