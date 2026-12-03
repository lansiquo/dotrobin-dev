// Release pulse: a heartbeat line in the summary at the top of the Software factory page (factory.html), under the factory tiles. Each beat is one published release of
// sast-triage or sca-triage in the last 30 days, read from data/pulse.json on this site.
// A beat's height shows the release type, read from its version: a patch is low, a minor twice as tall, a major full height.
// The line draws once and then holds still. Without JavaScript the static line in the page stays.
(() => {
  'use strict';
  const root = document.querySelector('.pulse');
  const stage = root && root.querySelector('.pulse-stage');
  if (!stage || typeof fetch !== 'function' || typeof ResizeObserver !== 'function') return;

  const NS = 'http://www.w3.org/2000/svg', DAY = 864e5, WINDOW = 30 * DAY;
  const TAG = 16;   // room above the tallest spike for a merged beat's count
  const PAD = 56;   // room right of "now" for the label centred under the live dot
  // A release record counts only if it is a plain object whose fields are strings of this form; any other record is skipped.
  // tool: lowercase letters, digits and hyphens, starting with a letter or digit, at most 64 characters.
  // version: a semantic version, x.y.z then optionally "-" and a pre-release, then optionally "+" and build data, each dot-separated
  // letters, digits and hyphens. Its x.y.z part sets the type: x.0.0 is a major, x.y.0 a minor, x.y.z a patch.
  // published: a UTC time such as 2026-11-12T13:29:15Z (optional fraction of a second) that names a real date and time.
  const TOOL = /^[a-z0-9][a-z0-9-]{0,63}$/;
  const VERSION = /^(\d+)\.(\d+)\.(\d+)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
  const TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
  const TYPES = ['major', 'minor', 'patch'], HEIGHT = { major: 1, minor: 2 / 3, patch: 1 / 3 };
  // One beat as [offset, height] pairs, in beat half-widths: small dip, spike, overshoot, back to the baseline.
  const SHAPE = [[-1, 0], [-.67, .08], [-.39, .14], [0, -1], [.39, .16], [.72, .05], [1, 0]];
  const dayLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
  const LABEL_EVERY = 7, LABEL_COUNT = 5;   // date labels: today, then every 7 days back, five in all
  const stamp = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });

  const fill = (node, attrs, children) => { for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v); node.append(...children); return node; };
  const el = (tag, attrs = {}, ...children) => fill(document.createElement(tag), attrs, children);
  const svg = (tag, attrs = {}, ...children) => fill(document.createElementNS(NS, tag), attrs, children);
  const round = v => Math.round(v * 10) / 10;
  function kind(version) {
    const m = VERSION.exec(version);
    return m ? (+m[3] ? 'patch' : +m[2] ? 'minor' : 'major') : null;
  }
  // Milliseconds for a valid TIME string, otherwise NaN. The round trip rejects dates that do not exist, such as 30 February.
  function utc(value) {
    if (typeof value !== 'string' || !TIME.test(value)) return NaN;
    const time = Date.parse(value);
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 19) === value.slice(0, 19) ? time : NaN;
  }
  // The release, or null to skip it. Every field's type is checked before it is used.
  function record(r) {
    if (r === null || typeof r !== 'object' || Array.isArray(r)) return null;
    const { tool, version, published } = r;
    if (typeof tool !== 'string' || !TOOL.test(tool) || typeof version !== 'string') return null;
    const type = kind(version), time = utc(published);
    return type && Number.isFinite(time) ? { tool, version, type, time } : null;
  }
  // "18 releases in the last 30 days" and "1 major, 6 minor, 11 patches", leaving out types with no release.
  function countText(beats) {
    const n = beats.length, types = TYPES.map(type => [type, beats.filter(b => b.type === type).length]).filter(([, k]) => k);
    return [`${n} release${n === 1 ? '' : 's'} in the last 30 days`, types.map(([type, k]) => `${k} ${type === 'patch' && k !== 1 ? 'patches' : type}`).join(', ')];
  }

  function ago(ms) {
    const minutes = Math.floor(ms / 6e4);
    if (minutes < 1) return 'moments ago';
    if (minutes < 60) return `${minutes}m ago`;
    if (minutes < 48 * 60) return `${Math.floor(minutes / 60)}h ago`;
    return `${Math.floor(minutes / 1440)}d ago`;
  }
  function shape(d) {
    for (let i = 1; i < SHAPE.length; i++) {
      const [x0, y0] = SHAPE[i - 1], [x1, y1] = SHAPE[i];
      if (d >= x0 && d <= x1) return y0 + (y1 - y0) * (d - x0) / (x1 - x0);
    }
    return 0;
  }
  // A fixed faint tremor on the baseline. The same width always gives the same line.
  const tremor = i => { const v = Math.sin(i * 12.9898) * 43758.5453; return (v - Math.floor(v) - .5) * 2.2; };

  // Releases that would overlap at this width become one beat: releases on the same day, or closer than gap, merge. The beat stays at its
  // anchor's true time (the tallest release; the latest of equals), so no beat is ever drawn away from a release date.
  function merge(beats, gap) {
    const day = b => dayLabel.format(b.time), rank = b => HEIGHT[b.type];
    const anchor = items => items.reduce((a, b) => rank(b) >= rank(a) ? b : a);
    const make = items => ({ ...anchor(items), items });
    let groups = [];
    for (const b of beats) {
      const last = groups.at(-1);
      if (last && day(last.items.at(-1)) === day(b)) groups[groups.length - 1] = make([...last.items, b]);
      else groups.push(make([b]));
    }
    for (let i = 1; i < groups.length;) {
      if (groups[i].x - groups[i - 1].x < gap) groups.splice(i - 1, 2, make([...groups[i - 1].items, ...groups[i].items]));
      else i++;
    }
    return groups;
  }

  // top is the highest a spike may reach: just under the count label, which can take two lines on a narrow screen.
  function layout(w, h, now, releases, top) {
    const end = Math.max(PAD, w - PAD), base = h - 50;
    // Half-width of one beat, and the closest two beats may sit: 25px, so each tap area below is at least 24px wide after rounding (WCAG 2.5.8),
    // unless the first beat sits within 12px of the stage's left edge.
    const reach = Math.max(4, Math.min(9, end / 60)), gap = 25;
    const amp = r => (base - top - TAG) * HEIGHT[r.type];
    const all = releases.map(r => ({ ...r, x: end - (now - r.time) / WINDOW * end }));
    const beats = merge(all, gap).map(g => ({ ...g, amp: amp(g) }));
    const xs = new Set([end]);
    for (let x = 0; x < end; x += 1.5) xs.add(x);
    for (const b of beats) for (const [d] of SHAPE) if (b.x + d * reach >= 0 && b.x + d * reach <= end) xs.add(b.x + d * reach);
    const points = [...xs].sort((a, b) => a - b).map(x => {
      let y = base + (x === end ? 0 : tremor(Math.round(x / 1.5)));
      for (const b of beats) if (Math.abs(x - b.x) <= reach) y += b.amp * shape((x - b.x) / reach);
      return round(x) + ' ' + round(y);
    });
    return { end, base, beats, path: 'M' + points.join('L') };
  }

  const count = el('p', { class: 'pulse-count' });
  const latest = el('p', { class: 'pulse-latest' });
  const tip = el('div', { class: 'pulse-tip', 'aria-hidden': 'true', hidden: '' });
  let data = null, art = null, group = null, view = null, shown = -1;

  function show(i) {
    const b = view.beats[i];
    if (!b) return;
    shown = i;
    // One line per release: "<tool> <version> · <date>". On a narrow screen a line may wrap before the "·".
    tip.replaceChildren(...b.items.flatMap((r, k) => [...(k ? [el('br')] : []), el('b', {}, `${r.tool} ${r.version}`), ' ', el('span', {}, `· ${stamp.format(r.time)}`)]));
    tip.hidden = false;
    const half = tip.offsetWidth / 2;
    tip.style.top = (view.base + 18) + 'px';
    tip.style.left = round(Math.min(Math.max(b.x, half), Math.max(half, stage.clientWidth - half))) + 'px';
  }
  function hide() { shown = -1; tip.hidden = true; }
  const focused = () => group ? [...group.children].indexOf(document.activeElement) : -1;
  function moveTo(i) {
    const buttons = [...group.children];
    if (!buttons[i]) return;
    for (const b of buttons) b.tabIndex = -1;
    buttons[i].tabIndex = 0;
    buttons[i].focus();
  }
  function onKey(event) {
    const i = focused(), last = group.children.length - 1;
    const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: last }[event.key];
    if (event.key === 'Escape') hide();
    if (i < 0 || next === undefined) return;
    event.preventDefault();
    moveTo(Math.min(Math.max(next, 0), last));
  }

  // Touch: sliding a finger along the line picks the beat nearest to it, so beats too close together to tap apart can still be reached.
  // The slide starts after 6px sideways and ends on the beat it reached; the tap the browser would add on the beat the finger first
  // touched is cancelled. A plain tap is left to the click handler, and a finger moving up or down scrolls the page: the browser then
  // cancels the pointer (touch-action in pulse.css).
  let slide = null, slid = false;
  function nearest(x) {
    let best = -1;
    view.beats.forEach((b, i) => { if (best < 0 || Math.abs(b.x - x) < Math.abs(view.beats[best].x - x)) best = i; });
    return best;
  }
  function onPointer(event) {
    if (event.pointerType !== 'touch') return;
    if (event.type === 'pointerdown') { slid = false; slide = { id: event.pointerId, x: event.clientX, on: false }; return; }
    if (!slide || slide.id !== event.pointerId) return;
    if (event.type === 'pointermove') {
      if (!slide.on && Math.abs(event.clientX - slide.x) < 6) return;
      slide.on = true;
      const i = nearest(event.clientX - stage.getBoundingClientRect().left);
      if (i >= 0 && i !== shown) show(i);
      return;
    }
    if (event.type === 'pointerup' && slide.on && shown >= 0) { const i = shown; slid = true; moveTo(i); show(i); }
    slide = null;
  }
  function onTouchEnd(event) { if (slid) { slid = false; event.preventDefault(); } }

  function now() { return Math.max(Date.now(), data.generated, data.latest ? data.latest.time : 0); }
  // A version too long for the line is cut short with an ellipsis on screen; the text itself, the tooltip and the beat's name keep all of it.
  function label() { latest.replaceChildren(...(data.latest ? [el('span', {}, data.latest.version), el('span', {}, ` · ${ago(now() - data.latest.time)}`)] : [])); }

  function render() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const t = now(), keep = focused();
    const recent = data.releases.filter(r => r.time > t - WINDOW && r.time <= t), [total, types] = countText(recent);
    count.replaceChildren(el('span', {}, total));
    view = layout(w, h, t, recent, Math.max(22, count.offsetTop + count.offsetHeight + 6));
    const grid = [], days = [];
    for (let k = 0; k < LABEL_COUNT; k++) {
      const x = round(view.end - k * LABEL_EVERY * DAY / WINDOW * view.end);
      grid.push(svg('line', { class: 'pulse-grid', x1: x, x2: x, y1: 8, y2: h - 20 }));
      // The oldest label is kept inside the stage's left edge.
      days.push(svg('text', { class: 'pulse-day', x: Math.max(x, 24), y: h - 4, 'text-anchor': 'middle' }, dayLabel.format(t - k * LABEL_EVERY * DAY)));
    }
    const next = svg('svg', { class: 'pulse-svg', viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true', focusable: 'false' },
      svg('defs', {},
        svg('linearGradient', { id: 'pulse-stroke', gradientUnits: 'userSpaceOnUse', x1: 0, x2: view.end, y1: 0, y2: 0 },
          svg('stop', { offset: 0, 'stop-color': '#baa0ff', 'stop-opacity': 0 }), svg('stop', { offset: .06, 'stop-color': '#baa0ff', 'stop-opacity': .3 }),
          svg('stop', { offset: .7, 'stop-color': '#baa0ff', 'stop-opacity': .9 }), svg('stop', { offset: 1, 'stop-color': '#d9ccff' })),
        svg('filter', { id: 'pulse-glow', filterUnits: 'userSpaceOnUse', x: -20, y: -20, width: w + 40, height: h + 40 },
          svg('feGaussianBlur', { stdDeviation: 2.5, result: 'b' }), svg('feMerge', {}, svg('feMergeNode', { in: 'b' }), svg('feMergeNode', { in: 'SourceGraphic' })))),
      ...grid,
      svg('path', { class: 'pulse-line', d: view.path, pathLength: 1, stroke: 'url(#pulse-stroke)', filter: 'url(#pulse-glow)' }),
      ...days,
      ...view.beats.filter(b => b.items.length > 1).map(b => svg('text', { class: 'pulse-day', x: round(b.x), y: round(view.base - b.amp - 4), 'text-anchor': 'middle' }, String(b.items.length))),
      svg('circle', { class: 'pulse-ring', cx: view.end, cy: view.base, r: 12 }),
      svg('circle', { class: 'pulse-dot', cx: view.end, cy: view.base, r: 5, filter: 'url(#pulse-glow)' }));

    // Tap areas. Each beat owns the strip nearer to it than to its neighbours, at most 22px to either side, so a tap picks the beat under the finger.
    // Neighbours share one rounded edge, so the strips never overlap. A beat with 24px or more to each neighbour is at least 24px wide, at the
    // left edge of the stage too; beats closer than that get all the room between them.
    const edges = view.beats.map((b, i) => i ? round((view.beats[i - 1].x + b.x) / 2) : 0).concat(w);
    const buttons = view.beats.map((b, i) => {
      const left = Math.max(edges[i], round(b.x - 22)), right = Math.min(edges[i + 1], Math.max(round(b.x + 22), left + 24));
      const button = el('button', { type: 'button', class: 'pulse-beat', tabindex: i === view.beats.length - 1 ? '0' : '-1', 'aria-label': b.items.map(r => `${r.tool} ${r.version}, ${r.type} release on ${stamp.format(r.time)}`).join('; ') });
      button.style.left = left + 'px';
      button.style.width = round(right - left) + 'px';
      button.style.height = (view.base + 16) + 'px';
      button.addEventListener('mouseenter', () => show(i));
      button.addEventListener('mouseleave', () => { const f = focused(); if (f >= 0) show(f); else hide(); });
      button.addEventListener('focus', () => show(i));
      button.addEventListener('blur', hide);
      button.addEventListener('click', () => { moveTo(i); show(i); });
      return button;
    });
    const nextGroup = el('div', { class: 'pulse-beats', role: 'group', 'aria-label': `${[total, types].filter(Boolean).join(': ')}. Left and right arrow keys move between releases.` }, ...buttons);
    nextGroup.addEventListener('keydown', onKey);
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) nextGroup.addEventListener(type, onPointer);
    nextGroup.addEventListener('touchend', onTouchEnd);

    hide();
    if (art) art.remove();
    if (group) group.remove();
    art = next; group = nextGroup;
    stage.prepend(art);
    tip.before(group);
    stage.style.setProperty('--pulse-base', view.base + 'px');
    label();
    if (keep >= 0 && buttons.length) moveTo(Math.min(keep, buttons.length - 1));
  }

  fetch('data/pulse.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(new Error('pulse data'))).then(json => {
    const list = json !== null && typeof json === 'object' && Array.isArray(json.releases) ? json.releases : [];
    const releases = list.map(record).filter(Boolean).sort((a, b) => a.time - b.time);
    data = { releases, latest: releases[releases.length - 1] || null, generated: utc(json && json.generated) || 0 };
    stage.append(count, latest, tip);
    root.dataset.ready = '';
    new ResizeObserver(render).observe(stage);
    // After the first draw the line is still; later redraws (a resized window) appear already drawn.
    setTimeout(() => root.classList.add('pulse-still'), 2400);
    setInterval(label, 30000);
    document.addEventListener('pointerdown', event => { if (shown >= 0 && !event.target.closest('.pulse-beat')) hide(); });
  }).catch(() => {});
})();
