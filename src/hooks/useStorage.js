import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  HABITS: '@habits',
  SETTINGS: '@settings'
};

// Helper untuk migrasi data lama
const migrateOldData = (habits) => {
  if (!habits || !Array.isArray(habits)) return habits || [];
  
  return habits.map(habit => {
    // Migrasi reminder: object {hour, minute} -> string "HH:MM"
    if (habit.reminder && typeof habit.reminder === 'object') {
      const hour = habit.reminder.hour || 8;
      const minute = habit.reminder.minute || 0;
      return {
        ...habit,
        reminder: `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`
      };
    }
    
    // Pastikan semua properti penting ada
    return {
      id: habit.id || Date.now().toString(),
      name: habit.name || 'Unnamed Habit',
      description: habit.description || '',
      goalPerWeek: habit.goalPerWeek || 1,
      reminder: habit.reminder || null,
      color: habit.color || '#4CAF50',
      history: Array.isArray(habit.history) ? habit.history : [],
      streak: typeof habit.streak === 'number' ? habit.streak : 0,
      createdAt: habit.createdAt || new Date().toISOString(),
    };
  });
};

export const useStorage = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [habits, setHabits] = useState([]);
  const [settings, setSettings] = useState({
    isDarkMode: false,
    notificationsEnabled: false, // Default false karena Expo Go limitation
    weeklyGoal: 5,
  });

  // Load data dari storage
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      
      const [habitsData, settingsData] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.HABITS),
        AsyncStorage.getItem(STORAGE_KEYS.SETTINGS),
      ]);

      // Load habits
      if (habitsData) {
        const parsedHabits = JSON.parse(habitsData);
        const migratedHabits = migrateOldData(parsedHabits);
        setHabits(migratedHabits);
      }

      // Load settings
      if (settingsData) {
        setSettings(JSON.parse(settingsData));
      }
    } catch (error) {
      console.error('Error loading data:', error);
      // Reset to defaults on error
      setHabits([]);
      setSettings({
        isDarkMode: false,
        notificationsEnabled: false,
        weeklyGoal: 5,
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load data on initial render
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Save habits ketika berubah
  useEffect(() => {
    if (!isLoading) {
      saveHabits();
    }
  }, [habits, isLoading]);

  // Save settings ketika berubah
  useEffect(() => {
    if (!isLoading) {
      saveSettings();
    }
  }, [settings, isLoading]);

  const saveHabits = async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify(habits));
    } catch (error) {
      console.error('Error saving habits:', error);
    }
  };

  const saveSettings = async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  };

  const addHabit = (habitData) => {
    const newHabit = {
      id: Date.now().toString(),
      name: habitData.name || 'Unnamed Habit',
      description: habitData.description || '',
      goalPerWeek: habitData.goalPerWeek || 1,
      reminder: habitData.reminder || null,
      color: habitData.color || '#4CAF50',
      history: [],
      streak: 0,
      createdAt: new Date().toISOString(),
    };

    setHabits(prev => [...prev, newHabit]);
    return newHabit;
  };

  const updateHabit = (habitId, updates) => {
    setHabits(prev => prev.map(habit => {
      if (habit.id === habitId) {
        return {
          ...habit,
          ...updates,
          id: habitId, // Pastikan ID tidak berubah
          history: updates.history || habit.history || [],
          streak: typeof updates.streak === 'number' ? updates.streak : (habit.streak || 0),
        };
      }
      return habit;
    }));
  };

  const deleteHabit = (habitId) => {
    setHabits(prev => prev.filter(habit => habit.id !== habitId));
  };

  const toggleHabitCompletion = (habitId, date) => {
    const dateStr = typeof date === 'string' ? date : date.toISOString().split('T')[0];
    
    setHabits(prev => prev.map(habit => {
      if (habit.id === habitId) {
        const history = [...(habit.history || [])];
        const index = history.findIndex(h => h.date === dateStr);
        
        if (index > -1) {
          // Remove completion
          history.splice(index, 1);
        } else {
          // Add completion
          history.push({ date: dateStr, completed: true });
        }
        
        // Calculate streak
        const sortedHistory = history
          .filter(h => h.completed)
          .map(h => h.date)
          .sort((a, b) => new Date(b) - new Date(a));
        
        let streak = 0;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        for (let i = 0; i < sortedHistory.length; i++) {
          const historyDate = new Date(sortedHistory[i]);
          historyDate.setHours(0, 0, 0, 0);
          const diffTime = today - historyDate;
          const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
          
          if (diffDays === i) {
            streak++;
          } else {
            break;
          }
        }
        
        return { 
          ...habit, 
          history, 
          streak 
        };
      }
      return habit;
    }));
  };

  const resetAllData = async () => {
    try {
      await AsyncStorage.multiRemove([STORAGE_KEYS.HABITS, STORAGE_KEYS.SETTINGS]);
      setHabits([]);
      setSettings({
        isDarkMode: false,
        notificationsEnabled: false,
        weeklyGoal: 5,
      });
    } catch (error) {
      console.error('Error resetting data:', error);
    }
  };

  // Helper functions
  const getHabitById = (habitId) => {
    return habits.find(habit => habit.id === habitId);
  };

  const isCompletedToday = (habitId) => {
    const today = new Date().toISOString().split('T')[0];
    const habit = getHabitById(habitId);
    if (!habit || !habit.history) return false;
    return habit.history.some(record => record.date === today && record.completed);
  };

  return {
    isLoading,
    habits,
    settings,
    setSettings,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitCompletion,
    resetAllData,
    getHabitById,
    isCompletedToday,
    refreshData: loadData,
  };
};