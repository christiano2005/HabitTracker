// File: components/MonthlyProgress.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useMonthlyProgress } from '../hooks/useProgress'; // Asumsikan ada hook ini

const MonthlyProgress = ({ isDarkMode }) => {
  // Mengambil data progress bulanan dari hook
  const { 
    monthName = 'Desember',
    totalDays = 31,
    completedDays = 15,
    completionRate = 48,
    bestStreak = 5,
    monthTrend = 'naik'
  } = useMonthlyProgress?.() || {}; // Gunakan optional chaining jika hook belum ada

  const getTrendIcon = (trend) => {
    switch(trend) {
      case 'naik': return '📈';
      case 'turun': return '📉';
      case 'stabil': return '📊';
      default: return '📅';
    }
  };

  const calculateBarWidth = () => {
    return `${Math.min(100, completionRate)}%`;
  };

  return (
    <View style={[
      styles.container,
      { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }
    ]}>
      <View style={styles.header}>
        <Text style={[
          styles.title,
          { color: isDarkMode ? '#fff' : '#333' }
        ]}>
          Progress Bulan {monthName}
        </Text>
        <Text style={[
          styles.trend,
          { color: isDarkMode ? '#4CAF50' : '#2196F3' }
        ]}>
          {getTrendIcon(monthTrend)} {monthTrend.toUpperCase()}
        </Text>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBarBackground}>
          <View 
            style={[
              styles.progressBarFill,
              { 
                width: calculateBarWidth(),
                backgroundColor: isDarkMode ? '#4CAF50' : '#2196F3'
              }
            ]} 
          />
        </View>
        <Text style={[
          styles.progressText,
          { color: isDarkMode ? '#fff' : '#333' }
        ]}>
          {completionRate}% selesai
        </Text>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Text style={[
            styles.statValue,
            { color: isDarkMode ? '#4CAF50' : '#2196F3' }
          ]}>
            {completedDays}/{totalDays}
          </Text>
          <Text style={[
            styles.statLabel,
            { color: isDarkMode ? '#aaa' : '#666' }
          ]}>
            Hari Aktif
          </Text>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Text style={[
            styles.statValue,
            { color: isDarkMode ? '#4CAF50' : '#2196F3' }
          ]}>
            {bestStreak}
          </Text>
          <Text style={[
            styles.statLabel,
            { color: isDarkMode ? '#aaa' : '#666' }
          ]}>
            Streak Terbaik
          </Text>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Text style={[
            styles.statValue,
            { color: isDarkMode ? '#4CAF50' : '#2196F3' }
          ]}>
            {completionRate}%
          </Text>
          <Text style={[
            styles.statLabel,
            { color: isDarkMode ? '#aaa' : '#666' }
          ]}>
            Konsistensi
          </Text>
        </View>
      </View>

      {/* Summary */}
      <Text style={[
        styles.summary,
        { color: isDarkMode ? '#aaa' : '#666' }
      ]}>
        Anda telah menyelesaikan {completedDays} dari {totalDays} hari di bulan ini.
        {completionRate >= 70 ? ' Kerja bagus! 💪' : ' Tetap semangat! ✨'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  trend: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressContainer: {
    marginBottom: 20,
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderTopColor: '#e0e0e0',
    borderBottomColor: '#e0e0e0',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e0e0e0',
  },
  summary: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});

export default MonthlyProgress;