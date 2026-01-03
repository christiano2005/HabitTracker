import { useMemo } from 'react';
import { useHabits } from '../contexts/HabitContext';
import { getCurrentWeekDates, getDateString } from '../utils/dateUtils';

// Hook 1: Overall progress
export const useOverallProgress = () => {
  const { habits } = useHabits();
  
  const { totalCompleted, completionRate, currentStreak } = useMemo(() => {
    if (!habits || habits.length === 0) {
      return { totalCompleted: 0, completionRate: 0, currentStreak: 0 };
    }

    const weekDates = getCurrentWeekDates();
    const weekDateStrings = weekDates.map(date => getDateString(date));
    
    let totalCompleted = 0;
    let totalPossible = 0;
    let longestStreak = 0;

    habits.forEach(habit => {
      const weeklyCompletions = habit.history?.filter(record => 
        weekDateStrings.includes(record.date)
      ).length || 0;
      
      totalCompleted += weeklyCompletions;
      totalPossible += habit.goalPerWeek || 1;

      if (habit.streak > longestStreak) {
        longestStreak = habit.streak || 0;
      }
    });

    const completionRate = totalPossible > 0 
      ? Math.round((totalCompleted / totalPossible) * 100) 
      : 0;

    return {
      totalCompleted,
      completionRate,
      currentStreak: longestStreak,
    };
  }, [habits]);

  return { totalCompleted, completionRate, currentStreak };
};

// Hook 2: Individual habit progress
export const useHabitProgress = (habitId) => {
  const { habits } = useHabits();
  
  return useMemo(() => {
    const habit = habits?.find(h => h.id === habitId);
    if (!habit) return { completionCount: 0, completionRate: 0, streak: 0 };

    const weekDates = getCurrentWeekDates();
    const weekDateStrings = weekDates.map(date => getDateString(date));
    
    const weeklyCompletions = habit.history?.filter(record => 
      weekDateStrings.includes(record.date)
    ).length || 0;

    const completionRate = Math.round((weeklyCompletions / (habit.goalPerWeek || 1)) * 100);

    return {
      completionCount: weeklyCompletions,
      completionRate,
      streak: habit.streak || 0,
      history: habit.history || [],
    };
  }, [habits, habitId]);
};

// Hook 3: Compatibility (named export)
export const useProgress = (habitId) => {
  const habitProgress = useHabitProgress(habitId);
  
  return {
    weeklyProgress: {
      completed: habitProgress.completionCount,
      total: 7,
      percentage: habitProgress.completionRate
    },
    monthlyProgress: {
      completed: 0,
      total: 30,
      percentage: 0
    },
    currentStreak: habitProgress.streak,
    longestStreak: habitProgress.streak,
    calendarData: []
  };
};

// Hook 4: Default export
const defaultExport = (habitId) => {
  return useProgress(habitId);
};

export default defaultExport;