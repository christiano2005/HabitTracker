// components/HabitModal.js - VERSI DIPERBAIKI
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Switch,
  Platform,
} from 'react-native';
import { useHabits } from '../contexts/HabitContext';
import HabitCategory from './HabitCategory';

const HabitModal = ({ visible, onClose, habit, isDarkMode }) => {
  const { addHabit, updateHabit, notificationsAvailable, expoGoAndroid } = useHabits();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [goal, setGoal] = useState('1');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('08:00');
  const [category, setCategory] = useState('health');
  const [errors, setErrors] = useState({});

  // Load data jika editing
  useEffect(() => {
    if (habit) {
      setName(habit.name || '');
      setDescription(habit.description || '');
      setGoal(habit.goalPerWeek?.toString() || '1');
      setCategory(habit.category || 'health');
      
      // Handle reminder
      if (habit.reminder) {
        setReminderEnabled(true);
        setReminderTime(habit.reminder);
      } else {
        setReminderEnabled(false);
        setReminderTime('08:00');
      }
    } else {
      resetForm();
    }
    setErrors({});
  }, [habit, visible]);

  const resetForm = () => {
    setName('');
    setDescription('');
    setGoal('1');
    setReminderEnabled(false);
    setReminderTime('08:00');
    setCategory('health');
    setErrors({});
  };

  // Format waktu input
  const formatTimeInput = (text) => {
    let numbers = text.replace(/[^\d]/g, '');
    
    if (numbers.length > 4) numbers = numbers.substring(0, 4);
    
    let formatted = '';
    if (numbers.length > 0) {
      formatted = numbers.substring(0, 2);
      if (numbers.length > 2) {
        formatted += ':' + numbers.substring(2, 4);
      }
    }
    
    return formatted;
  };

  const handleTimeChange = (text) => {
    const formatted = formatTimeInput(text);
    setReminderTime(formatted);
    
    if (formatted.length === 5) {
      validateTime(formatted);
    }
  };

  const validateTime = (time) => {
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(time)) {
      setErrors(prev => ({ ...prev, reminder: 'Format waktu tidak valid' }));
      return false;
    }
    
    if (errors.reminder) {
      setErrors(prev => ({ ...prev, reminder: null }));
    }
    return true;
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!name.trim()) {
      newErrors.name = 'Nama habit tidak boleh kosong';
    }
    
    const goalNum = parseInt(goal);
    if (isNaN(goalNum) || goalNum < 1 || goalNum > 7) {
      newErrors.goal = 'Goal harus antara 1-7 kali per minggu';
    }
    
    if (reminderEnabled) {
      if (!reminderTime) {
        newErrors.reminder = 'Waktu pengingat harus diisi';
      } else if (!validateTime(reminderTime)) {
        newErrors.reminder = 'Format waktu tidak valid. Gunakan HH:MM (contoh: 08:30)';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    const habitData = {
      name: name.trim(),
      description: description.trim(),
      goalPerWeek: parseInt(goal),
      category: category,
      reminder: reminderEnabled ? reminderTime : null,
      color: '#4CAF50',
    };

    try {
      if (habit) {
        // Update existing habit
        await updateHabit(habit.id, {
          ...habit,
          ...habitData,
          id: habit.id,
          history: habit.history || [],
          streak: habit.streak || 0,
        });
        
        Alert.alert('Sukses', 'Habit berhasil diperbarui');
      } else {
        // Add new habit
        await addHabit(habitData);
        
        // Tampilkan info tentang reminder
        if (reminderEnabled) {
          Alert.alert(
            'Sukses',
            `Habit "${name.trim()}" berhasil ditambahkan\nPengingat dijadwalkan pukul ${reminderTime}\n\n` +
            (expoGoAndroid ? '✅ Menggunakan notifikasi simulasi (bekerja di Expo Go)' : ''),
            [{ text: 'OK' }]
          );
        } else {
          Alert.alert('Sukses', `Habit "${name.trim()}" berhasil ditambahkan`);
        }
      }
      
      resetForm();
      onClose();
    } catch (error) {
      Alert.alert('Error', 'Gagal menyimpan habit: ' + error.message);
    }
  };

  // Suggest common times
  const commonTimes = [
    '06:00', '07:00', '08:00', '09:00', 
    '12:00', '15:00', '18:00', '20:00'
  ];

  // Determine if we should show notification warning
  const showNotificationWarning = Platform.OS === 'android' && !notificationsAvailable;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={() => {
        resetForm();
        onClose();
      }}
    >
      <View style={styles.modalOverlay}>
        <View style={[
          styles.modalContent,
          { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }
        ]}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={[
              styles.modalTitle,
              { color: isDarkMode ? '#fff' : '#333' }
            ]}>
              {habit ? 'Edit Habit' : 'Tambah Habit Baru'}
            </Text>
            <TouchableOpacity onPress={() => { resetForm(); onClose(); }}>
              <Text style={[
                styles.closeButton,
                { color: isDarkMode ? '#aaa' : '#666' }
              ]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.form}>
            {/* Nama Habit */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDarkMode ? '#fff' : '#333' }]}>
                Nama Habit *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDarkMode ? '#3a3a3a' : '#f0f0f0',
                    color: isDarkMode ? '#fff' : '#333',
                    borderColor: errors.name ? '#ff4444' : (isDarkMode ? '#555' : '#ddd'),
                  }
                ]}
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (errors.name) setErrors({...errors, name: null});
                }}
                placeholder="Contoh: Olahraga Pagi"
                placeholderTextColor={isDarkMode ? '#888' : '#999'}
              />
              {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
            </View>

            {/* Deskripsi */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDarkMode ? '#fff' : '#333' }]}>
                Deskripsi (opsional)
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: isDarkMode ? '#3a3a3a' : '#f0f0f0',
                    color: isDarkMode ? '#fff' : '#333',
                    borderColor: isDarkMode ? '#555' : '#ddd',
                  }
                ]}
                value={description}
                onChangeText={setDescription}
                placeholder="Deskripsi habit..."
                placeholderTextColor={isDarkMode ? '#888' : '#999'}
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Kategori */}
            <View style={styles.formGroup}>
              <HabitCategory 
                selectedCategory={category}
                onSelect={setCategory}
                isDarkMode={isDarkMode}
              />
            </View>

            {/* Goal per Minggu */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDarkMode ? '#fff' : '#333' }]}>
                Goal per Minggu *
              </Text>
              <View style={styles.goalContainer}>
                {[1, 2, 3, 4, 5, 6, 7].map(num => (
                  <TouchableOpacity
                    key={num}
                    style={[
                      styles.goalButton,
                      parseInt(goal) === num && styles.goalButtonSelected,
                      {
                        backgroundColor: parseInt(goal) === num 
                          ? '#4CAF50' 
                          : (isDarkMode ? '#3a3a3a' : '#f0f0f0'),
                      }
                    ]}
                    onPress={() => setGoal(num.toString())}
                  >
                    <Text style={[
                      styles.goalButtonText,
                      { 
                        color: parseInt(goal) === num 
                          ? '#fff' 
                          : (isDarkMode ? '#aaa' : '#666')
                      }
                    ]}>
                      {num}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={[
                styles.goalHint,
                { color: isDarkMode ? '#aaa' : '#666' }
              ]}>
                Target: {goal} kali per minggu
              </Text>
              {errors.goal && <Text style={styles.errorText}>{errors.goal}</Text>}
            </View>

            {/* Pengingat Harian */}
            <View style={styles.formGroup}>
              <View style={styles.switchRow}>
                <View style={styles.reminderHeader}>
                  <Text style={[
                    styles.label,
                    { color: isDarkMode ? '#fff' : '#333' }
                  ]}>
                    ⏰ Pengingat Harian
                  </Text>
                  {showNotificationWarning && (
                    <Text style={[styles.warningText, { fontSize: 10 }]}>
                      (Menggunakan notifikasi simulasi)
                    </Text>
                  )}
                </View>
                <Switch
                  value={reminderEnabled}
                  onValueChange={(value) => {
                    setReminderEnabled(value);
                    if (errors.reminder) setErrors({...errors, reminder: null});
                  }}
                  trackColor={{ false: '#767577', true: '#4CAF50' }}
                  thumbColor={reminderEnabled ? '#fff' : '#f4f3f4'}
                />
              </View>

              {reminderEnabled && (
                <View style={styles.timeInputContainer}>
                  <Text style={[
                    styles.timeLabel,
                    { color: isDarkMode ? '#aaa' : '#666' }
                  ]}>
                    Waktu Pengingat (HH:MM)
                  </Text>
                  
                  <TextInput
                    style={[
                      styles.timeInput,
                      {
                        backgroundColor: isDarkMode ? '#3a3a3a' : '#f0f0f0',
                        color: isDarkMode ? '#fff' : '#333',
                        borderColor: errors.reminder ? '#ff4444' : (isDarkMode ? '#555' : '#ddd'),
                      }
                    ]}
                    value={reminderTime}
                    onChangeText={handleTimeChange}
                    placeholder="08:00"
                    placeholderTextColor={isDarkMode ? '#888' : '#999'}
                    keyboardType="numeric"
                    maxLength={5}
                  />
                  
                  {errors.reminder && (
                    <Text style={styles.errorText}>{errors.reminder}</Text>
                  )}
                  
                  {/* Quick Time Buttons */}
                  <Text style={[
                    styles.quickTimeLabel,
                    { color: isDarkMode ? '#aaa' : '#666' }
                  ]}>
                    Pilih waktu umum:
                  </Text>
                  <View style={styles.quickTimeContainer}>
                    {commonTimes.map(time => (
                      <TouchableOpacity
                        key={time}
                        style={[
                          styles.quickTimeButton,
                          {
                            backgroundColor: reminderTime === time 
                              ? '#4CAF50' 
                              : (isDarkMode ? '#3a3a3a' : '#f0f0f0'),
                          }
                        ]}
                        onPress={() => {
                          setReminderTime(time);
                          if (errors.reminder) setErrors({...errors, reminder: null});
                        }}
                      >
                        <Text style={[
                          styles.quickTimeText,
                          { 
                            color: reminderTime === time 
                              ? '#fff' 
                              : (isDarkMode ? '#aaa' : '#666')
                          }
                        ]}>
                          {time}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  
                  <Text style={[
                    styles.timeHint,
                    { color: isDarkMode ? '#888' : '#999' }
                  ]}>
                    {showNotificationWarning 
                      ? 'Notifikasi akan muncul sebagai ALERT dengan vibrasi'
                      : 'Anda akan menerima notifikasi setiap hari pada waktu ini'}
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Footer Buttons */}
          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={() => { resetForm(); onClose(); }}
            >
              <Text style={styles.cancelButtonText}>Batal</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.button, styles.submitButton]}
              onPress={handleSubmit}
            >
              <Text style={styles.submitButtonText}>
                {habit ? 'Update' : 'Simpan'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    fontSize: 24,
  },
  form: {
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  goalContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  goalButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  goalButtonSelected: {
    backgroundColor: '#4CAF50',
  },
  goalButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  goalHint: {
    fontSize: 12,
    marginTop: 4,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reminderHeader: {
    flex: 1,
  },
  timeInputContainer: {
    marginTop: 10,
  },
  timeLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  timeInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 18,
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  quickTimeLabel: {
    fontSize: 12,
    marginTop: 12,
    marginBottom: 6,
  },
  quickTimeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  quickTimeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  quickTimeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  timeHint: {
    fontSize: 12,
    marginTop: 4,
    fontStyle: 'italic',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  button: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
    marginRight: 10,
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    marginLeft: 10,
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    color: '#ff4444',
    fontSize: 12,
    marginTop: 4,
  },
  warningText: {
    color: '#856404',
    fontSize: 12,
    fontWeight: '500',
  },
});

export default HabitModal;