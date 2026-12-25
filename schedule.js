/* The scheduling engine has no dependency on a browser, a database or a time zone. */
const RunSheet = (() => {
  'use strict';

  const DAY = 1440;
  const LIMIT = 300;
  const VERSION = 1;
  const maxBytes = 1024 * 1024;
  const approvals = ['none', 'pending', 'approved'];

  function check(condition, message) {
    if (!condition) throw new Error(message);
  }

  function field(value, label, max, required = false) {
    check(typeof value === 'string' && value.length <= max &&
      !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value),
      label + ' must be text up to ' + max + ' characters.');
    check(!required || value.trim(), label + ' is required.');
    return value.trim();
  }

  function singleLine(value, label, max, required = false) {
    return field(value, label, max, required).replace(/[\r\n\t]+/gu, ' ');
  }

  function toMinutes(clock) {
    check(typeof clock === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(clock), 'Enter a valid time.');
    return Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
  }

  const pad = number => String(number).padStart(2, '0');
  const clock = minutes => pad(Math.floor(minutes / 60) % 24) + ':' + pad(minutes % 60);
  const when = minutes => clock(minutes) + (minutes >= DAY ? ' +' + Math.floor(minutes / DAY) + 'd' : '');
  const end = cue => cue.start + cue.duration;
  const order = (a, b) => a.start - b.start;

  // Dates are calendar labels. Using UTC here preserves the venue date on every device.
  function dateAt(date, minutes = 0) {
    const value = new Date(date + 'T00:00:00Z');
    check(/^\d{4}-\d{2}-\d{2}$/.test(date) && date >= '0001-01-01' && date <= '9999-12-29' &&
      Number.isFinite(+value) && value.toISOString().slice(0, 10) === date, 'Enter a real event date.');
    value.setUTCDate(value.getUTCDate() + Math.floor(minutes / DAY));
    return value.toISOString().slice(0, 10);
  }

  // Copy only the supported schema. Never trust fields from a file or localStorage.
  function validate(input) {
    check(input && input.version === VERSION, 'This file is not a version 1 EVENTR run sheet.');
    check(typeof input.date === 'string', 'Missing event date.');
    const sheet = {
      version: VERSION,
      name: singleLine(input.name, 'Event name', 80, true),
      date: dateAt(input.date),
      venue: singleLine(input.venue, 'Venue', 80),
      cues: []
    };
    check(Array.isArray(input.cues) && input.cues.length <= LIMIT, 'A run sheet can have up to ' + LIMIT + ' cues.');
    const ids = new Set();
    for (const cue of input.cues) {
      check(cue && typeof cue.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(cue.id) && !ids.has(cue.id),
        'Each cue needs a unique ID.');
      ids.add(cue.id);
      check(Number.isInteger(cue.start) && cue.start >= 0 && cue.start < 2 * DAY &&
        Number.isInteger(cue.duration) && cue.duration >= 1 && cue.duration <= DAY && end(cue) <= 2 * DAY,
        'Each cue must last 1–1,440 minutes and fit within the two-day schedule.');
      check(approvals.includes(cue.approval) && typeof cue.done === 'boolean' && typeof cue.client === 'boolean',
        'A cue has an invalid approval, visibility or completion state.');
      sheet.cues.push({
        id: cue.id, title: singleLine(cue.title, 'Cue name', 90, true),
        start: cue.start, duration: cue.duration,
        area: singleLine(cue.area, 'Location', 48),
        crew: singleLine(cue.crew, 'Crew', 48),
        approval: cue.approval, client: cue.client, done: cue.done,
        note: field(cue.note, 'Production note', 400)
      });
    }
    sheet.cues.sort(order);
    return sheet;
  }

  const key = text => text.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu, ' ');
  function shared(a, b) {
    return ['area', 'crew'].filter(field => key(a[field]) && key(a[field]) === key(b[field]));
  }

  // Half-open intervals let one team hand off a room exactly when another starts.
  function clashes(cues) {
    const sorted = [...cues].sort(order);
    const conflicts = [];
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      for (let j = i + 1; j < sorted.length && sorted[j].start < end(a); j++) {
        const b = sorted[j];
        const fields = shared(a, b);
        if (fields.length) conflicts.push({a, b, fields, overlap: Math.min(end(a), end(b)) - b.start});
      }
    }
    return conflicts;
  }

  function nextFree(cues, target) {
    let start = target.start;
    // With blockers sorted, moving to the end of a clash can never re-enter it.
    for (const other of [...cues].sort(order)) {
      if (other.id === target.id || !shared(other, target).length) continue;
      if (other.start >= start + target.duration) break;
      start = Math.max(start, end(other));
    }
    return start + target.duration <= 2 * DAY ? start : null;
  }

  // An approved public plan must be checked again when client-facing details change.
  function revise(previous, next) {
    const changed = ['start', 'duration', 'title', 'area', 'client'].some(k => previous[k] !== next[k]);
    return changed && previous.approval === 'approved' && next.approval === 'approved'
      ? {...next, approval: 'pending'} : next;
  }

  function clientAgenda(sheet) {
    return {
      name: sheet.name, date: sheet.date, venue: sheet.venue,
      cues: sheet.cues.filter(c => c.client).map(({start, duration, title, area}) =>
        ({start, duration, title, area}))
    };
  }

  function csvCell(value) {
    let text = String(value);
    // Quoting protects commas and line breaks. Prefix formula-like values separately.
    if (/^[\s\p{Cf}]*[=+@\-＝＋＠－]/u.test(text) || /^[\t\r\n]/u.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function crewCSV(sheet) {
    const rows = [['Event', 'Venue', 'Start date', 'Start', 'End date', 'End', 'Minutes',
      'Cue', 'Location', 'Crew', 'Client approval', 'Client agenda', 'Done', 'Production notes']];
    for (const c of sheet.cues) {
      rows.push([sheet.name, sheet.venue, dateAt(sheet.date, c.start), clock(c.start),
        dateAt(sheet.date, end(c)), clock(end(c)), c.duration, c.title, c.area, c.crew,
        c.approval, c.client ? 'Yes' : 'No', c.done ? 'Yes' : 'No', c.note]);
    }
    return rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
  }

  return {DAY, LIMIT, VERSION, maxBytes, validate, toMinutes, clock, when, end, dateAt,
    clashes, nextFree, revise, clientAgenda, crewCSV};
})();

if (typeof module !== 'undefined') module.exports = RunSheet;
