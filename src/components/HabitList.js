import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import HabitItem from './HabitItem';

const HabitList = ({ habits, onEditHabit, onDeleteHabit, isDarkMode }) => {
  if (habits.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={[styles.emptyText, { color: isDarkMode ? '#aaa' : '#666' }]}>
          Belum ada habit. Tambahkan habit baru untuk memulai!
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={habits}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <HabitItem
          habit={item}
          onEdit={() => onEditHabit(item)}
          onDelete={() => onDeleteHabit(item.id)}
          isDarkMode={isDarkMode}
        />
      )}
      contentContainerStyle={styles.listContainer}
      showsVerticalScrollIndicator={false}
    />
  );
};

const styles = StyleSheet.create({
  listContainer: {
    paddingBottom: 100,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
});

export default HabitList;