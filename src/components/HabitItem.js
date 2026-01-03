// components/HabitItem.js - VERSI DIPERBAIKI
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { useHabits } from '../contexts/HabitContext';

const HabitItem = ({ habit, onEdit, onDelete, isDarkMode }) => {
  const { toggleHabitCompletion, lastUpdate } = useHabits();
  const [localHabit, setLocalHabit] = useState(habit);
  const [isToggling, setIsToggling] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  
  // ========== HELPER FUNCTIONS (DEFINE FIRST!) ==========
  
  const getStartOfWeek = () => {
    const now = new Date();
    const day = now.getDay(); // 0 = Sunday, 1 = Monday, ...
    const diff = day === 0 ? 6 : day - 1; // Monday start
    
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - diff);
    startOfWeek.setHours(0, 0, 0, 0);
    
    return startOfWeek.toISOString().split('T')[0]; // YYYY-MM-DD
  };
  
  const getToday = () => {
    return new Date().toISOString().split('T')[0];
  };
  
  // ========== USE EFFECTS ==========
  
  // Sync with parent when habit or lastUpdate changes
  useEffect(() => {
    console.log(`🔄 HabitItem sync for: ${habit.name}`);
    setLocalHabit(habit);
  }, [habit, lastUpdate]);

  // ========== CALCULATION FUNCTIONS ==========
  
  // Calculate stats from local habit
  const calculateStats = () => {
    if (!localHabit) {
      return {
        isCompletedToday: false,
        weeklyCompleted: 0,
        completionRate: 0,
        streak: 0,
        goalPerWeek: 1
      };
    }
    
    const today = getToday();
    const history = localHabit.history || [];
    
    // Check if completed today
    const isCompletedToday = history.some(h => h.date === today);
    
    // Calculate weekly completed
    try {
      const startOfWeek = getStartOfWeek(); // NOW THIS FUNCTION IS DEFINED!
      const weeklyCompleted = history.filter(h => 
        h.date >= startOfWeek && h.date <= today
      ).length;
      
      const goalPerWeek = localHabit.goalPerWeek || 1;
      const completionRate = goalPerWeek > 0 
        ? Math.round((weeklyCompleted / goalPerWeek) * 100) 
        : 0;
      
      return {
        isCompletedToday,
        weeklyCompleted,
        completionRate,
        streak: localHabit.streak || 0,
        goalPerWeek
      };
    } catch (error) {
      console.error('Error calculating stats:', error);
      return {
        isCompletedToday: false,
        weeklyCompleted: 0,
        completionRate: 0,
        streak: localHabit.streak || 0,
        goalPerWeek: localHabit.goalPerWeek || 1
      };
    }
  };
  
  // ========== EVENT HANDLERS ==========
  
  const stats = calculateStats();
  
  // Toggle handler
  const handleToggle = async () => {
    console.log(`🎯 Toggling: ${localHabit?.name}`);
    
    // Animation
    setIsToggling(true);
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1.1,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      })
    ]).start();
    
    // Call toggle
    try {
      const result = await toggleHabitCompletion(localHabit.id);
      if (result) {
        console.log(`✅ Toggle successful: ${result.name}`);
      }
    } catch (error) {
      console.error('❌ Toggle error:', error);
    }
    
    setTimeout(() => setIsToggling(false), 300);
  };

  const handleEdit = () => {
    if (onEdit && localHabit) onEdit(localHabit);
  };

  const handleDelete = () => {
    if (onDelete && localHabit) onDelete(localHabit.id);
  };

  // ========== RENDER ==========
  
  // Don't render if no habit
  if (!localHabit) {
    return null;
  }

  return (
    <View style={[
      styles.container,
      { 
        backgroundColor: isDarkMode ? '#2a2a2a' : '#fff',
        borderColor: stats.isCompletedToday ? '#4CAF50' : (isDarkMode ? '#444' : '#e0e0e0'),
        borderWidth: 2,
      }
    ]}>
      {/* Toggle and Info */}
      <View style={styles.mainRow}>
        {/* Toggle Button */}
        <TouchableOpacity 
          onPress={handleToggle}
          style={styles.toggleArea}
          disabled={isToggling}
          activeOpacity={0.7}
        >
          <Animated.View 
            style={[
              styles.toggleCircle,
              stats.isCompletedToday && styles.toggleCompleted,
              {
                transform: [{ scale: scaleAnim }],
                borderColor: stats.isCompletedToday ? '#4CAF50' : (isDarkMode ? '#666' : '#ccc'),
                backgroundColor: stats.isCompletedToday ? '#4CAF50' : 'transparent',
              }
            ]}
          >
            {stats.isCompletedToday ? (
              <Text style={styles.checkIcon}>✓</Text>
            ) : (
              <Text style={[
                styles.plusIcon,
                { color: isDarkMode ? '#888' : '#999' }
              ]}>+</Text>
            )}
          </Animated.View>
          <Text style={[
            styles.toggleLabel,
            { color: stats.isCompletedToday ? '#4CAF50' : (isDarkMode ? '#888' : '#666') }
          ]}>
            {stats.isCompletedToday ? 'SELESAI' : 'TANDAI'}
          </Text>
        </TouchableOpacity>

        {/* Habit Info */}
        <View style={styles.habitInfo}>
          <Text style={[
            styles.title,
            { 
              color: isDarkMode ? '#fff' : '#333',
              textDecorationLine: stats.isCompletedToday ? 'line-through' : 'none'
            }
          ]}>
            {localHabit.name}
          </Text>
          
          {/* Weekly Progress */}
          <View style={styles.weeklyProgress}>
            <Text style={[
              styles.progressText,
              { color: isDarkMode ? '#aaa' : '#666' }
            ]}>
              Minggu ini: {stats.weeklyCompleted}/{stats.goalPerWeek} ({stats.completionRate}%)
            </Text>
            <Text style={[
              styles.streakText,
              { color: stats.streak >= 3 ? '#4CAF50' : (isDarkMode ? '#888' : '#999') }
            ]}>
              🔥 {stats.streak} hari streak
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity 
            onPress={handleEdit}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={[
              styles.editIcon,
              { color: isDarkMode ? '#aaa' : '#666' }
            ]}>
              ✏️
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={handleDelete}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={[
              styles.deleteIcon,
              { color: isDarkMode ? '#ff6b6b' : '#ff4444' }
            ]}>
              🗑️
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      
      {/* Status Bar */}
      <View style={[
        styles.statusBar,
        { backgroundColor: stats.isCompletedToday ? 'rgba(76, 175, 80, 0.1)' : 'transparent' }
      ]}>
        <Text style={[
          styles.statusText,
          { color: stats.isCompletedToday ? '#4CAF50' : (isDarkMode ? '#888' : '#666') }
        ]}>
          {stats.isCompletedToday 
            ? `✓ Diselesaikan hari ini • Streak: ${stats.streak} hari`
            : 'Belum selesai hari ini'}
        </Text>
      </View>
    </View>
  );
};

// ========== STYLES ==========
const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  toggleArea: {
    alignItems: 'center',
    marginRight: 16,
    minWidth: 60,
  },
  toggleCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  toggleCompleted: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  checkIcon: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  plusIcon: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  toggleLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  habitInfo: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  weeklyProgress: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressText: {
    fontSize: 12,
    flex: 1,
    marginRight: 8,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  editIcon: {
    fontSize: 20,
  },
  deleteIcon: {
    fontSize: 20,
  },
  statusBar: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
});

export default HabitItem;