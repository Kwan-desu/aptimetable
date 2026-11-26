const CACHE_KEY = 'apu_timetable_cache';
const CACHE_TIME_KEY = 'apu_timetable_cache_time';
const CACHE_EXPIRY_MS = 60 * 60 * 1000; // 1 hour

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

function readCachedTimetable(ignoreExpiry = false) {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;
    if (!ignoreExpiry) {
      const cachedTime = localStorage.getItem(CACHE_TIME_KEY);
      if (!cachedTime || Date.now() - Number(cachedTime) >= CACHE_EXPIRY_MS) {
        return null;
      }
    }
    const parsed = JSON.parse(cached);
    return Array.isArray(parsed) ? parsed : null;
  } catch (e) {
    console.warn('Cache read error, clearing corrupted cache:', e);
    try {
      localStorage.removeItem(CACHE_KEY);
      localStorage.removeItem(CACHE_TIME_KEY);
    } catch {
      // ignore storage errors
    }
    return null;
  }
}

export async function fetchWeeklyTimetable(forceRefresh = false) {
  if (!forceRefresh) {
    const cached = readCachedTimetable(false);
    if (cached) return cached;
  }

  const endpoints = [
    '/api/weektimetable',
    'https://s3-ap-southeast-1.amazonaws.com/open-ws/weektimetable'
  ];

  let rawData = null;
  let lastError = null;

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        cache: forceRefresh ? 'no-store' : 'default'
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json)) {
          rawData = json;
          break;
        }
      }
    } catch (err) {
      lastError = err;
    }
  }

  if (!rawData) {
    const fallbackCached = readCachedTimetable(true);
    if (fallbackCached) {
      return fallbackCached;
    }
    throw lastError || new Error('Failed to load timetable data from server');
  }

  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(rawData));
    localStorage.setItem(CACHE_TIME_KEY, String(Date.now()));
  } catch (e) {
    console.warn('Cache write quota exceeded', e);
  }

  return rawData;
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
