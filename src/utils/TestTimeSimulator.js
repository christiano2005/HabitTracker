// src/utils/TestTimeSimulator.js
export class TestTimeSimulator {
  static simulateTime(minutesToAdd = 0) {
    const now = new Date();
    const simulatedTime = new Date(now.getTime() + minutesToAdd * 60000);
    
    const hour = simulatedTime.getHours().toString().padStart(2, '0');
    const minute = simulatedTime.getMinutes().toString().padStart(2, '0');
    
    return {
      timeString: `${hour}:${minute}`,
      simulatedTime,
      originalTime: now,
    };
  }
  
  static async testReminder(hour, minute) {
    // Simulasikan waktu tertentu untuk testing
    const testTime = new Date();
    testTime.setHours(hour);
    testTime.setMinutes(minute);
    testTime.setSeconds(0);
    
    console.log(`🧪 Testing reminder at ${hour}:${minute}`);
    console.log(`   Current time: ${new Date().toLocaleTimeString()}`);
    console.log(`   Test time: ${testTime.toLocaleTimeString()}`);
    
    return {
      testTime: testTime.toLocaleTimeString(),
      formattedTime: `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`,
    };
  }
}