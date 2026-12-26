(() => {
  'use strict';
  const R = RunSheet;
  const $ = id => document.getElementById(id);
  const set = (id, value) => { $(id).textContent = value; };
  const escape = value => String(value).replace(/[&<>"']/g, ch =>
    ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));
  const paths = {
    plus: 'M5 12h14M12 5v14',
    up: 'M12 16V3m-5 5 5-5 5 5M4 14v5q0 2 2 2h12q2 0 2-2v-5',
    down: 'M12 3v13m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
    folder: 'M3 19V5q0-1 1-1h6l2 3h7q1 0 1 1v2M3 19l3-8h16l-3 9H4q-1 0-1-1',
    check: 'm5 12 5 5L20 7',
    saved: 'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9ZM8 12l3 3 5-6',
    date: 'M6 5h12q2 0 2 2v12q0 2-2 2H6q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M4 10h16',
    pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
    crew: 'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 21v-2q0-4 5-4h4q5 0 5 4v2m1-17q6 4 0 8m2 4q3 1 3 5',
    pen: 'm4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1zM14 6l4 4',
    undo: 'M9 4 3 10l6 6m-6-6h11q7 0 7 9',
    search: 'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0ZM16 16l5 5',
    next: 'm9 6 6 6-6 6',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    alert: 'M10 4q2-3 4 0l8 14q1 2-2 2H4q-3 0-2-2zM12 9v4m0 3v.1',
    time: 'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9ZM12 7v5l3 2',
    close: 'm6 6 12 12M18 6 6 18',
    paper: 'M5 3h9l5 5v13H5zM14 3v6h5M9 12h6m-6 4h6',
    grid: 'M3 4h18v16H3zM3 10h18M3 15h18M10 10v10',
    help: 'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9ZM9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3v.1'
  };
  const svg = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const icon = name => `<i>${svg(name)}</i>`;
  document.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = svg(node.dataset.icon); });

  // A fan of curves makes the banner independent of fonts and image servers.
  $('wave').innerHTML = Array.from({length: 44}, (_, i) => {
    const t = i / 43;
    const d = `M -35 ${230 - 125*t} C 135 ${276 - 180*t} ${178 + 160*t} ${-176 + 240*t} ${368 + 76*t} ${87 + 120*t} S ${622 - 90*t} ${236 - 321*t} 713 ${-50 + 126*t}`;
    return `<path d="${d}" fill="none" stroke="hsl(${80 + t*63} 80% ${69 - t*8}%)" stroke-width="1.35" opacity="${.97 - .5*t}"/>`;
  }).join('');

  function example() {
    function cue(id, title, time, duration, area, crew, client, approval = 'none', done = false, note = '') {
      return {id, title, start: R.toMinutes(time), duration, area, crew, client, approval, done, note};
    }
    return R.validate({
      version: 1, name: 'Kochi Design Social', date: '2027-01-16', venue: 'Pepper Hall, Kochi',
      cues: [
        cue('load', 'Venue setup', '14:00', 60, 'Main stage', 'Production', false, 'none', true, 'Check the backdrop and place the lectern.'),
        cue('sound', 'Sound & lighting check', '15:00', 45, 'Main stage', 'AV crew', false, 'none', false, 'Test both microphones.'),
        cue('rehearse', 'Speaker rehearsal', '15:30', 30, 'Main stage', 'Hosts', false),
        cue('doors', 'Doors open & registration', '16:15', 45, 'Foyer', 'Welcome team', true, 'approved'),
        cue('welcome', 'Opening remarks', '17:00', 15, 'Main stage', 'Hosts', true, 'pending'),
        cue('panel', 'Designing for the coast', '17:15', 60, 'Main stage', 'Speakers', true, 'approved'),
        cue('coffee', 'Coffee & conversations', '18:15', 45, 'Courtyard', 'Hospitality', true),
        cue('close', 'Closing notes', '19:00', 15, 'Main stage', 'Hosts', true)
      ]
    });
  }

  const storageKey = 'eventr.runsheet.v1';
  let sheet = example();
  let sample = true;
  let saveOK = true;
  let stale = false;
  let filter = 'all';
  let history = [];
  let submitAction = null;
  let timer;
  let issueLimit = 4;
  let hintDismissed = false;

  // Show the short walkthrough only for the built-in example and its suggested fix.
  function showPilot(cues) {
    const reference = example();
    const matches = sheet.name === reference.name && sheet.venue === reference.venue &&
      sheet.date === reference.date && cues.length === reference.cues.length &&
      reference.cues.every((item, index) => {
        const actual = cues[index];
        const startMatches = item.start === actual.start ||
          (item.id === 'rehearse' && actual.start === R.toMinutes('15:45'));
        return actual.id === item.id && startMatches && item.duration === actual.duration &&
          item.title === actual.title && item.area === actual.area && item.crew === actual.crew;
      });
    $('pilot').hidden = hintDismissed || !matches;
    if (hintDismissed || !matches) return;
    const solved = byId('rehearse').start === R.toMinutes('15:45');
    $('challenge').hidden = solved;
    $('solved').hidden = !solved;
  }
  const modal = $('modal');
  const formatDate = (date, compact = false) => new Intl.DateTimeFormat('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: compact ? undefined : 'numeric', timeZone: 'UTC'
  }).format(new Date(date + 'T00:00:00Z'));
  const duration = m => [m >= 60 ? Math.floor(m / 60) + 'h' : '', m % 60 ? (m % 60) + 'm' : ''].filter(Boolean).join(' ');
  const byId = id => sheet.cues.find(c => c.id === id);
  const noun = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

  function notice(text) {
    clearTimeout(timer);
    set('message', text);
    timer = setTimeout(() => set('message', ''), 3500);
  }
  function storageState() {
    $('saveState').innerHTML = saveOK && !stale
      ? icon('saved') + (sample ? 'Local only' : 'Saved locally') : icon('alert') + 'Session only';
    $('storageWarning').hidden = saveOK && !stale;
    set('storageWarning', stale
      ? 'Storage changed in another tab. Export this copy before reloading. Automatic saving is paused.'
      : 'Browser storage unavailable. Export a backup before closing this page.');
  }
  function save() {
    if (!stale) {
      try {
        localStorage.setItem(storageKey, JSON.stringify({sheet, sample}));
        saveOK = true;
      } catch { saveOK = false; }
    }
    storageState();
  }
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const data = JSON.parse(saved);
      sheet = R.validate(data.sheet);
      sample = data.sample === true;
    }
  } catch { saveOK = false; }
  window.addEventListener('storage', e => {
    if (e.key === storageKey || e.key === null) { stale = true; storageState(); }
  });

  function resetFilters() {
    filter = 'all';
    $('query').value = '';
    $('searchBox').hidden = true;
    document.querySelector('[data-action=search]').setAttribute('aria-expanded', 'false');
  }
  function change(next, message, options = {}) {
    const valid = R.validate(next);
    history.push({sheet, sample});
    if (history.length > 30) history.shift();
    sheet = valid;
    sample = options.sample === true;
    if (sample) hintDismissed = false;
    if (options.reset) resetFilters();
    issueLimit = 4;
    if (modal.open) modal.close();
    save();
    render();
    notice(message);
  }
  function updateCue(next, message, reset = false) {
    change({...sheet, cues: sheet.cues.map(c => c.id === next.id ? next : c)}, message, {reset});
  }
  function cueRow(cue, blocked) {
    const state = blocked ? 'conflict' : cue.approval === 'pending' ? 'pending' :
      cue.done ? 'complete' : cue.approval === 'approved' ? 'approved' : 'ready';
    const label = {conflict: 'Overlap', pending: 'For approval', complete: 'Done', approved: 'Approved', ready: 'Ready'}[state];
    const title = escape(cue.title);
    const details = [
      cue.area && `<span>${icon('pin')}${escape(cue.area)}</span>`,
      cue.crew && `<span>${icon('crew')}${escape(cue.crew)}</span>`
    ].filter(Boolean).join('');
    return `<div class="cue ${state}">
      <button class="tick" data-action="toggle" data-id="${cue.id}" aria-label="Completed, ${title}" aria-pressed="${cue.done}">
        <span>${cue.done ? icon('check') : ''}</span>
      </button>
      <button class="cue-content" data-action="edit" data-id="${cue.id}">
        <span class="time">${R.clock(cue.start)}${cue.start >= R.DAY ? '<sup>+1d</sup>' : ''}<small>${duration(cue.duration)}</small></span>
        <span class="cue-info"><strong>${title}</strong>${details ? '<small>' + details + '</small>' : ''}</span>
        <span class="status ${state}">${label}</span>${icon('next')}
      </button>
    </div>`;
  }
  function listCues(review) {
    const query = $('query').value.toLowerCase().trim();
    const shown = sheet.cues.filter(c =>
      (filter === 'all' || (filter === 'review' ? review.has(c.id) : c.done)) &&
      [c.title, c.crew, c.area].some(text => text.toLowerCase().includes(query)));
    document.querySelectorAll('[data-action=filter]').forEach(button =>
      button.setAttribute('aria-pressed', button.dataset.value === filter));
    const empty = !sheet.cues.length;
    $('cues').innerHTML = shown.map(c => cueRow(c, review.get(c.id) === 'conflict')).join('') ||
      `<div class="empty"><strong>${empty ? 'Start the run of show' : 'No matching cues'}</strong>
      <p>${empty ? 'Add an activity, its time, and the crew or room it needs.' : 'Try another filter or clear the search.'}</p>
      <button class="border" data-action="${empty ? 'add' : 'clear'}">${empty ? 'Add first cue' : 'Show all cues'}</button></div>`;
  }

  function doneSummary() {
    return sheet.cues.filter(c => c.done).length + ' of ' + sheet.cues.length + ' done';
  }
  function showChecks(conflicts, waiting) {
    const count = conflicts.length + waiting.length;
    set('issueCount', count);
    set('jumpCount', count ? noun(count, 'check') + ' to review' : 'Preflight checks');
    set('mobileDone', doneSummary());
    $('issueCount').classList.toggle('active', count > 0);
    const checks = conflicts.slice(0, issueLimit).map(({a, b, fields, overlap}) => {
      const target = b.done && !a.done ? a : b;
      const start = target.done ? null : R.nextFree(sheet.cues, target);
      const resource = fields.map(f => escape(a[f])).join(' &amp; ');
      const shift = start !== null && start > target.start;
      return `<div class="issue"><strong>${icon('alert')}${duration(overlap)} overlap</strong>
        <p>${escape(a.title)} and ${escape(b.title)} both need ${resource}.</p>
        <button data-action="${shift ? 'shift' : 'edit'}" data-id="${target.id}">${shift ? 'Move to ' + R.when(start) : 'Review timing'} ${icon('arrow')}</button></div>`;
    });
    for (const c of waiting.slice(0, issueLimit - checks.length)) {
      checks.push(`<div class="issue wait"><strong>${icon('time')}Client approval</strong>
        <p>${escape(c.title)} is waiting for sign-off.</p>
        <button data-action="edit" data-id="${c.id}">Review cue ${icon('arrow')}</button></div>`);
    }
    if (count > checks.length) checks.push(`<button data-action="more" class="more">Show more (${count - checks.length})</button>`);
    $('issues').innerHTML = checks.join('') || `<div class="issue"><strong>${icon('saved')}${sheet.cues.length ? 'All clear' : 'Ready to plan'}</strong>
      <p>${sheet.cues.length ? 'No room or crew overlaps and no pending approvals.' : 'Add cues to check for double bookings and pending approvals.'}</p></div>`;
  }
  function render() {
    const cues = sheet.cues;
    set('eventName', sheet.name);
    set('kind', sample ? 'Sample event' : 'Event run sheet');
    set('date', formatDate(sheet.date));
    set('venue', sheet.venue);
    $('place').hidden = !sheet.venue;
    $('undo').hidden = history.length === 0;
    const conflicts = R.clashes(cues);
    const waiting = cues.filter(c => c.approval === 'pending');
    const review = new Map(waiting.map(c => [c.id, 'pending']));
    for (const {a, b} of conflicts) { review.set(a.id, 'conflict'); review.set(b.id, 'conflict'); }
    const done = cues.filter(c => c.done).length;
    const finish = cues.length ? Math.max(...cues.map(R.end)) : 0;
    set('allCount', cues.length);
    set('reviewCount', review.size);
    set('doneCount', done);
    set('percent', (cues.length ? Math.round(100 * done / cues.length) : 0) + '%');
    $('progress').max = cues.length || 1;
    $('progress').value = done;
    set('completion', done + ' of ' + noun(cues.length, 'cue') + ' completed');
    set('start', cues.length ? R.when(cues[0].start) : '—');
    set('finish', cues.length ? R.when(finish) : '—');
    set('length', cues.length ? duration(finish - cues[0].start) : '—');
    set('clientCount', noun(cues.filter(c => c.client).length, 'cue') + ' visible to clients');
    listCues(review);
    showChecks(conflicts, waiting);
    showPilot(cues);
  }

  const action = (name, caption, style = 'border') =>
    `<button type="button" data-action="${name}" class="${style}">${caption}</button>`;
  const cancel = action('close', 'Cancel', 'plain');
  const submit = (caption, danger = false) =>
    `<button type="submit" class="${danger ? 'danger' : 'primary'}">${caption}</button>`;
  function dialog(title, fields, buttons = '', handler = null) {
    set('modalTitle', title);
    $('fields').innerHTML = fields;
    $('buttons').innerHTML = buttons;
    $('error').hidden = true;
    submitAction = handler;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    const first = modal.querySelector('#fields input, #fields button, #buttons button');
    if (first) first.focus({preventScroll: true});
  }
  function showError(message) {
    if (!modal.open) { notice(message); return; }
    set('error', message);
    $('error').hidden = false;
    $('error').scrollIntoView({block: 'nearest'});
  }
  $('editor').addEventListener('submit', event => {
    event.preventDefault();
    try { if (submitAction) submitAction(new FormData(event.target)); }
    catch (error) { showError(error.message); }
  });
  const backupHint = `<p class="notice">This replaces the current run sheet on this device. ${action('backup', 'Save a backup first', 'plain')}</p>`;
  function eventForm(fresh) {
    const today = new Date();
    const localDay = new Date(+today - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const event = fresh ? {name: '', date: localDay, venue: ''} : sheet;
    dialog(fresh ? 'New event' : 'Event details', `
      <label>Event name<input name="name" required maxlength="80" placeholder="Your event" value="${escape(event.name)}"></label>
      <label>Event date<input name="date" type="date" min="0001-01-01" max="9999-12-29" required value="${event.date}"></label>
      <label>Venue<input name="venue" maxlength="80" placeholder="Venue and city" value="${escape(event.venue)}"></label>
      ${fresh && !sample ? backupHint : ''}
      ${!fresh && sheet.cues.some(c => c.approval === 'approved') ? '<p class="hint">Changing the date or venue sends approved cues back for review.</p>' : ''}`,
    cancel + submit(fresh ? 'Create event' : 'Save changes'), data => {
      const date = data.get('date');
      const venue = data.get('venue').trim();
      const changed = date !== sheet.date || venue !== sheet.venue;
      const cues = fresh ? [] : sheet.cues.map(c =>
        changed && c.approval === 'approved' ? {...c, approval: 'pending'} : c);
      change({version: 1, name: data.get('name'), date, venue, cues},
        fresh ? 'Event created. Add your first cue.' : 'Event details saved.', {reset: fresh});
    });
  }
  function newId() {
    const numbers = new Uint32Array(3);
    crypto.getRandomValues(numbers);
    return Array.from(numbers).map(v => v.toString(36)).join('-');
  }
  function cueForm(existing) {
    if (!existing && sheet.cues.length >= R.LIMIT) return notice('This run sheet already has 300 cues.');
    const last = sheet.cues.length ? Math.max(...sheet.cues.map(R.end)) : 9 * 60;
    const c = existing || {title: '', start: Math.min(last, 2 * R.DAY - 15),
      duration: 15, crew: '', area: '', client: false, done: false, approval: 'none', note: ''};
    const choices = (field, labels, value) => `<select name="${field}">${Object.entries(labels).map(([k, label]) =>
      `<option value="${k}" ${k === value ? 'selected' : ''}>${escape(label)}</option>`).join('')}</select>`;
    const suggestions = field => `<datalist id="${field}List">${[...new Set(sheet.cues.map(x => x[field]).filter(Boolean))].map(name =>
      `<option value="${escape(name)}"></option>`).join('')}</datalist>`;
    dialog(existing ? 'Edit cue' : 'Add cue', `
      <label>Cue name<input name="title" required maxlength="90" placeholder="e.g. Opening remarks" value="${escape(c.title)}"></label>
      <div class="pair">
        <label>Start time<input type="time" name="start" required value="${R.clock(c.start)}"></label>
        <label>Duration (min)<input name="duration" type="number" inputmode="numeric" min="1" max="1440" required value="${c.duration}"></label>
      </div>
      <label>Day${choices('day', {'0': formatDate(sheet.date), '1': formatDate(R.dateAt(sheet.date, R.DAY))}, String(Math.floor(c.start/R.DAY)))}</label>
      <div class="pair">
        <label>Location<input name="area" list="areaList" placeholder="Main stage" maxlength="48" value="${escape(c.area)}">${suggestions('area')}</label>
        <label>Crew or lead<input name="crew" list="crewList" placeholder="AV crew" maxlength="48" value="${escape(c.crew)}">${suggestions('crew')}</label>
      </div>
      <label>Client approval${choices('approval', {none: 'No approval needed', pending: 'Waiting for client', approved: 'Client approved'}, c.approval)}</label>
      ${c.approval === 'approved' ? '<p class="hint">Changing the time, title, location or visibility returns this cue to review.</p>' : ''}
      <label>Production notes<textarea name="note" rows="2" maxlength="400" placeholder="Only included in crew files">${escape(c.note)}</textarea></label>
      <label class="check"><input type="checkbox" name="client" ${c.client ? 'checked' : ''}>Include on client agenda</label>`,
    (existing ? action('remove', 'Delete', 'danger left') : '') + cancel + submit(existing ? 'Save cue' : 'Add cue'),
    data => {
      const next = {id: c.id || newId(), title: data.get('title').trim(),
        start: Number(data.get('day')) * R.DAY + R.toMinutes(data.get('start')),
        duration: Number(data.get('duration')), crew: data.get('crew'), area: data.get('area').trim(),
        note: data.get('note'), approval: data.get('approval'), client: data.has('client'), done: c.done};
      if (!existing) change({...sheet, cues: [...sheet.cues, next]}, 'Cue added.', {reset: true});
      else {
        const revised = R.revise(c, next);
        updateCue(revised, next.approval !== revised.approval ? 'Cue updated. Approval needs review.' : 'Cue saved.');
      }
    });
    if (existing) modal.querySelector('[data-action=remove]').dataset.id = c.id;
  }
  function confirmShift(cue) {
    const start = R.nextFree(sheet.cues, cue);
    if (start === null || start === cue.start) return cueForm(cue);
    const next = R.revise(cue, {...cue, start});
    dialog('Resolve overlap', `<p>Move <b>${escape(cue.title)}</b> from ${R.when(cue.start)} to <b>${R.when(start)}–${R.when(R.end(next))}</b>?</p>
      <p>This is the first available slot for the assigned location and crew. Other cues will stay in place.</p>
      ${cue.approval === 'approved' ? '<p class="notice">This changes an approved time. The cue will return to review.</p>' : ''}`,
    cancel + submit('Move cue'), () => updateCue(next, 'Cue moved to ' + R.when(start) + '.'));
  }

  const choice = (name, symbol, caption, hint) => action(name,
    `${icon(symbol)}<span><strong>${caption}</strong><small>${hint}</small></span>`, 'choice');
  function exportMenu() {
    dialog('Export run sheet',
      choice('client', 'paper', 'Client agenda', 'Preview and print only the cues marked for clients.') +
      choice('csv', 'grid', 'Crew spreadsheet · CSV', 'All cues, crew assignments, approval states and private notes.') +
      choice('backup', 'down', 'Editable backup · JSON', 'Save the whole event for later, including production notes.'));
  }
  function download(extension) {
    const json = extension === 'json';
    const data = json ? JSON.stringify(sheet, null, 2) : '\ufeff' + R.crewCSV(sheet);
    const blob = new Blob([data], {type: json ? 'application/json' : 'text/csv;charset=utf-8'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'eventr-' + sheet.date + (json ? '-backup.json' : '-crew.csv');
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  $('file').addEventListener('change', async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > R.maxBytes) throw new Error('This file is over 1 MiB. Choose a smaller EVENTR backup.');
      const data = R.validate(JSON.parse((await file.text()).replace(/^\uFEFF/, '')));
      dialog('Open backup?', `<p><b>${escape(data.name)}</b> · ${formatDate(data.date)} · ${noun(data.cues.length, 'cue')}</p>` + backupHint,
        cancel + submit('Open backup'), () => change(data, 'Backup opened.', {reset: true}));
    } catch (error) {
      showError(error instanceof SyntaxError ? 'Choose a valid EVENTR JSON backup.' : error.message);
    }
  });

  function agendaHTML(data) {
    const rows = data.cues.map(c =>
      `<div class="agenda-item"><div class="times">${R.clock(c.start)} – ${R.clock(R.end(c))}
        <small>${formatDate(R.dateAt(data.date, c.start), true)}${Math.floor(c.start/R.DAY) !== Math.floor(R.end(c)/R.DAY) ? ' → ' + formatDate(R.dateAt(data.date, R.end(c)), true) : ''}</small></div>
        <div><b>${escape(c.title)}</b>${c.area ? '<small>' + escape(c.area) + '</small>' : ''}</div></div>`).join('');
    return `<article class="agenda-preview"><h2>${escape(data.name)}</h2>
      <p>${formatDate(data.date)}${data.venue ? ' · ' + escape(data.venue) : ''}</p>${rows}
      <small>All times are local to the venue. · EVENTR</small></article>`;
  }
  function clientView() {
    const data = R.clientAgenda(sheet);
    const html = agendaHTML(data);
    const pending = sheet.cues.filter(c => c.client && c.approval === 'pending').length;
    const warning = pending ? `<p class="notice">${noun(pending, 'visible cue')} still awaiting approval. This warning will stay off the printout.</p>` : '';
    $('printout').innerHTML = html;
    dialog('Client agenda', data.cues.length ? warning + html :
      '<p>Open a cue and select <b>Include on client agenda</b> to show it here. Crew names and production notes stay off the agenda.</p>',
    action('close', 'Close', 'plain') + (data.cues.length ? action('print', 'Print / Save PDF', 'primary') : ''));
  }
  modal.addEventListener('close', () => { $('printout').replaceChildren(); });
  // Printing directly from the main window always uses the client-safe projection.
  window.addEventListener('beforeprint', () => {
    $('printout').innerHTML = agendaHTML(R.clientAgenda(sheet));
  });

  window.addEventListener('afterprint', () => { $('printout').replaceChildren(); });

  function guide() {
    const help = [
      ['Plan in venue time', 'Each cue is one scheduled activity. Enter a start time and duration. Choose the second day for a start after midnight.'],
      ['Review conflicts', 'Use the same location or crew label for each booking. An empty field skips that check. Review the suggested move before applying it.'],
      ['Track sign-off', 'Record client decisions manually. Nothing is sent. The checkboxes on the timeline mark work complete.'],
      ['Share selectively', 'Only marked cues appear on the client agenda. Check titles and location names before sharing. The crew CSV and backup contain all notes.'],
      ['Save a copy', 'This browser keeps one event when storage is available. Use Export to keep a JSON backup, and Open to restore it. Undo is limited to this session.']
    ];
    dialog('Quick guide', help.map(([title, text]) =>
      `<div class="guide"><strong>${title}</strong>${text}</div>`).join(''), action('close', 'Got it', 'primary'));
  }

  const actions = {
    hidePilot: () => {
      hintDismissed = true;
      $('pilot').hidden = true;
    },
    jump: () => {
      $('checkTitle').focus({preventScroll: true});
      $('checkTitle').scrollIntoView({block: 'center'});
    },
    details: () => eventForm(false),
    new: () => eventForm(true),
    add: () => cueForm(),
    edit: cue => cueForm(cue),
    remove: cue => dialog('Delete cue?', `<p>Remove <b>${escape(cue.title)}</b> from this run sheet?</p>`,
      cancel + submit('Delete cue', true),
      () => change({...sheet, cues: sheet.cues.filter(c => c.id !== cue.id)}, 'Cue deleted.')),
    toggle: cue => {
      updateCue({...cue, done: !cue.done}, cue.done ? 'Cue reopened.' : 'Cue completed.');
      document.querySelector(`[data-action=toggle][data-id="${cue.id}"]`)?.focus({preventScroll: true});
    },
    shift: confirmShift,
    more: () => { issueLimit += 10; render(); },
    undo: () => {
      if (!history.length) return;
      ({sheet, sample} = history.pop());
      resetFilters();
      save();
      render();
      notice('Last change undone.');
    },
    filter: (_, button) => { filter = button.dataset.value; render(); },
    clear: () => { resetFilters(); render(); },
    search: (_, button) => {
      $('searchBox').hidden = !$('searchBox').hidden;
      button.setAttribute('aria-expanded', !$('searchBox').hidden);
      if ($('searchBox').hidden) { $('query').value = ''; render(); }
      else $('query').focus();
    },
    open: () => dialog('Open a run sheet',
      choice('file', 'folder', 'Open a backup', 'Choose a JSON file from this device.') +
      choice('sample', 'date', 'Load sample event', 'Try the Kochi Design Social schedule.')),
    file: () => $('file').click(),
    sample: () => dialog('Load sample event?', backupHint, cancel + submit('Load sample'),
      () => change(example(), 'Sample loaded.', {sample: true, reset: true})),
    export: exportMenu,
    csv: () => { download('csv'); modal.close(); },
    backup: () => {
      download('json');
      if (modal.querySelector('[data-action=csv]')) modal.close();
    },
    client: clientView,
    print: () => window.print(),
    close: () => modal.close(),
    help: guide
  };
  $('query').addEventListener('input', render);
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    event.preventDefault();
    try { actions[button.dataset.action](byId(button.dataset.id), button); }
    catch (error) { showError(error.message); }
  });
  storageState();
  render();
})();
