import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

const CATEGORIES = [
  { id: 'health', name: 'Kesehatan', icon: '🏃‍♂️', color: '#4CAF50' },
  { id: 'study', name: 'Belajar', icon: '📚', color: '#2196F3' },
  { id: 'work', name: 'Pekerjaan', icon: '💼', color: '#FF9800' },
  { id: 'personal', name: 'Personal', icon: '🌟', color: '#9C27B0' },
  { id: 'social', name: 'Sosial', icon: '👥', color: '#3F51B5' },
  { id: 'finance', name: 'Keuangan', icon: '💰', color: '#4CAF50' },
];

const HabitCategory = ({ selectedCategory, onSelect, isDarkMode }) => {
  return (
    <View style={styles.container}>
      <Text style={[
        styles.title,
        { color: isDarkMode ? '#fff' : '#333' }
      ]}>
        Kategori
      </Text>
      <View style={styles.categoriesContainer}>
        {CATEGORIES.map(category => (
          <TouchableOpacity
            key={category.id}
            style={[
              styles.categoryButton,
              {
                backgroundColor: selectedCategory === category.id 
                  ? category.color 
                  : isDarkMode ? '#3a3a3a' : '#f0f0f0',
                borderColor: category.color,
              }
            ]}
            onPress={() => onSelect(category.id)}
          >
            <Text style={styles.categoryIcon}>{category.icon}</Text>
            <Text style={[
              styles.categoryName,
              { 
                color: selectedCategory === category.id 
                  ? '#fff' 
                  : isDarkMode ? '#fff' : '#333' 
              }
            ]}>
              {category.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    minWidth: 120,
  },
  categoryIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default HabitCategory;