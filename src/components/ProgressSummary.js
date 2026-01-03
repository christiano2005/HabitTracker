// components/ProgressSummary.js - VERSI DIPERBAIKI
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useHabits } from '../contexts/HabitContext';

const ProgressSummary = ({ isDarkMode }) => {
  const { getOverallProgress, lastUpdate } = useHabits();
  const [stats, setStats] = useState({
    totalWeekly: 0,
    averageWeekly: 0,
    bestStreak: 0,
    totalHabits: 0
  });

  // Update stats when context changes
  useEffect(() => {
    console.log('📊 ProgressSummary: Updating from context...');
    const newStats = getOverallProgress();
    console.log('📊 New stats:', newStats);
    setStats(newStats);
  }, [getOverallProgress, lastUpdate]);

  // Helper functions
  const getWeekInfo = () => {
    const now = new Date();
    const startOfWeek = new Date(now);
    const day = now.getDay();
    const diff = day === 0 ? 6 : day - 1;
    startOfWeek.setDate(now.getDate() - diff);
    
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    
    const formatDate = (date) => {
      return date.toLocaleDateString('id-ID', { 
        day: 'numeric', 
        month: 'short' 
      });
    };
    
    return {
      weekRange: `${formatDate(startOfWeek)} - ${formatDate(endOfWeek)}`,
      weekNumber: Math.ceil((now.getDate() + new Date(now.getFullYear(), 0, 1).getDay()) / 7)
    };
  };

  const weekInfo = getWeekInfo();

  return (
    <View style={[
      styles.container,
      { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }
    ]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[
            styles.title,
            { color: isDarkMode ? '#fff' : '#333' }
          ]}>
            📊 Progress Minggu Ini
          </Text>
          <Text style={[
            styles.weekRange,
            { color: isDarkMode ? '#aaa' : '#666' }
          ]}>
            {weekInfo.weekRange} • Minggu ke-{weekInfo.weekNumber}
          </Text>
        </View>
        
        <View style={[
          styles.counterBadge,
          { backgroundColor: isDarkMode ? '#3a3a3a' : '#f0f0f0' }
        ]}>
          <Text style={[
            styles.counterText,
            { color: isDarkMode ? '#aaa' : '#666' }
          ]}>
            {stats.totalHabits} habits
          </Text>
        </View>
      </View>

      {/* Main Stats */}
      <View style={styles.statsGrid}>
        {/* Total Completed */}
        <View style={styles.statCard}>
          <Text style={[
            styles.statNumber,
            { color: isDarkMode ? '#4CAF50' : '#2196F3' }
          ]}>
            {stats.totalWeekly}
          </Text>
          <Text style={[
            styles.statLabel,
            { color: isDarkMode ? '#aaa' : '#666' }
          ]}>
            Total Selesai
          </Text>
          <Text style={[
            styles.statSubtext,
            { color: isDarkMode ? '#777' : '#999' }
          ]}>
            dari {stats.totalHabits * 7} kemungkinan
          </Text>
        </View>

        {/* Average Progress */}
        <View style={styles.statCard}>
          <Text style={[
            styles.statNumber,
            { 
              color: stats.averageWeekly >= 80 ? '#4CAF50' :
                     stats.averageWeekly >= 50 ? '#FF9800' :
                     isDarkMode ? '#FF5252' : '#f44336'
            }
          ]}>
            {stats.averageWeekly}%
          </Text>
          <Text style={[
            styles.statLabel,
            { color: isDarkMode ? '#aaa' : '#666' }
          ]}>
            Rata-rata
          </Text>
          <Text style={[
            styles.statSubtext,
            { color: isDarkMode ? '#777' : '#999' }
          ]}>
            {getProgressStatus(stats.averageWeekly)}
          </Text>
        </View>

        {/* Best Streak */}
        <View style={styles.statCard}>
          <View style={styles.streakContainer}>
            <Text style={[
              styles.statNumber,
              { 
                color: stats.bestStreak >= 7 ? '#FFD700' :
                       stats.bestStreak >= 3 ? '#4CAF50' :
                       isDarkMode ? '#aaa' : '#666'
              }
            ]}>
              {stats.bestStreak}
            </Text>
            <Text style={styles.fireIcon}>🔥</Text>
          </View>
          <Text style={[
            styles.statLabel,
            { color: isDarkMode ? '#aaa' : '#666' }
          ]}>
            Streak Terbaik
          </Text>
          <Text style={[
            styles.statSubtext,
            { color: isDarkMode ? '#777' : '#999' }
          ]}>
            {getStreakStatus(stats.bestStreak)}
          </Text>
        </View>
      </View>

      {/* Progress Bar with Details */}
      <View style={styles.progressSection}>
        <View style={styles.progressHeader}>
          <Text style={[
            styles.progressTitle,
            { color: isDarkMode ? '#fff' : '#333' }
          ]}>
            Detail Progress
          </Text>
          <Text style={[
            styles.progressPercentage,
            { 
              color: stats.averageWeekly >= 80 ? '#4CAF50' :
                     stats.averageWeekly >= 50 ? '#FF9800' :
                     isDarkMode ? '#FF5252' : '#f44336'
            }
          ]}>
            {stats.averageWeekly}%
          </Text>
        </View>
        
        <View style={styles.progressBarContainer}>
          <View 
            style={[
              styles.progressBar,
              { 
                width: `${Math.min(100, stats.averageWeekly)}%`,
                backgroundColor: stats.averageWeekly >= 80 ? '#4CAF50' :
                                stats.averageWeekly >= 50 ? '#FF9800' : '#2196F3'
              }
            ]} 
          />
        </View>
        
        <View style={styles.progressDetails}>
          <Text style={[
            styles.progressDetailText,
            { color: isDarkMode ? '#aaa' : '#666' }
          ]}>
            {stats.totalWeekly} dari {stats.totalHabits * 7} target mingguan
          </Text>
          <Text style={[
            styles.progressHint,
            { color: isDarkMode ? '#777' : '#999' }
          ]}>
            Target: {stats.totalHabits} habits × 7 hari
          </Text>
        </View>
      </View>

      {/* Debug Info (Hanya di development) */}
      {__DEV__ && (
        <View style={[
          styles.debugInfo,
          { backgroundColor: isDarkMode ? '#1a1a1a' : '#f8f8f8' }
        ]}>
          <Text style={[
            styles.debugText,
            { color: isDarkMode ? '#888' : '#999' }
          ]}>
            🔍 Updated: {new Date(lastUpdate).toLocaleTimeString()} • Habits: {stats.totalHabits}
          </Text>
        </View>
      )}
    </View>
  );
};

// Helper functions
const getProgressStatus = (percentage) => {
  if (percentage >= 90) return 'Luar biasa! 🎯';
  if (percentage >= 70) return 'Bagus sekali! 👍';
  if (percentage >= 50) return 'Cukup baik 💪';
  if (percentage > 0) return 'Perlu ditingkatkan 📈';
  return 'Belum dimulai';
};

const getStreakStatus = (streak) => {
  if (streak >= 21) return 'Kebiasaan terbentuk! 🌟';
  if (streak >= 14) return '2 minggu berturut! 🏆';
  if (streak >= 7) return '1 minggu penuh! 🎉';
  if (streak >= 3) return 'Konsisten! 🔥';
  if (streak > 0) return 'Awal yang baik ✨';
  return 'Belum ada streak';
};

// ========== STYLES ==========
const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  weekRange: {
    fontSize: 12,
    opacity: 0.8,
  },
  counterBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  counterText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 8,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 2,
    letterSpacing: 0.5,
  },
  statSubtext: {
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 14,
  },
  streakContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fireIcon: {
    fontSize: 20,
    marginLeft: 2,
  },
  progressSection: {
    marginTop: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressPercentage: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  progressBarContainer: {
    height: 10,
    backgroundColor: '#e0e0e0',
    borderRadius: 5,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 5,
  },
  progressDetails: {
    marginTop: 4,
  },
  progressDetailText: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 2,
  },
  progressHint: {
    fontSize: 11,
    opacity: 0.7,
  },
  debugInfo: {
    marginTop: 16,
    padding: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  debugText: {
    fontSize: 10,
    fontFamily: 'monospace',
  },
});

export default ProgressSummary;