// Draws the course from the data in videos.js and lessons/*.js.
{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DOCS = 'https://laravel.com/docs/ai-sdk';
  const LARA = 'https://laracasts.com/series/the-batteries-included-ai-toolkit';
  const main = $('#main');
  const lessons = COURSE.flatMap((line) => line.lessons.map((l) => Object.assign(l, { line })));
  const byId = Object.fromEntries([SETUP, ...lessons].map((l) => [l.id, l]));
  const order = [SETUP, ...lessons];

  const clock = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
  };
  const mins = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min` : `${Math.round(s / 60)} min`);

  // A video that starts partway counts only its useful part: up to `until`, or to the next chapter.
  const clip = (v) => {
    const d = VIDEOS[v.yt];
    if (!v.at) return d.sec;
    return (v.until || d.ch.map((c) => c[1]).find((t) => t > v.at) || d.sec) - v.at;
  };
  const length = (l) => (l.videos[0] ? `${mins(Math.max(60, clip(l.videos[0])))} video` : 'Reading');

  /* ---------- Saved progress (this browser only) ---------- */
  const KEY = 'laravel-ai-course';
  let saved = { done: [], last: null };
  try { saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };
  const isDone = (id) => saved.done.includes(id);
  const doneCount = () => lessons.filter((l) => isDone(l.id)).length;

  /* ---------- Code colours ---------- */
  const WORDS = 'abstract|array|as|async|await|bool|break|catch|class|const|continue|echo|else|extends|false|float|fn|for|foreach|function|if|implements|instanceof|int|let|match|namespace|new|null|private|protected|public|readonly|return|self|static|string|this|throw|true|try|use|void|while';
  const PHP = new RegExp([
    String.raw`(\/\/[^\n]*|\/\*[\s\S]*?\*\/)`,
    String.raw`(<<<'PROMPT'[\s\S]*?\n\s*PROMPT|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")`,
    String.raw`(\$\w+)`,
    String.raw`\b(${WORDS})\b`,
    String.raw`\b([A-Z]\w*)\b`,
    String.raw`\b(\w+)(?=\()`,
    String.raw`\b(\d[\d_.]*)\b`,
  ].join('|'), 'g');
  const colour = (src, lang) => {
    if (lang === 'bash' || lang === 'html') return esc(src);
    const css = ['c', 's', 'v', 'k', 't', 'f', 'n'];
    let out = '', at = 0;
    for (const m of src.matchAll(PHP)) {
      out += esc(src.slice(at, m.index));
      out += `<span class="${css[m.slice(1).findIndex((x) => x !== undefined)]}">${esc(m[0])}</span>`;
      at = m.index + m[0].length;
    }
    return out + esc(src.slice(at));
  };
  const example = (kind, x) => x ? `<div class="out"><p><b>Example ${kind}</b>${x.for ? esc(x.for) : ''}</p><pre tabindex="0"><code>${esc(x.text)}</code></pre></div>` : '';
  const codeBlock = (c) => `<div class="file"><header><div><b>${esc(c.file)}</b>${c.note ? `<p>${esc(c.note)}</p>` : ''}</div><button class="copy">Copy</button></header><pre tabindex="0"><code>${colour(c.src, c.lang)}</code></pre>${c.about ? `<div class="out"><p class="about"><b>Details</b>${esc(c.about)}</p></div>` : ''}${example('input', c.in)}${example('output', c.out)}</div>`;
  const section = (x) => `<h3>${x.name}</h3><div class="prose">${x.text}</div>${x.code.map(codeBlock).join('')}`;

  /* ---------- Video player ---------- */
  const link = (yt, at) => `https://www.youtube.com/watch?v=${yt}${at ? `&t=${at}s` : ''}`;
  const player = (v) => {
    const d = VIDEOS[v.yt];
    const start = v.at || 0;
    const chapters = d.ch.map(([name, t]) => `<li><button data-seek="${t}"${start && t === start ? ' class="here"' : ''}><time>${clock(t)}</time><span>${esc(name)}</span></button></li>`).join('');
    return `<div class="watch${chapters ? '' : ' solo'}" data-yt="${v.yt}">
      <div class="slot"><div class="player"><button class="poster" data-seek="${start}" aria-label="Play ${esc(d.title)}"><img src="https://i.ytimg.com/vi/${v.yt}/hqdefault.jpg" alt=""><span>Play${start ? ` from ${clock(start)}` : ''}</span></button></div></div>
      ${chapters ? `<div class="chaps"><ol aria-label="Chapters">${chapters}</ol></div>` : ''}
    </div>
    <p class="meta"><strong>${esc(d.title)}</strong><br>${esc(d.by)}, ${mins(d.sec)}. ${v.note ? esc(v.note) + ' ' : ''}<a href="${link(v.yt, start)}" target="_blank" rel="noopener">Open on YouTube</a></p>`;
  };
  let watcher;
  const play = (watch, at) => {
    // YouTube refuses to play inside a page opened straight from disk.
    if (location.protocol === 'file:') return void window.open(link(watch.dataset.yt, at), '_blank', 'noopener');
    const box = $('.player', watch);
    box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${watch.dataset.yt}?autoplay=1&rel=0&start=${at}" title="Video player" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><button class="shut">Close video</button>`;
    $$('.here', watch).forEach((b) => b.classList.remove('here'));
    $(`.chaps [data-seek="${at}"]`, watch)?.classList.add('here');
    // Keep the video on screen while you read the code below it.
    watcher?.disconnect();
    const slot = $('.slot', watch);
    watcher = new IntersectionObserver(([e]) => slot.classList.toggle('dock', !e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0.15 });
    watcher.observe(slot);
  };

  /* ---------- Pages ---------- */
  const dot = '<span class="dot"></span>';
  const drawNav = (now) => {
    const item = (id, name, cls = '') => `<a href="#${id}"${now === id ? ' aria-current="page"' : ''} class="${cls}">${dot}<b>${name}</b></a>`;
    const page = (id, name) => `<a href="#${id}"${now === id ? ' aria-current="page"' : ''}><b>${name}</b></a>`;
    $('#nav').innerHTML = page('', 'Course map') + page('videos', 'All videos') + page('changes', 'Fix old video code') + page('setup', 'Set up your project') +
      COURSE.map((line) => `<section class="${line.color}"><h2>${line.name}</h2><ol>${line.lessons.map((l) => `<li>${item(l.id, l.title, isDone(l.id) ? 'done' : '')}</li>`).join('')}</ol></section>`).join('');
  };

  const home = () => {
    const n = doneCount();
    const next = (saved.last && !isDone(saved.last) && byId[saved.last]) || (n || isDone('setup') ? lessons.find((l) => !isDone(l.id)) : SETUP);
    const row = (l) => `<a class="row${isDone(l.id) ? ' done' : ''}" href="#${l.id}">${dot}<b>${l.title}</b><span>${length(l)}</span></a>`;
    const leg = (line, i) => `<section class="leg ${line.color}${i === 2 ? ' in' : ''}"><h2>${line.name}</h2><p>${line.blurb}</p>${line.lessons.map(row).join('')}</section>`;
    main.innerHTML = `<div class="home pad">
      <div class="top"><div><h1>Learn the Laravel AI SDK</h1><p>24 features, each with a plain explanation and sample code, and a video for nearly all of them. Follow the line from the top, or jump to any stop.</p></div>
      <div class="${next?.line?.color || 'red'}"><p class="sofar">${n ? `${n} of ${lessons.length} lessons done` : 'New here? Start with the setup.'}</p><a class="go" href="#${next ? next.id : 'videos'}">${next ? `${n || saved.last ? 'Continue' : 'Start'}: ${next.title}` : 'All done. Rewatch a video'}</a></div></div>
      <div class="map"><svg aria-hidden="true"></svg><div>${leg(COURSE[0], 0)}</div><div>${COURSE.slice(1).map((l, i) => leg(l, i + 1)).join('')}</div></div>
      <div class="tail">
        <div><h2>Prefer to watch first?</h2><p>Ship AI with Laravel builds one support app in 11 short episodes, about two hours in all.</p><a href="#videos">Go to all videos</a></div>
        <div><h2>Code from a video fails?</h2><p>Many videos were made before SDK 1.0. See what was renamed and how to fix it.</p><a href="#changes">See the changes</a></div>
        <div><h2>Need the full reference?</h2><p>These lessons cover the main path. The official docs list every option.</p><a href="${DOCS}" target="_blank" rel="noopener">Laravel AI SDK docs</a></div>
      </div></div>`;
    const map = $('.map');
    const draw = () => drawMap(map);
    new ResizeObserver(draw).observe(map);
    document.fonts?.ready.then(draw);
  };

  // One continuous line through every stop, turning only at 45 degrees.
  const drawMap = (map) => {
    if (!map.isConnected) return;
    const o = map.getBoundingClientRect();
    const legs = $$('.leg', map).map((leg) => ({
      color: leg.classList[1],
      pts: $$('.dot', leg).map((d) => { const r = d.getBoundingClientRect(); return [r.left + r.width / 2 - o.left, r.top + r.height / 2 - o.top]; }),
    }));
    let out = '';
    legs.forEach((leg, i) => {
      const [x, top] = leg.pts[0], [, end] = leg.pts.at(-1), next = legs[i + 1];
      let d = `M${x} ${top}V${end}`;
      if (next) {
        const [nx, ny] = next.pts[0];
        if (ny < end) {
          // Up the gap between the two columns
          const mid = nx - 56, c = 22, low = end + 40, high = ny - 34;
          d += `V${low - c}l${c} ${c}H${mid - c}l${c} ${-c}V${high + c}l${c} ${-c}H${nx - c}l${c} ${c}V${ny}`;
        } else {
          const dx = nx - x;
          d += `V${end + 22}l${dx} ${Math.abs(dx)}V${ny}`;
        }
      }
      out = `<g class="${leg.color}"><path d="${d}"/></g>` + out;
    });
    $('svg', map).innerHTML = out;
  };

  const lessonPage = (l) => {
    const i = order.indexOf(l), prev = order[i - 1], next = order[i + 1];
    const line = l.line, color = line ? line.color : 'plain';
    const parts = [];
    const add = (id, name, html) => html && parts.push({ id, name, html });

    const casts = (l.laracasts || []).map((n) => {
      const e = LARACASTS[n - 1];
      return `<li><a href="${LARA}/episodes/${n}" target="_blank" rel="noopener"><b>${esc(e.title)}</b><span>Laracasts ${n}, ${mins(e.sec)}, ${e.free ? 'free' : 'subscription'}</span></a></li>`;
    }).join('');
    const reads = (l.reads || []).map((r) => `<li><a href="${r.u}" target="_blank" rel="noopener"><b>${esc(r.t)}</b><span>Article</span></a></li>`).join('');
    const picks = l.videos.length > 1 ? `<div class="picks">${l.videos.map((v, n) => `<button data-pick="${n}" aria-pressed="${!n}">${esc(VIDEOS[v.yt].by)}, ${mins(VIDEOS[v.yt].sec)}</button>`).join('')}</div>` : '';
    const warn = l.changed ? `<div class="warn"><b>Changed since the videos</b>${l.changed}</div>` : '';
    if (l.videos.length) add('watch', 'Watch', `${picks}<div id="stage">${player(l.videos[0])}</div>${warn}${casts || reads ? `<ul class="also">${casts}${reads}</ul>` : ''}`);
    add('what', 'What it is', `<div class="prose">${l.what}</div>${l.videos.length ? '' : '<p class="meta">Your guide lists no video for this feature, so this lesson is reading only.</p>'}`);
    add('how', 'How it works', `<ol class="steps">${l.how.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`);
    add('code', 'Sample code', `<p>Under each sample you'll find an example of what goes in and what comes back. AI replies, IDs and token counts will differ when you run it.</p>` + l.code.map(codeBlock).join(''));
    if (l.ways) add('ways', l.ways.title, `<p>${l.ways.intro}</p>${l.ways.items.map(section).join('')}`);
    if (l.table) add('compare', l.table.title || 'At a glance', `<div class="scroll"><table><thead><tr>${l.table.head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${l.table.rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    // A tip is one line of text, or a longer one shaped like the items in l.ways.
    const tips = l.tips.some((t) => t.name) ? l.tips.map(section).join('') : `<ul class="tips">${l.tips.map((t) => `<li>${t}</li>`).join('')}</ul>`;
    add('tips', 'Good to know', `${tips}${l.videos.length ? '' : (reads ? `<ul class="also">${reads}</ul>` : '')}`);
    add('quiz', 'Check yourself', l.quiz.map((q, n) => `<fieldset data-q="${n}"><legend>${esc(q.q)}</legend>${q.a.map((a, k) => `<button class="opt" data-a="${k}">${esc(a)}</button>`).join('')}<p class="why" aria-live="polite"></p></fieldset>`).join(''));
    add('try', 'Try it', `<div class="task"><p>${l.task}</p></div>`);

    main.innerHTML = `<article class="${color}">
      <div class="field pad"><p class="where">${line ? `${line.name}, lesson ${line.lessons.indexOf(l) + 1} of ${line.lessons.length}` : 'Before you start'}</p><h1>${l.title}</h1><p>${l.tag}</p></div>
      <div class="cols pad"><div class="body">${parts.map((p) => `<section id="s-${p.id}"><h2>${p.name}</h2>${p.html}</section>`).join('')}
        <div class="end"><button class="go" id="finish">${isDone(l.id) ? (next ? `Next: ${next.title}` : 'Back to the map') : (next ? `Mark done, then ${next.title}` : 'Mark done and finish')}</button>
          ${isDone(l.id) ? '<button class="quiet" id="undo">Mark as not done</button>' : ''}
          ${prev ? `<a class="quiet" href="#${prev.id}">Back to ${prev.title}</a>` : ''}
          <a class="quiet" href="${DOCS}#${l.docs}" target="_blank" rel="noopener">${l.docsLabel || 'Official docs'}</a></div>
      </div><nav class="toc" aria-label="On this page">${parts.map((p) => `<button data-to="s-${p.id}">${p.name}</button>`).join('')}</nav></div></article>`;

    $('#finish').onclick = () => { if (!isDone(l.id)) { saved.done.push(l.id); save(); } location.hash = next ? next.id : ''; };
    if ($('#undo')) $('#undo').onclick = () => { saved.done = saved.done.filter((x) => x !== l.id); save(); route(true); };
    $$('[data-pick]').forEach((b) => (b.onclick = () => {
      watcher?.disconnect();
      $('#stage').innerHTML = player(l.videos[b.dataset.pick]);
      $$('[data-pick]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    }));
    $$('fieldset').forEach((f) => {
      const q = l.quiz[f.dataset.q];
      $$('.opt', f).forEach((b) => (b.onclick = () => {
        const right = +b.dataset.a === q.c;
        $$('.opt', f).forEach((x, k) => { x.disabled = true; if (k === q.c) x.classList.add('yes'); });
        if (!right) b.classList.add('no');
        $('.why', f).innerHTML = `<b>${right ? 'Correct.' : 'Not quite.'}</b> ${esc(q.why)}`;
      }));
    });
    saved.last = l.id; save();
  };

  const videosPage = () => {
    const all = Object.entries(VIDEOS);
    const ship = all.filter(([, v]) => v.ep).sort((a, b) => a[1].ep - b[1].ep);
    const rest = all.filter(([, v]) => !v.ep);
    const total = (l) => mins(l.reduce((n, [, v]) => n + v.sec, 0));
    const item = ([id, v]) => `<li><button data-video="${id}"><b>${v.ep ? `${v.ep}. ` : ''}${esc(v.title)}</b><span>${mins(v.sec)}</span></button></li>`;
    main.innerHTML = `<div class="page pad red"><h1>All videos</h1>
      <p>The groups follow the viewing order your guide suggests. Pick a video and it plays here.</p>
      <div id="stage">${player({ yt: saved.video && VIDEOS[saved.video] ? saved.video : ship[0][0] })}</div>
      <h2>First: Ship AI with Laravel</h2><p>One support app, built from start to finish in ${total(ship)}. Free, from Laravel News.</p><ul class="list">${ship.map(item).join('')}</ul>
      <h2>Then: The Batteries-Included AI Toolkit</h2><p>Goes deeper on cost control, guardrails and MCP. Laracasts doesn't allow its player on other sites, so these open in a new tab. The first three are free.</p>
      <ul class="list">${LARACASTS.map((e) => `<li><a href="${LARA}/episodes/${e.n}" target="_blank" rel="noopener"><b>${e.n}. ${esc(e.title)}</b><span>${mins(e.sec)}${e.free ? ', free' : ''}</span></a></li>`).join('')}</ul>
      <h2>Last: single topics and talks</h2><p>For sub-agents, approvals, classification, images and audio, plus two long overviews by Taylor Otwell.</p><ul class="list">${rest.map(item).join('')}</ul></div>`;
    const mark = (id) => $$('[data-video]').forEach((b) => (b.dataset.video === id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    mark($('.watch').dataset.yt);
    $$('[data-video]').forEach((b) => (b.onclick = () => {
      saved.video = b.dataset.video; save();
      $('#stage').innerHTML = player({ yt: saved.video });
      mark(saved.video);
      $('#stage').scrollIntoView({ block: 'center' });
      play($('.watch'), 0);
    }));
  };

  const CHANGES = [
    ['Token names', 'Input now counts cached tokens too, so price cached and fresh tokens separately.', '$response->usage->promptTokens;\n$response->usage->completionTokens;', '$response->usage->inputTokens;\n$response->usage->outputTokens;', 'usage'],
    ['Agent middleware', 'It used to wrap the whole question. Now it wraps each step, so it can run several times.', 'use Laravel\\Ai\\Prompts\\AgentPrompt;\n\npublic function handle(\n    AgentPrompt $prompt, Closure $next\n) {\n    return $next($prompt);\n}', 'use Laravel\\Ai\\PendingStep;\n\npublic function handle(\n    PendingStep $step, Closure $next\n) {\n    return $next($step);\n}', 'middleware'],
    ['Embedding token count', 'Embeddings now report usage the same way as everything else.', '$response->tokens;', '$response->usage->inputTokens;', 'embeddings'],
    ['Vercel stream protocol', 'The first true or false argument is gone.', '->usingVercelDataProtocol(true, \'msg_1\')', '->usingVercelDataProtocol(\'msg_1\')', 'streaming'],
    ['Stored conversations', 'This only matters if you read the table yourself or are upgrading an older app. Upgrading also needs a migration.', '$message->tool_calls;\n$message->tool_results;', '$message->steps;', 'memory'],
  ];
  const changesPage = () => {
    main.innerHTML = `<div class="page pad amber"><h1>Fix old video code</h1>
      <p>SDK 1.0 renamed several things, and most videos were recorded before it. If you copy code from a video and it fails, look here first. The samples in these lessons already use the new form.</p>
      ${CHANGES.map(([t, d, a, b, id]) => `<h2>${t}</h2><p>${d} <a href="#${id}">See the lesson</a></p><div class="duo">${codeBlock({ file: 'In the video', src: a })}${codeBlock({ file: 'Use this now', src: b })}</div>`).join('')}
      <h2>Two more to know</h2>
      <ul class="tips"><li><code>laravel/mcp</code> must be version 1.0 or newer.</li><li><code>continueLastConversation()</code> now finds the last chat with that agent, not with any agent.</li></ul>
      <p><a href="https://github.com/laravel/ai/blob/HEAD/UPGRADE.md" target="_blank" rel="noopener">Read the full upgrade guide</a></p></div>`;
  };

  /* ---------- Search ---------- */
  const plain = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' '); };
  const index = order.flatMap((l) => {
    const e = (where, text, to, weight) => ({ l, where, text, to, weight, low: text.toLowerCase() });
    return [
      e('', l.title, null, 100), e('', l.tag, null, 60), e('What it is', plain(l.what), 's-what', 30),
      ...l.how.map(([a, b]) => e('How it works', `${a}. ${plain(b)}`, 's-how', 20)),
      ...(l.ways ? l.ways.items.flatMap((w) => [e(l.ways.title, `${w.name}. ${plain(w.text)}`, 's-ways', 25), ...w.code.map((c) => e(c.file, c.src.replace(/\s+/g, ' '), 's-ways', 15))]) : []),
      ...l.tips.flatMap((t) => t.name ? [e('Good to know', `${t.name}. ${plain(t.text)}`, 's-tips', 20), ...t.code.map((c) => e(c.file, c.src.replace(/\s+/g, ' '), 's-tips', 15))] : e('Good to know', plain(t), 's-tips', 20)),
      ...l.code.map((c) => e(c.file, c.src.replace(/\s+/g, ' '), 's-code', 15)),
      ...l.code.filter((c) => c.about || c.in).map((c) => e(`Input, ${c.file}`, `${c.about || ''} ${c.in ? c.in.text : ''}`.replace(/\s+/g, ' ').trim(), 's-code', 10)),
      ...l.code.filter((c) => c.out).map((c) => e(`Output, ${c.file}`, c.out.text.replace(/\s+/g, ' '), 's-code', 10)),
      ...l.videos.flatMap((v) => VIDEOS[v.yt].ch.map(([n]) => e('Video chapter', n, 's-watch', 12))),
    ];
  });
  const dlg = $('#search'), q = $('#q'), hits = $('#hits');
  let on = 0;
  const snip = (text, word) => {
    const i = Math.max(0, text.toLowerCase().indexOf(word)), from = Math.max(0, i - 36);
    return `${from ? '... ' : ''}${esc(text.slice(from, i))}<mark>${esc(text.slice(i, i + word.length))}</mark>${esc(text.slice(i + word.length, i + 90))}`;
  };
  const find = () => {
    const words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    on = 0;
    if (!words.length) { hits.innerHTML = order.map((l) => `<a class="${l.line?.color || 'plain'}" href="#${l.id}"><b>${l.title}</b></a>`).join(''); return pick(); }
    const best = new Map();
    for (const e of index) {
      if (!words.every((w) => e.low.includes(w) || e.l.title.toLowerCase().includes(w)) || !words.some((w) => e.low.includes(w))) continue;
      const b = best.get(e.l.id);
      if (!b) best.set(e.l.id, { e, score: e.weight }); else { b.score += 1; if (e.weight > b.e.weight) { b.score += e.weight - b.e.weight; b.e = e; } }
    }
    const found = [...best.values()].sort((a, b) => b.score - a.score);
    hits.innerHTML = found.map(({ e }) => {
      const w = words.find((x) => e.low.includes(x));
      const small = e.weight === 100 ? esc(e.l.tag) : `${e.where ? esc(e.where) + ': ' : ''}${snip(e.text, w)}`;
      return `<a class="${e.l.line?.color || 'plain'}" href="#${e.l.id}" data-jump="${e.to || ''}"><b>${e.l.title}</b><small>${small}</small></a>`;
    }).join('') || '<p>Nothing found. Try one shorter word.</p>';
    pick();
  };
  const pick = () => $$('a', hits).forEach((a, i) => { a.classList.toggle('on', i === on); if (i === on && on) a.scrollIntoView({ block: 'nearest' }); });
  const openSearch = () => { document.body.classList.remove('open'); if (!dlg.open) dlg.showModal(); q.select(); find(); };
  let jump = null;
  q.oninput = find;
  q.onkeydown = (e) => {
    const n = $$('a', hits).length;
    if (e.key === 'ArrowDown') { e.preventDefault(); on = Math.min(on + 1, n - 1); pick(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); on = Math.max(on - 1, 0); pick(); }
    if (e.key === 'Enter') { e.preventDefault(); $$('a', hits)[on]?.click(); }
  };
  hits.onclick = (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    jump = a.dataset.jump || null; dlg.close();
    if (a.hash === location.hash) { e.preventDefault(); land(); }
  };
  dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
  const land = () => { const el = jump && document.getElementById(jump); jump = null; el ? el.scrollIntoView() : scrollTo(0, 0); };

  /* ---------- Routing and events ---------- */
  const route = (stay) => {
    const id = location.hash.slice(1);
    if (id === 'main') return;
    watcher?.disconnect();
    document.body.classList.remove('open'); $('#menu').setAttribute('aria-expanded', false);
    const l = byId[id];
    if (l) lessonPage(l); else if (id === 'videos') videosPage(); else if (id === 'changes') changesPage(); else home();
    drawNav(l || ['videos', 'changes'].includes(id) ? id : '');
    document.title = `${l ? l.title + ' - ' : ''}Laravel AI SDK course`;
    const cur = $('#nav [aria-current]'), side = $('#side');
    if (cur) { const y = cur.offsetTop; if (y < side.scrollTop + 60 || y > side.scrollTop + side.clientHeight - 80) side.scrollTop = y - side.clientHeight / 2; }
    if (stay !== true) land();
  };
  addEventListener('hashchange', route);
  $('#find').onclick = $('#find-small').onclick = openSearch;
  $('#menu').onclick = () => $('#menu').setAttribute('aria-expanded', document.body.classList.toggle('open'));
  $('#skip').onclick = (e) => { e.preventDefault(); main.focus(); };
  addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
    if ((e.key === '/' && !typing) || (e.key === 'k' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); openSearch(); }
    if (e.key === 'Escape') document.body.classList.remove('open');
  });
  addEventListener('click', (e) => {
    const t = e.target;
    if (document.body.classList.contains('open') && !t.closest('#side,#menu')) { document.body.classList.remove('open'); $('#menu').setAttribute('aria-expanded', false); }
    const seek = t.closest('[data-seek]');
    if (seek) return play(seek.closest('.watch'), +seek.dataset.seek);
    if (t.closest('.shut')) {
      const w = t.closest('.watch'); watcher?.disconnect();
      const y = byId[location.hash.slice(1)]?.videos.find((v) => v.yt === w.dataset.yt) || { yt: w.dataset.yt };
      $('#stage').innerHTML = player(y); return;
    }
    const to = t.closest('[data-to]');
    if (to) return document.getElementById(to.dataset.to).scrollIntoView({ behavior: 'smooth' });
    const copy = t.closest('.copy');
    if (copy) navigator.clipboard.writeText($('code', copy.closest('.file')).textContent).then(() => 'Copied', () => 'Select it instead').then((m) => { copy.textContent = m; setTimeout(() => (copy.textContent = 'Copy'), 1500); });
  });
  route();
}
