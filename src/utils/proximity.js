import { parseTimeToMinutes, getWeekKey } from './api.js';
import { isLabRoom, LAB_CLOSE_MINUTES } from './classroom.js';

export function parseRoomLocation(room) {
  if (!room) return { building: '', floor: '' };
  const cleaned = room.trim().toUpperCase();
  const match = cleaned.match(/([A-Z])-(\d+)-\d+/);
  if (match) {
    return { building: match[1], floor: match[2] };
  }
  return { building: cleaned.slice(0, 3), floor: '' };
}

export function proximityScore(fromRoom, toRoom) {
  const a = parseRoomLocation(fromRoom);
  const b = parseRoomLocation(toRoom);
  if (a.building && b.building && a.building === b.building && a.floor === b.floor) {
    return 0;
  }
  if (a.building && b.building && a.building === b.building) {
    return 1;
  }
  return 2;
}

export function proximityLabel(score) {
  switch (score) {
    case 0:
      return 'Same floor';
    case 1:
      return 'Same building';
    default:
      return 'Nearby';
  }
}

/**
 * Find free rooms between `currentEndMins` and `nextStartMins` on `day`
 * (scoped to `weekKey` when provided) and rank by proximity to `previousRoom`.
 */
export function findNearbyFreeRooms(
  allClasses,
  day,
  currentEndMins,
  nextStartMins,
  previousRoom,
  weekKey = null
) {
  if (!allClasses || !Array.isArray(allClasses)) return [];

  const roomScheduleMap = new Map();
  const allRooms = new Set();

  allClasses.forEach((item) => {
    const room = item.ROOM;
    if (!room) return;
    const upperRoom = room.toUpperCase();
    if (upperRoom.includes('ONLINE') || upperRoom.includes('ONL')) return;

    allRooms.add(room);
    if (item.DAY !== day) return;
    if (weekKey && item.DATESTAMP_ISO && getWeekKey(item.DATESTAMP_ISO) !== weekKey) return;

    if (!roomScheduleMap.has(room)) roomScheduleMap.set(room, []);
    roomScheduleMap.get(room).push(item);
  });

  const freeRooms = [];

  allRooms.forEach((room) => {
    if (isLabRoom(room) && (currentEndMins >= LAB_CLOSE_MINUTES || nextStartMins > LAB_CLOSE_MINUTES)) {
      return;
    }

    const schedule = roomScheduleMap.get(room) || [];
    let isOccupied = false;

    for (const cls of schedule) {
      const cStart = parseTimeToMinutes(cls.TIME_FROM);
      const cEnd = parseTimeToMinutes(cls.TIME_TO);
      if (currentEndMins < cEnd && nextStartMins > cStart) {
        isOccupied = true;
        break;
      }
    }

    if (!isOccupied) {
      const score = proximityScore(previousRoom, room);
      const upcoming = schedule
        .filter((c) => parseTimeToMinutes(c.TIME_FROM) >= currentEndMins)
        .sort((a, b) => parseTimeToMinutes(a.TIME_FROM) - parseTimeToMinutes(b.TIME_FROM));

      const dayCloseMins = isLabRoom(room) ? LAB_CLOSE_MINUTES : 24 * 60;
      const freeUntil = upcoming.length > 0 ? Math.min(parseTimeToMinutes(upcoming[0].TIME_FROM), dayCloseMins) : dayCloseMins;
      const freeMinutes = Math.max(0, freeUntil - currentEndMins);

      freeRooms.push({
        room,
        score,
        label: proximityLabel(score),
        freeMinutes
      });
    }
  });

  return freeRooms
    .sort((a, b) => a.score - b.score || b.freeMinutes - a.freeMinutes)
    .slice(0, 5);
}
