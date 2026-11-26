import { parseTimeToMinutes, getWeekKey } from './api.js';

export const LAB_CLOSE_MINUTES = 19 * 60; // 19:00

export function isLabRoom(room) {
  if (!room) return false;
  return room.toUpperCase().includes('LAB');
}

function tokenizeRoomText(text) {
  return String(text || '')
    .toLowerCase()
    .match(/[a-z]+|\d+/g) || [];
}

function normalizeToken(token) {
  return /^\d+$/.test(token) ? String(Number(token)) : token;
}

/**
 * Flexible room search that matches shorthand like "b 8 9", "b89", "b-8-9", or "aud 1"
 * against formatted campus room names like "B-08-09" or "Auditorium 1".
 */
export function matchesRoomQuery(room, query) {
  if (!room || !query) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;

  const r = room.toLowerCase();
  if (r.includes(q)) return true;

  const roomTokens = tokenizeRoomText(r);
  const queryTokens = tokenizeRoomText(q);
  if (queryTokens.length === 0) return false;

  const roomRawCompact = roomTokens.join('');
  const queryRawCompact = queryTokens.join('');
  if (roomRawCompact.includes(queryRawCompact)) return true;

  const roomNormTokens = roomTokens.map(normalizeToken);
  const queryNormTokens = queryTokens.map(normalizeToken);
  const roomNormCompact = roomNormTokens.join('');
  const queryNormCompact = queryNormTokens.join('');
  if (roomNormCompact.includes(queryNormCompact)) return true;

  // Ordered token match (e.g. "aud 1" -> "Auditorium 1", "b 8 9" -> "B-08-09")
  let roomIdx = 0;
  for (const qt of queryNormTokens) {
    const isNum = /^\d+$/.test(qt);
    let matched = false;
    while (roomIdx < roomNormTokens.length) {
      const rt = roomNormTokens[roomIdx];
      roomIdx += 1;
      if (isNum ? rt === qt : rt.startsWith(qt)) {
        matched = true;
        break;
      }
    }
    if (!matched) return false;
  }
  return true;
}

export function getRoomCategory(room) {
  if (!room) return 'classroom';
  const upper = room.toUpperCase();
  if (upper.includes('AUDITORIUM') || upper.includes('AUD ')) return 'auditorium';
  if (
    upper.includes('LAB') ||
    upper.includes('WORKSHOP') ||
    upper.includes('STUDIO') ||
    upper.includes('SUITE')
  ) {
    return 'laboratory';
  }
  return 'classroom';
}

/**
 * Evaluate all physical campus classrooms for a given day, time window, and optional week.
 */
export function findClassrooms(
  timetables,
  day,
  fromTime24,
  toTime24,
  category = 'all',
  searchQuery = '',
  statusFilter = 'all',
  sortBy = 'room_asc',
  weekKey = null
) {
  if (!timetables || !Array.isArray(timetables)) return [];

  const startMins = parseTimeToMinutes(fromTime24);
  const rawEndMins = parseTimeToMinutes(toTime24);
  const endMins = rawEndMins > startMins ? rawEndMins : Math.min(24 * 60, startMins + 30);

  const allRooms = new Set();
  const roomScheduleMap = new Map();
  const roomSeenClassKey = new Map();

  timetables.forEach((item) => {
    const room = item.ROOM;
    if (!room) return;
    const upperRoom = room.toUpperCase();
    if (upperRoom.includes('ONLINE') || upperRoom.includes('ONL')) return;

    allRooms.add(room);

    if (item.DAY !== day) return;
    if (weekKey && item.DATESTAMP_ISO && getWeekKey(item.DATESTAMP_ISO) !== weekKey) return;

    if (!roomScheduleMap.has(room)) {
      roomScheduleMap.set(room, []);
      roomSeenClassKey.set(room, new Set());
    }
    const dedupKey = `${item.TIME_FROM_ISO || item.TIME_FROM}_${item.TIME_TO_ISO || item.TIME_TO}_${item.MODID || ''}_${item.INTAKE || ''}`;
    if (!roomSeenClassKey.get(room).has(dedupKey)) {
      roomSeenClassKey.get(room).add(dedupKey);
      roomScheduleMap.get(room).push(item);
    }
  });

  const evaluatedRooms = [];

  allRooms.forEach((room) => {
    const roomCategory = getRoomCategory(room);

    if (category !== 'all' && roomCategory !== category) {
      return;
    }

    const classesToday = roomScheduleMap.get(room) || [];
    const sortedClassesToday = [...classesToday].sort(
      (a, b) => parseTimeToMinutes(a.TIME_FROM) - parseTimeToMinutes(b.TIME_FROM)
    );

    let isOccupied = false;
    let occupancyType = 'free'; // 'free' | 'upcoming' | 'in_session' | 'closed'
    let currentClass = null;

    if (isLabRoom(room) && startMins >= LAB_CLOSE_MINUTES) {
      isOccupied = true;
      occupancyType = 'closed';
      currentClass = {
        MODULE_NAME: 'Lab closed after 19:00',
        TIME_FROM: '19:00',
        TIME_TO: '23:59',
        NAME: 'Campus facility hours',
        INTAKE: 'CLOSED'
      };
    }

    if (!isOccupied) {
      // First check if a class is actively running at the start of the window
      for (const cls of sortedClassesToday) {
        const classStart = parseTimeToMinutes(cls.TIME_FROM);
        const classEnd = parseTimeToMinutes(cls.TIME_TO);
        if (classStart <= startMins && startMins < classEnd) {
          isOccupied = true;
          occupancyType = 'in_session';
          currentClass = cls;
          break;
        }
      }
    }

    if (!isOccupied) {
      // Otherwise check if a class starts later inside the selected window
      for (const cls of sortedClassesToday) {
        const classStart = parseTimeToMinutes(cls.TIME_FROM);
        const classEnd = parseTimeToMinutes(cls.TIME_TO);
        if (startMins < classStart && classStart < endMins && startMins < classEnd) {
          isOccupied = true;
          occupancyType = 'upcoming';
          currentClass = cls;
          break;
        }
      }
    }

    if (!isOccupied && isLabRoom(room) && endMins > LAB_CLOSE_MINUTES) {
      isOccupied = true;
      occupancyType = 'upcoming';
      currentClass = {
        MODULE_NAME: 'Lab closes at 19:00',
        TIME_FROM: '19:00',
        TIME_TO: '23:59',
        NAME: 'Campus facility hours',
        INTAKE: 'CLOSING'
      };
    }

    const referenceEnd =
      isOccupied && currentClass && currentClass.TIME_TO
        ? parseTimeToMinutes(currentClass.TIME_TO)
        : endMins;

    const upcoming = sortedClassesToday
      .map((c) => ({
        ...c,
        startMins: parseTimeToMinutes(c.TIME_FROM),
        endMins: parseTimeToMinutes(c.TIME_TO)
      }))
      .filter((c) => c.startMins >= referenceEnd)
      .sort((a, b) => a.startMins - b.startMins);

    const nextClass = upcoming.length > 0 ? upcoming[0] : null;

    let freeDurationMins = 0;
    if (!isOccupied) {
      const dayCloseMins = isLabRoom(room) ? LAB_CLOSE_MINUTES : 24 * 60;
      const freeUntilMins = nextClass ? Math.min(nextClass.startMins, dayCloseMins) : dayCloseMins;
      freeDurationMins = Math.max(0, freeUntilMins - startMins);
    } else if (occupancyType === 'upcoming' && currentClass && currentClass.TIME_FROM) {
      freeDurationMins = Math.max(0, parseTimeToMinutes(currentClass.TIME_FROM) - startMins);
    }

    const roomStatus = isOccupied ? 'occupied' : 'free';

    if (statusFilter !== 'all' && roomStatus !== statusFilter) {
      return;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const matchRoom = matchesRoomQuery(room, q);
      const matchCurrentClass =
        currentClass &&
        ((currentClass.MODULE_NAME || '').toLowerCase().includes(q) ||
          (currentClass.NAME || '').toLowerCase().includes(q) ||
          (currentClass.INTAKE || '').toLowerCase().includes(q) ||
          (currentClass.MODID || '').toLowerCase().includes(q));
      const matchAnyClassToday = sortedClassesToday.some(
        (c) =>
          (c.MODULE_NAME || '').toLowerCase().includes(q) ||
          (c.NAME || '').toLowerCase().includes(q) ||
          (c.INTAKE || '').toLowerCase().includes(q) ||
          (c.MODID || '').toLowerCase().includes(q)
      );

      if (!matchRoom && !matchCurrentClass && !matchAnyClassToday) {
        return;
      }
    }

    evaluatedRooms.push({
      room,
      category: roomCategory,
      status: roomStatus,
      occupancyType,
      isOccupied,
      currentClass,
      nextClass,
      freeDurationMins,
      totalClassesToday: sortedClassesToday.length,
      scheduleToday: sortedClassesToday
    });
  });

  return evaluatedRooms.sort((a, b) => {
    if (sortBy === 'longest_free') {
      if (a.status !== b.status) return a.status === 'free' ? -1 : 1;
      return b.freeDurationMins - a.freeDurationMins;
    }
    if (sortBy === 'occupied_first') {
      if (a.status !== b.status) return a.status === 'occupied' ? -1 : 1;
      return a.room.localeCompare(b.room, undefined, { numeric: true });
    }
    if (sortBy === 'room_desc') {
      return b.room.localeCompare(a.room, undefined, { numeric: true });
    }
    if (sortBy === 'category') {
      const catOrder = { classroom: 1, auditorium: 2, laboratory: 3 };
      const diff = (catOrder[a.category] || 9) - (catOrder[b.category] || 9);
      if (diff !== 0) return diff;
      return a.room.localeCompare(b.room, undefined, { numeric: true });
    }
    return a.room.localeCompare(b.room, undefined, { numeric: true });
  });
}
