// components/EmptyState.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const EmptyState = ({ isDarkMode }) => {
  return (
    <View style={[
      styles.container,
      { backgroundColor: isDarkMode ? '#2a2a2a' : '#fff' }
    ]}>
      <Text style={[
        styles.emoji,
        { color: isDarkMode ? '#fff' : '#333' }
      ]}>
        📊
      </Text>
      <Text style={[
        styles.title,
        { color: isDarkMode ? '#fff' : '#333' }
      ]}>
        Belum Ada Habit
      </Text>
      <Text style={[
        styles.description,
        { color: isDarkMode ? '#aaa' : '#666' }
      ]}>
        Tambahkan habit pertama Anda untuk memulai tracking progress!
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    marginTop: 20,
  },
  emoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
});

export default EmptyState; // PASTIKAN ADA INI