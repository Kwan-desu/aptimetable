const DB_NAME = 'aptimetable_offline_db';
const DB_VERSION = 1;
const STORE_NAME = 'cache';
const TIMETABLE_KEY = 'weekly_timetable';

const LEGACY_CACHE_KEY = 'apu_timetable_cache';
const LEGACY_CACHE_TIME_KEY = 'apu_timetable_cache_time';
const META_KEY = 'apu_timetable_cache_meta';

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

async function idbGet(key) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  });
}

async function idbPut(record) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  });
}

async function idbDelete(key) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(key);
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  });
}

function readLegacyLocalStorage() {
  try {
    const raw = localStorage.getItem(LEGACY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const updatedAt = Number(localStorage.getItem(LEGACY_CACHE_TIME_KEY)) || Date.now();
    return { data: parsed, updatedAt, recordCount: parsed.length };
  } catch {
    return null;
  }
}

export async function saveTimetableCache(data, updatedAt = Date.now()) {
  if (!Array.isArray(data)) return null;
  const record = {
    key: TIMETABLE_KEY,
    data,
    updatedAt,
    recordCount: data.length
  };

  try {
    await idbPut(record);
    // Free up localStorage space previously used by the large JSON blob
    try {
      localStorage.removeItem(LEGACY_CACHE_KEY);
      localStorage.removeItem(LEGACY_CACHE_TIME_KEY);
      localStorage.setItem(
        META_KEY,
        JSON.stringify({ updatedAt, recordCount: data.length })
      );
    } catch {
      // ignore localStorage errors
    }
    return { updatedAt, recordCount: data.length, storage: 'indexeddb' };
  } catch (err) {
    console.warn('IndexedDB write failed, attempting localStorage fallback:', err);
    try {
      localStorage.setItem(LEGACY_CACHE_KEY, JSON.stringify(data));
      localStorage.setItem(LEGACY_CACHE_TIME_KEY, String(updatedAt));
      localStorage.setItem(
        META_KEY,
        JSON.stringify({ updatedAt, recordCount: data.length })
      );
      return { updatedAt, recordCount: data.length, storage: 'localstorage' };
    } catch (lsErr) {
      console.warn('Fallback localStorage write failed:', lsErr);
      return null;
    }
  }
}

export async function loadTimetableCache() {
  try {
    const record = await idbGet(TIMETABLE_KEY);
    if (record && Array.isArray(record.data) && record.data.length > 0) {
      return {
        data: record.data,
        updatedAt: record.updatedAt || 0,
        recordCount: record.recordCount || record.data.length
      };
    }
  } catch (err) {
    console.warn('IndexedDB read failed, checking localStorage fallback:', err);
  }

  const legacy = readLegacyLocalStorage();
  if (legacy) {
    // Migrate legacy localStorage data into IndexedDB in the background
    saveTimetableCache(legacy.data, legacy.updatedAt).catch(() => {});
    return legacy;
  }

  return null;
}

export async function clearTimetableCache() {
  try {
    await idbDelete(TIMETABLE_KEY);
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(LEGACY_CACHE_KEY);
    localStorage.removeItem(LEGACY_CACHE_TIME_KEY);
    localStorage.removeItem(META_KEY);
  } catch {
    // ignore
  }
  try {
    if (typeof caches !== 'undefined') {
      await caches.delete('aptimetable-data-v2');
    }
  } catch {
    // ignore
  }
}

export function formatLastSynced(timestamp, now = Date.now()) {
  if (!timestamp) return 'Not synced yet';
  const diffMs = Math.max(0, now - timestamp);
  const diffMin = Math.floor(diffMs / 60_000);

  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;

  const date = new Date(timestamp);
  const current = new Date(now);
  const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  const isSameDay =
    date.getFullYear() === current.getFullYear() &&
    date.getMonth() === current.getMonth() &&
    date.getDate() === current.getDate();

  if (isSameDay) return `Today, ${timeStr}`;

  const yesterday = new Date(current);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  if (isYesterday) return `Yesterday, ${timeStr}`;

  const dateStr = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return `${dateStr}, ${timeStr}`;
}
