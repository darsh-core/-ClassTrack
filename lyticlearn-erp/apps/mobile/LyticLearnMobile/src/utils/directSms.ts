import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

const { DirectSms } = NativeModules;

const PERIOD_TIME_FALLBACK: Record<number, string> = {
  1: '8:15 AM - 9:15 AM',
  2: '9:15 AM - 10:15 AM',
  3: '10:45 AM - 11:45 AM',
  4: '11:45 AM - 12:45 PM',
  5: '1:45 PM - 2:30 PM',
  6: '2:30 PM - 3:15 PM',
  7: '3:15 PM - 4:00 PM',
};

function formatSingleTime(timeStr?: string): string {
  if (!timeStr) return '';
  const parts = String(timeStr).trim().split(':');
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1] || '0', 10);
  if (Number.isNaN(h)) return String(timeStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatPeriodTime(
  periodNumber: number,
  startTime?: string,
  endTime?: string
): string {
  if (startTime && endTime) {
    return `${formatSingleTime(startTime)} - ${formatSingleTime(endTime)}`;
  }
  return PERIOD_TIME_FALLBACK[periodNumber] || `Period ${periodNumber}`;
}

export function buildAbsentSmsMessage(params: {
  studentName: string;
  admissionNumber?: string;
  dateDisplay: string;
  periodNumber: number;
  subjectName: string;
  timeDisplay: string;
}): string {
  const {
    studentName,
    admissionNumber,
    dateDisplay,
    periodNumber,
    subjectName,
    timeDisplay,
  } = params;

  const regSuffix = admissionNumber ? ` (${admissionNumber})` : '';
  return (
    `Dear Parent, this is to inform you that your ward ${studentName}${regSuffix} ` +
    `was marked ABSENT on ${dateDisplay} for Period ${periodNumber} - ${subjectName} ` +
    `(${timeDisplay}). - Sri Krishna College of Technology`
  );
}

export async function ensureSmsPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const already = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.SEND_SMS
  );
  if (already) return true;

  const status = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.SEND_SMS,
    {
      title: 'SMS Permission Required',
      message:
        "Lytic's AMS needs permission to send absent notification SMS directly to parents without leaving the app.",
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    }
  );
  return status === PermissionsAndroid.RESULTS.GRANTED;
}

export async function sendDirectSms(
  phoneNumber: string,
  message: string
): Promise<{ success: boolean; phoneNumber: string; parts: number }> {
  if (Platform.OS !== 'android') {
    throw new Error('Direct background SMS is supported on Android devices.');
  }
  if (!DirectSms || typeof DirectSms.sendDirectSms !== 'function') {
    throw new Error(
      'DirectSms native module is unavailable. Please rebuild and install the Android app.'
    );
  }
  return DirectSms.sendDirectSms(phoneNumber, message);
}
