{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const D = window.YCBS, now = new Date(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const at = Object.fromEntries(Object.entries(D.dates).map(([k, v]) => [k, new Date(v)]));
const tpDay = d => Math.floor((d.getTime() + 8 * 36e5) / 864e5), left = d => tpDay(d) - tpDay(now);
const press = (list, on) => list.forEach(b => b.setAttribute('aria-pressed', b === on));

/* 倒數與報名狀態 */
{
  const open = now >= at.regOpen && now <= at.regClose;
  const set = (a, n, u, c) => { $('#cd-label').textContent = a; $('#cd').textContent = n; $('#cd-unit').textContent = u; $('#cd-note').textContent = c; };
  if (now < at.regOpen) set('距離開放報名', left(at.regOpen), '天', '報名期間 10/5 – 12/7');
  else if (open) set('報名截止倒數', left(at.regClose), '天', '報名到 12/7 截止');
  else if (now < at.start) set('距離開營', Math.max(0, left(at.start)), '天', '報名已於 12/7 截止');
  else if (now < at.end) set('營隊進行中', tpDay(now) - tpDay(at.start) + 1, '/ 3 天', '今天的時段在議程裡有標示');
  else set('第五屆圓滿結束', '3', '天', '謝謝每一位夥伴');
  if (open) $$('[data-cta]').forEach(a => { a.href = D.form; a.textContent = '立即報名'; });
  $$('[data-cta]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });

  const steps = [['10/5 – 12/7', '報名', at.regClose], ['12/11', '公告錄取名單', new Date(+at.result + 864e5)], ['1/20', '開營', at.start], ['1/22', '模擬創業競賽與結業', at.end]];
  const next = steps.findIndex(s => now < s[2]);
  $('#steps').innerHTML = steps.map(([d, t], i) => `<li class="${next < 0 || i < next ? 'done' : i === next ? 'next' : ''}"><b>${d}</b>${t}</li>`).join('');
}

/* 導覽列 */
{
  const nav = $('#nav'), links = $$('#links a'), pill = $('#pill'), menu = $('#menu');
  const mark = id => {
    links.forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const a = links.find(a => a.hash === '#' + id); pill.style.width = a ? a.offsetWidth + 'px' : 0; if (a) pill.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  const secs = $$('main section[id]'); let cur = '';
  const spy = () => { let id = 'top'; for (const s of secs) if (s.getBoundingClientRect().top < innerHeight * .4) id = s.id; if (scrollY + innerHeight > document.documentElement.scrollHeight - 40) id = 'about'; if (id !== cur) mark(cur = id); };
  addEventListener('scroll', spy, { passive: true }); addEventListener('resize', () => { cur = ''; spy(); }); document.fonts?.ready.then(() => { cur = ''; spy(); }); spy();
  const toggle = o => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); menu.textContent = o ? '關閉' : '選單'; };
  menu.onclick = () => toggle(!nav.classList.contains('open'));
  links.forEach(a => a.addEventListener('click', () => toggle(false)));
  addEventListener('pointerdown', e => { if (!nav.contains(e.target)) toggle(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { toggle(false); $('#detail').classList.remove('open'); } });
}

{
  const b = $('#pause'), show = p => { b.textContent = p ? '播放動畫' : '暫停動畫'; b.setAttribute('aria-pressed', p); };
  show(window.SCENE.paused); b.onclick = () => { show(window.SCENE.toggle()); dispatchEvent(new Event('scene-toggle')); };
}

/* 培養皿 */
const dish = m => {
  if (m.photo) return `<span class="dish"><img src="${esc(m.photo)}" alt=""></span>`;
  let s = 0; for (const c of m.id) s = s * 31 + c.charCodeAt(0); const rnd = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  const dots = Array.from({ length: 26 }, () => { const a = rnd() * 6.28, r = 25 + rnd() * 21, q = 1.2 + rnd() * 4; return `<circle cx="${(50 + Math.cos(a) * r).toFixed(1)}" cy="${(50 + Math.sin(a) * r).toFixed(1)}" r="${q.toFixed(1)}" fill="${rnd() > .72 ? '#f4e755' : '#fff'}" fill-opacity="${(.35 + rnd() * .5).toFixed(2)}"/>`; }).join('');
  return `<span class="dish"><svg viewBox="0 0 100 100" aria-hidden="true">${dots}<text x="50" y="63" text-anchor="middle" font-size="36" font-weight="900" fill="#2b1735">${esc(m.name[0])}</text></svg></span>`;
};
const mentor = id => D.mentors.find(m => m.id === id), when = p => `${D.days[p.day].date} ${p.from}${p.to ? '–' + p.to : ''}`;

/* 議程 */
const gel = $('#gel'), detail = $('#detail'), T0 = 8.5 * 60, min = t => { const [h, m] = t.split(':'); return h * 60 + +m - T0; };
gel.innerHTML = `<div class="hours" aria-hidden="true">${[9, 10, 11, 12, 13, 14, 15, 16, 17].map(h => `<span style="top:calc(58px + var(--px)*${h * 60 - T0})">${h}:00</span>`).join('')}</div>` +
  D.days.map((d, k) => `<div class="lane"><h3>${d.label}<small>${d.date}</small></h3><div class="well"></div><div class="track">${
    D.program.map((p, i) => ({ p, i })).filter(o => o.p.day === k).map(({ p, i }) => {
      const y = min(p.from), h = p.to ? min(p.to) - y : 22, open = p.mentor || p.guests, tag = open ? 'button' : 'div';
      const tt = t => t ? `<i class="tt"> ${esc(t)}</i>` : '';
      const time = /^\d/, names = p.guests?.map(([u, n, t]) => time.test(u) ? `<span>${esc(n)}</span>` : `<span class="u">${esc(u)}</span>${n ? `<span>${esc(n)}${tt(t)}</span>` : ''}`);
      const sub = p.mentor ? [`<span>${esc(mentor(p.mentor).name)}${tt(mentor(p.mentor).role.split('／')[0])}</span>`] : h < 35 ? [] : names || (p.note ? [`<span>${esc(p.note)}</span>`] : []);
      const live = now >= new Date(`${d.iso}T${p.from}:00+08:00`) && p.to && now < new Date(`${d.iso}T${p.to}:00+08:00`);
      return `<${tag} ${open ? 'type="button" aria-pressed="false"' : ''} class="b ${p.type}${h < 35 ? ' tiny' : ''}${live ? ' now' : ''}" data-i="${i}" data-type="${p.type}" title="${esc(p.title)}" style="--y:${y};--h:${h};--i:${i % 9}"><time>${p.from}${p.to && h >= 35 ? '–' + p.to : ''}</time><b>${esc(p.title)}</b>${sub.join('')}</${tag}>`;
    }).join('')}</div></div>`).join('');

const setDay = k => { gel.dataset.day = k; press($$('#days button'), $$('#days button')[k]); };
$('#days').innerHTML = D.days.map((d, k) => `<button type="button" data-k="${k}">${d.date}</button>`).join('');
$$('#days button').forEach(b => b.onclick = () => { setDay(+b.dataset.k); });
const today = D.days.findIndex(d => tpDay(new Date(d.iso + 'T09:00:00+08:00')) === tpDay(now)); setDay(Math.max(0, today));
$$('#types button').forEach(b => b.onclick = () => { press($$('#types button'), b); $$('.b').forEach(x => x.classList.toggle('dim', !!b.dataset.t && x.dataset.type !== b.dataset.t)); });

function pick(i, open) {
  const p = D.program[i], m = p.mentor && mentor(p.mentor); press($$('button.b'), $(`.b[data-i="${i}"]`));
  detail.innerHTML = `<button type="button" class="close">關閉</button><p class="when">${when(p)}</p><h3>${esc(p.full || p.title)}</h3>${p.desc ? `<p>${esc(p.desc)}</p>` : m ? '<p>課程大綱準備中，先認識這位業師。</p>' : ''}${p.guests ? `<p class="lab">${esc(p.label)}</p><dl class="guests">${p.guests.map(([a, b, c]) => `<div><dt>${esc(a)}</dt><dd>${esc(b || '')}${c ? `<small>${esc(c)}</small>` : ''}</dd></div>`).join('')}</dl>` : ''}${p.points?.length ? `<ul>${p.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${m ? `<button type="button" class="who">${dish(m)}<span><b>${esc(m.name)}</b><small>${esc(m.role)}｜${esc(m.org)}</small></span></button>` : ''}`;
  detail.classList.add('swap'); detail.classList.toggle('open', !!open);
  $('.close', detail).onclick = () => { detail.classList.remove('open'); $(`.b[data-i="${i}"]`).focus({ preventScroll: true }); };
  if (m) $('.who', detail).onclick = () => { detail.classList.remove('open'); meet(m.id); $('#mentors').scrollIntoView(); };
}
$$('button.b').forEach(b => b.onclick = () => pick(+b.dataset.i, true));
pick(D.program.findIndex(p => p.mentor), false);

/* 業師 */
$('#dishes').innerHTML = D.mentors.map(m => `<button type="button" data-id="${m.id}">${dish(m)}${esc(m.name)}</button>`).join('');
function meet(id) {
  const m = mentor(id), i = D.program.findIndex(p => p.mentor === id), p = D.program[i]; press($$('#dishes button'), $(`#dishes [data-id="${id}"]`));
  $('#slide').innerHTML = `<div class="frost"><b>${esc(m.name)}</b><span>${esc(m.role)}</span><span>${esc(m.org)}</span></div><div class="body swap"><p>${esc(m.bio)}</p>${p ? `<div class="lec"><p>${esc(p.full || p.title)}<small>${when(p)}</small></p><button type="button" class="btn small">看課程內容</button></div>` : ''}</div>`;
  const b = $('#slide .btn'); if (b) b.onclick = () => { setDay(p.day); $('#program').scrollIntoView(); pick(i, true); };
}
$$('#dishes button').forEach(b => b.onclick = () => meet(b.dataset.id)); meet(D.mentors[0].id);

/* 團隊 */
if (D.showTeam) {
  $('#team-note').textContent = `第五屆由 ${D.team.reduce((n, g) => n + g.people.length, 0)} 位夥伴一起籌備。`;
  $('#groups').innerHTML = D.team.map(g => `<div><h3>${esc(g.group)}</h3><ul>${g.people.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>`).join('');
} else $('#groups').hidden = true;

/* 歷年回顧：DNA */
{
  const cv = $('#dna'), x = cv.getContext('2d'), eds = D.editions, sel = { i: 3, f: 3 }; let w, h, left0, span, ph = 0, vis = false, raf = 0, last = 0;
  $('#eds').innerHTML = eds.map(e => `<button type="button">${esc(e.n)}</button>`).join('');
  const btn = $$('#eds button');
  const show = i => {
    const e = eds[i], el = $('#ed'); sel.i = i; press(btn, btn[i]); el.className = `ed glass swap ${e.text ? 'e' + (i + 1) : 'empty'}`;
    el.innerHTML = e.text ? `<div class="pic"><img src="${esc(e.logo)}" alt="${esc(e.n)}標誌"></div><div class="txt"><h3>${esc(e.n)}</h3><p class="d">${esc(e.date)}</p><p>${esc(e.text)}</p><dl>${e.facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>`
      : `<div><h3>${esc(e.n)}</h3><p>這一屆的照片與紀錄整理中。如果你參加過，歡迎來信分享：ycbscamp@gmail.com</p></div>`;
    kick();
  };
  const size = () => { w = cv.clientWidth; h = cv.clientHeight; const e = $('#eds').getBoundingClientRect(); left0 = e.left - cv.getBoundingClientRect().left; span = e.width; const d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); };
  function draw(t) {
    raf = 0; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    const still = calm || window.SCENE.paused; if (!still) ph += dt * .4;
    sel.f += (sel.i - sel.f) * (calm ? 1 : Math.min(1, dt * 7));
    x.clearRect(0, 0, w, h); const gap = Math.max(17, w / 64), n = Math.ceil(w / gap) + 2, A = h * .36, m = h / 2, r = Math.max(4, h * .034), fx = left0 + span * (sel.f + .5) / 5;
    const beads = [];
    for (let i = -1; i < n; i++) {
      const X = i * gap, a = i * .3 + ph, s = Math.sin(a), c = Math.cos(a), hot = Math.exp(-(((X - fx) / (w * .055)) ** 2)), amp = A * (1 + hot * .22);
      x.lineWidth = 2 + hot * 2.5; x.strokeStyle = `rgba(${244 - 20 * (1 - hot)},${231 - 30 * (1 - hot)},${215 - 130 * hot},${.28 + hot * .65})`;
      x.beginPath(); x.moveTo(X, m + s * amp); x.lineTo(X, m - s * amp); x.stroke();
      beads.push([X, m + s * amp, c, hot], [X, m - s * amp, -c, hot]);
    }
    beads.sort((a, b) => a[2] - b[2]);
    for (const [X, Y, z, hot] of beads) {
      const q = r * (1 + z * .4) * (1 + hot * .5), k = .5 + z * .5, col = hot > .35 ? [244, 231, 85] : [217, 194, 216], b = .45 + k * .55;
      x.fillStyle = `rgb(${col.map(v => v * b | 0)})`; x.beginPath(); x.arc(X, Y, q, 0, 7); x.fill();
      if (z > -.2) { x.fillStyle = `rgba(255,255,255,${.75 * k})`; x.beginPath(); x.arc(X - q * .3, Y - q * .35, q * .3, 0, 7); x.fill(); }
    }
    if (vis && (!still || Math.abs(sel.i - sel.f) > .01)) kick();
  }
  function kick() { raf ||= requestAnimationFrame(draw); }
  btn.forEach((b, i) => b.onclick = () => show(i));
  const io = new IntersectionObserver(es => { vis = es[0].isIntersecting; kick(); }); io.observe(cv);
  const ro = new ResizeObserver(() => { size(); kick(); }); ro.observe(cv);
  addEventListener('scene-toggle', kick);
  size(); show(3);
}
}
