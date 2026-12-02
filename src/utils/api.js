import { loadTimetableCache, saveTimetableCache } from './offlineCache';

export const CACHE_EXPIRY_MS = 60 * 60 * 1000; // 1 hour
const FETCH_TIMEOUT_MS = 15_000;

export const DAYS_OF_WEEK = [
  { key: 'MON', label: 'Monday' },
  { key: 'TUE', label: 'Tuesday' },
  { key: 'WED', label: 'Wednesday' },
  { key: 'THU', label: 'Thursday' },
  { key: 'FRI', label: 'Friday' },
  { key: 'SAT', label: 'Saturday' },
  { key: 'SUN', label: 'Sunday' }
];

export function parseTimeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const trimmed = String(timeStr).trim();
  if (!trimmed.toUpperCase().includes('AM') && !trimmed.toUpperCase().includes('PM')) {
    const [h, m] = trimmed.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }
  const parts = trimmed.split(/\s+/);
  const rawTime = parts[0] || '';
  const modifier = (parts[1] || '').toUpperCase();
  let [hours, minutes] = rawTime.split(':').map(Number);
  hours = hours || 0;
  minutes = minutes || 0;
  if (modifier === 'PM' && hours < 12) hours += 12;
  if (modifier === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function formatLocalDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateLocal(dateInput) {
  if (dateInput instanceof Date) {
    return new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate());
  }
  if (typeof dateInput === 'string') {
    const match = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
  }
  const d = new Date(dateInput);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function getMondayOfWeek(date) {
  const d = parseDateLocal(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d;
}

export function getWeekKey(dateInput) {
  return formatLocalDateKey(getMondayOfWeek(dateInput));
}

export function getTodayInfo(now = new Date()) {
  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const rawDay = days[now.getDay()];
  const isWeekend = rawDay === 'SUN' || rawDay === 'SAT';
  return {
    rawDay,
    isWeekend,
    defaultSchoolDay: isWeekend ? 'MON' : rawDay,
    todaySchoolDay: isWeekend ? null : rawDay
  };
}

export function isCacheFresh(updatedAt) {
  return Boolean(updatedAt) && Date.now() - Number(updatedAt) < CACHE_EXPIRY_MS;
}

export async function getCachedWeeklyTimetable() {
  return loadTimetableCache();
}

async function fetchJsonWithTimeout(url, forceRefresh) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      cache: forceRefresh ? 'no-store' : 'default',
      signal: controller.signal
    });
    if (!res.ok) return null;
    const json = await res.json();
    return Array.isArray(json) ? json : null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchWeeklyTimetableWithMeta(forceRefresh = false) {
  const cached = await loadTimetableCache();

  if (!forceRefresh && cached && isCacheFresh(cached.updatedAt)) {
    return {
      data: cached.data,
      updatedAt: cached.updatedAt,
      fromCache: true,
      stale: false,
      offline: false
    };
  }

  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (isOffline) {
    if (cached) {
      return {
        data: cached.data,
        updatedAt: cached.updatedAt,
        fromCache: true,
        stale: !isCacheFresh(cached.updatedAt),
        offline: true
      };
    }
    throw new Error('You are offline and no saved timetable was found on this device.');
  }

  const endpoints = [
    '/api/weektimetable',
    'https://s3-ap-southeast-1.amazonaws.com/open-ws/weektimetable'
  ];

  let rawData = null;
  let lastError = null;

  for (const url of endpoints) {
    try {
      const json = await fetchJsonWithTimeout(url, forceRefresh);
      if (json) {
        rawData = json;
        break;
      }
    } catch (err) {
      lastError = err;
    }
  }

  if (!rawData) {
    if (cached) {
      return {
        data: cached.data,
        updatedAt: cached.updatedAt,
        fromCache: true,
        stale: true,
        offline: true
      };
    }
    throw lastError || new Error('Failed to load timetable data from server');
  }

  const updatedAt = Date.now();
  await saveTimetableCache(rawData, updatedAt);

  return {
    data: rawData,
    updatedAt,
    fromCache: false,
    stale: false,
    offline: false
  };
}

export async function fetchWeeklyTimetable(forceRefresh = false) {
  const result = await fetchWeeklyTimetableWithMeta(forceRefresh);
  return result.data;
}

export function extractIntakes(timetables) {
  if (!timetables || !Array.isArray(timetables)) return [];
  const set = new Set();
  timetables.forEach((item) => {
    if (item.INTAKE) {
      set.add(item.INTAKE.trim());
    }
  });
  return Array.from(set).sort();
}

export function extractGroupings(timetables, intake) {
  if (!timetables || !intake) return ['All'];
  const set = new Set(['All']);
  timetables.forEach((item) => {
    if (item.INTAKE === intake && item.GROUPING) {
      set.add(item.GROUPING.trim());
    }
  });
  return Array.from(set);
}

export function formatWeekLabel(mondayDate) {
  const friday = new Date(mondayDate);
  friday.setDate(friday.getDate() + 4);

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const startDay = mondayDate.getDate();
  const startMonth = months[mondayDate.getMonth()];
  const endDay = friday.getDate();
  const endMonth = months[friday.getMonth()];
  const year = friday.getFullYear();

  if (startMonth === endMonth) {
    return `${startDay}–${endDay} ${endMonth} ${year}`;
  }
  return `${startDay} ${startMonth} – ${endDay} ${endMonth} ${year}`;
}

export function extractAvailableWeeks(timetables) {
  if (!timetables || !Array.isArray(timetables)) return [];
  const weeksMap = new Map();

  timetables.forEach((item) => {
    if (!item.DATESTAMP_ISO) return;
    const mon = getMondayOfWeek(item.DATESTAMP_ISO);
    const key = formatLocalDateKey(mon);
    if (!weeksMap.has(key)) {
      weeksMap.set(key, {
        key,
        monday: mon,
        label: formatWeekLabel(mon)
      });
    }
  });

  return Array.from(weeksMap.values()).sort((a, b) => a.key.localeCompare(b.key));
}

export function getDefaultWeekKey(availableWeeks, now = new Date()) {
  if (!availableWeeks || availableWeeks.length === 0) return '';
  const currentKey = getWeekKey(now);
  const exact = availableWeeks.find((w) => w.key === currentKey);
  if (exact) return exact.key;
  const upcoming = availableWeeks.find((w) => w.key > currentKey);
  return (upcoming || availableWeeks[0]).key;
}

export function getClassStatus(cls, now = new Date()) {
  const start = new Date(cls.TIME_FROM_ISO);
  const end = new Date(cls.TIME_TO_ISO);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 'upcoming';
  }
  if (now >= start && now <= end) return 'ongoing';
  if (now > end) return 'past';
  return 'upcoming';
}

export function filterTimetable(timetables, intake, grouping = 'All', weekKey = null) {
  if (!timetables || !intake) return [];

  return timetables.filter((item) => {
    if (item.INTAKE !== intake) return false;

    if (grouping && grouping !== 'All') {
      if (item.GROUPING && item.GROUPING !== grouping) return false;
    }

    if (weekKey && item.DATESTAMP_ISO) {
      if (getWeekKey(item.DATESTAMP_ISO) !== weekKey) return false;
    }

    return true;
  });
}

export function sortClasses(classes, sortOption = 'time_asc') {
  const list = [...classes];

  switch (sortOption) {
    case 'time_desc':
      return list.sort((a, b) => (b.TIME_FROM_ISO || '').localeCompare(a.TIME_FROM_ISO || ''));
    case 'module_asc':
      return list.sort((a, b) => (a.MODULE_NAME || '').localeCompare(b.MODULE_NAME || ''));
    case 'room_asc':
      return list.sort((a, b) => (a.ROOM || '').localeCompare(b.ROOM || '', undefined, { numeric: true }));
    case 'time_asc':
    default:
      return list.sort((a, b) => (a.TIME_FROM_ISO || '').localeCompare(b.TIME_FROM_ISO || ''));
  }
}
