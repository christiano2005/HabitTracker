import { useState, useEffect } from 'react';
import notificationSimulator from '../utils/NotificationSimulator';

export const useNotificationSimulator = () => {
  const [reminders, setReminders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load reminders saat pertama
  useEffect(() => {
    loadReminders();
    
    // Cleanup saat unmount
    return () => {
      // notificationSimulator.stop(); // Opsional
    };
  }, []);

  const loadReminders = () => {
    const loadedReminders = notificationSimulator.getAllReminders();
    setReminders(loadedReminders);
  };

  const scheduleReminder = async (habit) => {
    setIsLoading(true);
    const result = await notificationSimulator.scheduleReminder(habit);
    if (result.success) {
      loadReminders();
    }
    setIsLoading(false);
    return result;
  };

  const cancelReminder = async (habitId) => {
    const success = await notificationSimulator.cancelForHabit(habitId);
    if (success) {
      loadReminders();
    }
    return success;
  };

  const cancelAllReminders = async () => {
    const success = await notificationSimulator.cancelAll();
    if (success) {
      setReminders([]);
    }
    return success;
  };

  const testNotification = () => {
    return notificationSimulator.test();
  };

  const manualCheck = () => {
    return notificationSimulator.manualCheck();
  };

  const getReminderStatus = (habitId) => {
    const reminder = reminders.find(r => r.habitId === habitId);
    return reminder ? {
      scheduled: true,
      time: reminder.time,
      lastTriggered: reminder.lastTriggered
    } : { scheduled: false };
  };

  return {
    // State
    reminders,
    isLoading,
    
    // Functions
    scheduleReminder,
    cancelReminder,
    cancelAllReminders,
    testNotification,
    manualCheck,
    getReminderStatus,
    loadReminders,
  };
};