'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('./schedule.js');

const cue = (id, start, duration, fields = {}) => ({
  id, title: 'Opening ' + id, start, duration, crew: 'Hosts', area: 'Stage',
  approval: 'none', client: false, note: 'Crew only', done: false, ...fields
});
const event = (...cues) => ({version: 1, name: 'Festival', date: '2028-02-29', venue: 'Hall', cues});

test('strict time input and day labels preserve midnight', () => {
  assert.equal(R.toMinutes('00:00'), 0);
  assert.equal(R.toMinutes('23:59'), 1439);
  assert.equal(R.when(1440), '00:00 +1d');
  assert.equal(R.when(2880), '00:00 +2d');
  for (const value of ['09', '9:5', '24:00', '10:60', '00:01:00', 0]) {
    assert.throws(() => R.toMinutes(value));
  }
});

test('date rollover works across leap days and year boundaries', () => {
  assert.equal(R.dateAt('2028-02-28', 1440), '2028-02-29');
  assert.equal(R.dateAt('2028-02-29', 1440), '2028-03-01');
  assert.equal(R.dateAt('2026-12-31', 2880), '2027-01-02');
  assert.throws(() => R.dateAt('2026-02-29'));
});

test('touching intervals are valid and blank resources never match', () => {
  assert.deepEqual(R.clashes([cue('a', 5, 5), cue('b', 10, 5)]), []);
  const blank = {crew: '  ', area: ''};
  assert.deepEqual(R.clashes([cue('a', 0, 10, blank), cue('b', 0, 10, blank)]), []);
});

test('a room and crew conflict counts once with exact nested overlap', () => {
  const a = cue('a', 30, 60, {crew: ' AV  Team ', area: 'Hall A'});
  const b = cue('b', 45, 10, {crew: 'av team', area: 'hall a'});
  assert.deepEqual(R.clashes([b, a]), [{a, b, overlap: 10, fields: ['area', 'crew']}]);
});

test('an overlap can use the same crew across different rooms', () => {
  const a = cue('a', 1430, 35, {area: 'Hall A', crew: 'AV'});
  const b = cue('b', 1445, 40, {area: 'Hall B', crew: 'av'});
  assert.deepEqual(R.clashes([a, b]), [{a, b, overlap: 20, fields: ['crew']}]);
  assert.equal(R.nextFree([b, a], b), 1465);
});

test('unrelated simultaneous events can remain in parallel', () => {
  const a = cue('a', 180, 40, {area: 'Hall A', crew: 'AV'});
  const b = cue('b', 185, 30, {area: 'AV', crew: 'Hall A'});
  assert.equal(R.clashes([a, b]).length, 0);
  assert.equal(R.nextFree([a, b], b), 185);
});

test('the next available slot accounts for alternating crew and room bookings', () => {
  const target = cue('target', 10, 15);
  const list = [cue('b', 30, 12, {crew: 'Photo'}), target,
    cue('c', 43, 8, {area: 'Foyer'}), cue('a', 0, 20), cue('d', 66, 8)];
  const original = structuredClone(list);
  assert.equal(R.nextFree(list, target), 51);
  assert.deepEqual(list, original);
});

test('an exact fit at the end of day two is valid, but a later finish is rejected', () => {
  const target = cue('a', 2865, 15);
  assert.equal(R.validate(event(target)).cues.length, 1);
  assert.equal(R.nextFree([target, cue('b', 2864, 3)], target), null);
  assert.throws(() => R.validate(event({...target, duration: 16})));
});

test('sample stage conflict moves the rehearsal without moving the sound check', () => {
  const sound = cue('sound', 900, 45, {crew: 'AV'});
  const rehearsal = cue('rehearsal', 930, 30);
  assert.equal(R.clashes([sound, rehearsal])[0].overlap, 15);
  assert.equal(R.when(R.nextFree([sound, rehearsal], rehearsal)), '15:45');
  assert.equal(sound.start, 900);
});

test('matches an exhaustive minute-by-minute search on 100 repeatable schedules', () => {
  let seed = 28;
  const pick = n => (seed = (seed * 16807) % 2147483647) % n;
  for (let run = 0; run < 100; run++) {
    const list = Array.from({length: 12}, (_, i) => cue('c' + i, pick(150), 1 + pick(40),
      {area: 'A' + pick(3), crew: 'T' + pick(3)}));
    const target = list[0];
    let t = target.start;
    while (list.slice(1).some(c => (c.crew === target.crew || c.area === target.area) &&
      t < R.end(c) && t + target.duration > c.start)) t++;
    assert.equal(R.nextFree(list, target), t);
  }
});

test('changing an approved cue reopens only relevant approvals', () => {
  const a = cue('a', 10, 15, {approval: 'approved'});
  for (const field of [{start: 20}, {duration: 20}, {area: 'Lawn'}, {title: 'Music'}, {client: true}]) {
    assert.equal(R.revise(a, {...a, ...field}).approval, 'pending');
  }
  assert.equal(R.revise(a, {...a, note: 'Recheck lights', done: true}).approval, 'approved');
  assert.equal(R.revise(a, {...a, approval: 'none'}).approval, 'none');
});

test('client agenda uses an allowlist even when a backup has extra internal fields', () => {
  const sheet = event(cue('1', 60, 20, {client: true, extra: 'internal', approval: 'pending'}),
    cue('2', 120, 20, {title: 'Internal debrief'}));
  assert.deepEqual(R.clientAgenda(sheet), {
    name: 'Festival', date: '2028-02-29', venue: 'Hall',
    cues: [{start: 60, duration: 20, title: 'Opening 1', area: 'Stage'}]
  });
});

test('crew CSV quotes commas, newlines and quotes, and labels overnight end dates', () => {
  const csv = R.crewCSV(event(cue('a', 1430, 40, {title: 'Lights, "go"', note: 'A\nB'})));
  assert.ok(csv.includes('"2028-02-29","23:50","2028-03-01","00:30"'));
  assert.ok(csv.includes('"Lights, ""go"""'));
  assert.ok(csv.endsWith('"A\nB"\r\n'));
});

test('spreadsheet formula prefixes in user text are neutralized', () => {
  for (const value of ['=1+1', '+100', '-123', '@SUM(A1)', '   =3', '\t5', '＝2', '\u200b@x']) {
    const csv = R.crewCSV(event(cue('a', 10, 3, {title: value})));
    assert.ok(csv.includes('"\'' + value + '"'));
  }
});

test('JSON normalization is stable and does not mutate the original', () => {
  const doc = event(cue('b', 100, 1), cue('a', 20, 1, {title: '  ഗാനമേള  '}));
  const sheet = R.validate({...doc, token: 'discard'});
  assert.equal(sheet.cues[0].title, 'ഗാനമേള');
  assert.equal(doc.cues[0].id, 'b');
  assert.ok(!('token' in sheet));
  assert.deepEqual(R.validate(JSON.parse(JSON.stringify(sheet))), sheet);
});

test('invalid or ambiguous backups are rejected', () => {
  const a = cue('a', 0, 1);
  const invalid = [null, {}, {...event(), name: ' '}, {...event(), version: 2},
    {...event(), date: '2025-02-29'}, event(a, a), event(null),
    event(...Array.from({length: R.LIMIT + 1}, (_, i) => ({...a, id: 'x' + i})))];
  for (const field of [{duration: 0}, {duration: 1441}, {start: -1}, {start: 0.1}, {title: ''},
    {id: '" unsafe'}, {client: 'yes'}, {done: 1}, {approval: 'yes'}, {note: 'x'.repeat(401)}]) {
    invalid.push(event({...a, ...field}));
  }
  for (const doc of invalid) assert.throws(() => R.validate(doc));
});
