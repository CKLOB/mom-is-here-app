import { Platform } from 'react-native';

import './src/features/incoming-call/model/android-task';
import 'expo-router/entry';

if (Platform.OS === 'ios') {
  const { listenNativeCalls } = require('./src/features/incoming-call');
  const { startCheckInCall } = require('./src/features/ai-call');
  const { deviceCapabilities } = require('./src/features/phone-agent');
  listenNativeCalls((id) => startCheckInCall(id, deviceCapabilities()));
}
