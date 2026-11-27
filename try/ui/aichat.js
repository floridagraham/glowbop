/* 🤖 Nov 25, 2026 (Graham: "chat with GlowBop through my own LLM ... ask it what the problems are and control it by chat").
   Ask GlowBop: the chat panel. Self-contained (own CSS, own icons) so it survives a console redesign. Talks only to
   /api/ai/* (aichat.py). Every change the assistant wants shows a card with Do it / No; nothing changes until someone taps
   Do it. Keys are typed on the laptop only and never come back here.

   For pages (console v2):
     GBAI.open() / GBAI.close() / GBAI.send(text)   the chat panel
     GBAI.listen({field, button, onnote, onstop})    one mic for any text box: stays on until stopped, never sends by itself;
                                                     call it again (mic tap) to stop and keep the words
     GBAI.stopListening(true)                        call before sending a box's text (Send / Enter): stops the mic, leaves the box alone
     GBAI.mountSettings(el)                          draws the "Talk to GlowBop" settings section into el (for the Settings page)
     GBAI.openSettings = fn                          set this and the chat's gear (and "Settings" links) call it instead of
                                                     showing settings inside the chat panel
     window event 'gbai-close' / GBAI.onclose        the chat closed (put focus back on your Ask field)
     CSS variables (optional, on any ancestor of a mounted section): --gbai-acc --gbai-bg2 --gbai-text --gbai-muted --gbai-line
     --gbai-ok --gbai-no --gbai-code */
(function () {
  'use strict';
  if (new URLSearchParams(location.search).get('embed')) return;          // not inside the Vibes app's embedded screens
  if (window.GBAI) return;

  const V = (n, d) => `var(--gbai-${n},${d})`;
  const ACC = V('acc', '#33d6ff'), BG2 = V('bg2', '#0d0a1a'), TXT = V('text', '#f4ecff'), MUT = V('muted', '#cc99ff'),
    LINE = V('line', '#9b3dff88'), OK = V('ok', '#3ce08a'), NO = V('no', '#ff3d9a'), CODE = V('code', '#ffcc66');
  const CSS = `
#aiFab{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:1390;width:56px;height:56px;border-radius:12px;
  border:1px solid #33d6ff;background:#05040a;color:#33d6ff;display:flex;align-items:center;justify-content:center;cursor:pointer;
  box-shadow:0 0 18px #33d6ff40}
#aiFab svg{width:28px;height:28px}
#aiFab:focus-visible,:is(#aiPanel,.aiSet) :is(button,textarea,input,pre):focus-visible{outline:2px solid ${ACC};outline-offset:2px}
#aiPanel{position:fixed;top:0;right:0;bottom:0;width:min(420px,100vw);z-index:1600;background:#05040a;color:#f4ecff;
  border-left:1px solid #33d6ff55;display:flex;flex-direction:column;font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;
  padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) 0;box-sizing:border-box}
#aiPanel[hidden]{display:none}
:is(#aiPanel,.aiSet) *{box-sizing:border-box}
#aiPanel .aiHead{display:flex;align-items:center;gap:8px;padding:10px 10px 10px 16px;border-bottom:1px solid #9b3dff44}
#aiPanel .aiTitle{flex:1;min-width:0}
#aiPanel .aiTitle b{display:block;font:600 20px/1.1 "Saira Condensed",system-ui,sans-serif;letter-spacing:.02em;color:#33d6ff}
#aiPanel .aiTitle span{display:block;font-size:12px;color:#cc99ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#aiPanel .aiIcon{width:44px;height:44px;border-radius:10px;border:1px solid #9b3dff66;background:#0d0a1a;color:#cc99ff;
  display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
#aiPanel .aiIcon svg{width:22px;height:22px}
#aiPanel .aiBody{flex:1;overflow-y:auto;padding:14px 14px 6px;-webkit-overflow-scrolling:touch}
#aiPanel .aiMsg{margin:0 0 12px;padding:10px 12px;border-radius:12px;max-width:92%;word-wrap:break-word}
#aiPanel .aiMsg.me{margin-left:auto;background:#9b3dff2e;border:1px solid #9b3dff88}
#aiPanel .aiMsg.bot{background:#0d0a1a;border:1px solid #33d6ff40}
#aiPanel .aiMsg.err{background:#ff3d9a1f;border:1px solid #ff3d9a99}
#aiPanel .aiMsg ul{margin:6px 0 0;padding-left:20px}
#aiPanel .aiMsg p{margin:0 0 6px}
#aiPanel .aiMsg p:last-child{margin:0}
#aiPanel .aiMsg code{font-family:"Share Tech Mono",ui-monospace,monospace;color:#ffcc66}
#aiPanel .aiSaw{font-size:12px;color:#cc99ff;margin:-6px 0 12px 4px}
#aiPanel .aiCard{margin:0 0 12px;padding:12px;border-radius:12px;border:1px solid #ffb23d;background:#ffb23d14}
#aiPanel .aiCard b{display:block;margin-bottom:10px}
#aiPanel .aiCard .row{display:flex;gap:8px}
#aiPanel .aiCard .done{color:#ffcc66;font-size:13px}
#aiPanel .aiKeyCard{margin:0 0 12px;padding:14px;border-radius:12px;border:1px solid #33d6ff88;background:#0d0a1a}
#aiPanel .aiKeyCard b{display:block;font-size:16px;margin-bottom:6px}
:is(#aiPanel,.aiSet) .aiBtn{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid ${ACC};background:${BG2};color:${ACC};
  font:600 16px/1 "Saira Condensed",system-ui,sans-serif;letter-spacing:.03em;cursor:pointer}
#aiPanel .aiBtn.go{flex:2;min-height:56px;border-radius:12px;background:#3ce08a;border-color:#3ce08a;color:#05040a;font-size:19px}
:is(#aiPanel,.aiSet) .aiBtn.no{border-color:${NO};color:${NO}}
#aiPanel .aiCard .aiBtn.no{flex:1;min-height:56px;border-radius:12px}
:is(#aiPanel,.aiSet) .aiBtn.solid{background:${ACC};color:#05040a}
:is(#aiPanel,.aiSet) .aiBtn:disabled{opacity:.45;cursor:default}
:is(#aiPanel,.aiSet) .aiChips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}
#aiPanel .aiChip{min-height:44px;padding:0 12px;border-radius:8px;border:1px solid #cc99ff88;background:transparent;color:#cc99ff;
  font:500 14px/1 system-ui,sans-serif;cursor:pointer}
#aiPanel .aiBusy{color:#33d6ff;font-size:14px;margin:0 0 12px 4px}
#aiPanel .aiFoot{border-top:1px solid #9b3dff44;padding:8px 10px 10px}
#aiPanel .aiCost{font-size:12px;color:#cc99ff;margin:0 4px 6px;min-height:16px}
#aiPanel .aiIn{display:flex;gap:8px;align-items:flex-end}
#aiPanel textarea{flex:1;resize:none;min-height:44px;max-height:132px;padding:11px 12px;border-radius:10px;border:1px solid #9b3dff88;
  background:#0d0a1a;color:#f4ecff;font:16px/1.35 system-ui,sans-serif}
#aiPanel .aiSend{width:44px;height:44px;border-radius:10px;border:0;background:#33d6ff;color:#05040a;display:flex;align-items:center;
  justify-content:center;cursor:pointer;flex:none}
#aiPanel .aiSend svg,#aiPanel .aiMic svg{width:22px;height:22px}
#aiPanel .aiMic{width:44px;height:44px;border-radius:10px;border:1px solid #33d6ff;background:#0d0a1a;color:#33d6ff;display:flex;
  align-items:center;justify-content:center;cursor:pointer;flex:none}
#aiPanel .aiMic[aria-pressed="true"]{background:#ff3d9a;border-color:#ff3d9a;color:#05040a}
.aiSet{color:${TXT};font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
.aiSet h3{font:600 16px/1.2 "Saira Condensed",system-ui,sans-serif;letter-spacing:.04em;color:${ACC};margin:18px 0 8px;text-transform:uppercase}
.aiSet h3:first-child{margin-top:0}
.aiSet .aiSeg{display:flex;gap:8px;flex-wrap:wrap}
.aiSet .aiSeg button{flex:1 1 0;min-width:96px}
:is(#aiPanel,.aiSet) .aiSeg button[aria-pressed="true"],:is(#aiPanel,.aiSet) .aiTier[aria-pressed="true"]{background:${ACC};color:#05040a}   /* :is() has #aiPanel weight, so match it */
.aiSet .aiTiers{display:flex;flex-direction:column;gap:8px}
.aiSet .aiTier{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:3px;min-height:56px;padding:8px 14px;
  border-radius:12px;border:1px solid ${ACC};background:${BG2};color:${ACC};text-align:left;cursor:pointer}
.aiSet .aiTier b{font:600 18px/1.1 "Saira Condensed",system-ui,sans-serif;letter-spacing:.03em}
.aiSet .aiTier span{font:13px/1.2 system-ui,sans-serif;opacity:.85}
:is(#aiPanel,.aiSet) input{width:100%;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid ${LINE};background:${BG2};color:${TXT};font:16px system-ui,sans-serif}
:is(#aiPanel,.aiSet) .aiNote{font-size:13px;color:${MUT};margin:8px 0}
:is(#aiPanel,.aiSet) .aiOk{font-size:14px;color:${OK};margin:8px 0}
:is(#aiPanel,.aiSet) .aiLink{background:none;border:0;padding:0;color:${ACC};font:inherit;text-decoration:underline;cursor:pointer;min-height:0}
.aiSet .aiCode{margin:8px 0;padding:10px 12px;border-radius:10px;border:1px solid ${LINE};background:${BG2};color:${CODE};
  font:13px/1.4 "Share Tech Mono",ui-monospace,monospace;white-space:pre;overflow-x:auto;user-select:all}
:is(#aiPanel,.aiSet) .aiNote code{font-family:"Share Tech Mono",ui-monospace,monospace;color:${CODE}}
@media (max-width:520px){#aiPanel{border-left:0}}`;

  const IC = {
    chat: '<path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 10h8M8 13.5h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    gear: '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    send: '<path d="M4 12l16-8-6 16-2-6-8-2z" fill="currentColor"/>',
    back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    mic: '<rect x="9" y="3" width="6" height="12" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  };
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const SAW = {get_status: 'status', get_light_health: 'light health', read_engine_log: 'engine log', find_effects: 'effect list', get_tree: 'tree'};
  const ASK = ["What's wrong right now?", 'Why is the Wall slow?', 'Play something calmer', 'Lock Snake on the Wall'];
  const cents = c => c == null ? 'cost unknown' : c < 1 ? 'under 1¢ a question' : 'about ' + Math.round(c) + '¢ a question';

  // tiny, safe markdown: escape first, then **bold**, `code`, "- " bullets, paragraphs
  function md(t) {
    const out = []; let list = null;
    esc(t).split(/\n/).forEach(line => {
      const l = line.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
      const m = /^\s*(?:[-•*]|\d+\.)\s+(.*)$/.exec(l);
      if (m) { if (!list) { list = []; } list.push('<li>' + m[1] + '</li>'); return; }
      if (list) { out.push('<ul>' + list.join('') + '</ul>'); list = null; }
      if (l.trim()) out.push('<p>' + l + '</p>');
    });
    if (list) out.push('<ul>' + list.join('') + '</ul>');
    return out.join('');
  }

  const st = {cid: null, log: [], busy: false, set: null, view: 'chat', cost: null};
  try { Object.assign(st, JSON.parse(sessionStorage.getItem('gbai') || '{}'), {busy: false, view: 'chat'}); } catch (e) {}
  const keep = () => { try { sessionStorage.setItem('gbai', JSON.stringify({cid: st.cid, log: st.log.slice(-60), cost: st.cost})); } catch (e) {} };

  async function call(path, body) {
    try {
      const r = await fetch(path, body ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)} : {});
      const j = await r.json().catch(() => ({}));
      if (!r.ok && !j.error) j.error = 'GlowBop answered ' + r.status + '.';
      return j;
    } catch (e) { return {error: 'Could not reach GlowBop. Is the engine running?'}; }
  }

  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const fab = document.createElement('button');
  fab.id = 'aiFab'; fab.type = 'button'; fab.setAttribute('aria-label', 'Ask GlowBop (AI chat)'); fab.innerHTML = svg('chat');
  const panel = document.createElement('section');
  panel.id = 'aiPanel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Ask GlowBop');
  panel.innerHTML = `
    <div class="aiHead">
      <button class="aiIcon" data-k="back" type="button" aria-label="Back to the chat" hidden>${svg('back')}</button>
      <div class="aiTitle"><b>Ask GlowBop</b><span class="aiWho"></span></div>
      <button class="aiIcon" data-k="new" type="button" aria-label="New chat">${svg('plus')}</button>
      <button class="aiIcon" data-k="gear" type="button" aria-label="Settings for talking to GlowBop">${svg('gear')}</button>
      <button class="aiIcon" data-k="close" type="button" aria-label="Close the chat">${svg('close')}</button>
    </div>
    <div class="aiBody" aria-live="polite"></div>
    <div class="aiFoot">
      <div class="aiCost"></div>
      <form class="aiIn"><textarea rows="1" placeholder="Ask about your lights..." aria-label="Your question"></textarea>
        <button class="aiMic" type="button" data-k="mic" aria-label="Talk instead of typing" aria-pressed="false">${svg('mic')}</button>
        <button class="aiSend" type="submit" aria-label="Send">${svg('send')}</button></form>
    </div>`;
  document.body.appendChild(fab); document.body.appendChild(panel);
  const $ = s => panel.querySelector(s);
  const body = $('.aiBody'), ta = $('textarea'), form = $('form');

  const prov = () => st.set && st.set.providers[st.set.provider];
  const tierOf = (p, m) => p && p.tiers.find(t => t.id === m);

  function who() {
    const s = st.set, p = prov(); if (!s || !p) return '';
    if (p.local) return (s.demo ? 'Demo · ' : '') + 'Local · ' + (s.model || 'no model picked yet');
    const t = tierOf(p, s.model);
    return (s.demo ? 'Demo · ' : '') + p.name + ' · ' + (t ? `${t.label} (${t.name})` : s.model) + (s.keys[s.provider].has_key || s.demo ? '' : ' · no key yet');
  }

  function costLine() {
    if (st.set && st.set.demo) return st.log.length ? 'Demo: free, nothing sent anywhere' : '';
    if (prov() && prov().local) return st.log.length ? 'Local model: free, nothing leaves this laptop' : '';
    if (st.cost == null) return st.log.length ? 'Cost unknown for this model' : '';
    const c = st.cost * 100;
    return 'This chat so far: ' + (c < 1 ? 'under 1¢' : 'about ' + Math.round(c) + '¢');
  }

  // 🔑 Nov 25 (Graham: "how do I get my API key in there"): with no key yet, the key box sits right in the chat
  function keyCard() {
    const s = st.set, p = prov();
    // Nov 25 (v2 quality pass): every choice here is a 44 px key, not an inline text link
    const setKey = label => `<button class="aiBtn" type="button" data-k="settings">${label}</button>`;
    if (s && p && p.local && !s.model) return `<div class="aiKeyCard"><b>Pick a local model to start</b><div class="aiNote">Start LM Studio's server (or Ollama), then pick a model.</div>
      <div class="aiChips">${setKey('Open Talk to GlowBop')}</div></div>`;
    if (!s || !p || s.keys[s.provider].has_key) return '';
    const t = tierOf(p, s.model);
    if (!s.can_set_key)
      return `<div class="aiKeyCard"><b>Add your ${esc(p.name)} key on the laptop</b><div class="aiNote">Open GlowBop on the laptop, then Settings, Talk to GlowBop. Keys never travel over the Wi-Fi. No key? Use a desktop AI app or a local model instead.</div>
        <div class="aiChips">${setKey('Other ways to chat')}</div></div>`;
    return `<div class="aiKeyCard"><b>Add your ${esc(p.name)} key to start</b>
      <input class="aiKey" type="password" placeholder="Paste your ${esc(p.name)} API key" aria-label="${esc(p.name)} API key" autocomplete="off" spellcheck="false">
      <div class="aiNote">Get one at ${esc(p.keys_at)}. Using ${esc(t ? t.label + ' (' + t.name + ')' : s.model)}. Locked with Windows on this laptop and never shown again.</div>
      <div class="aiChips"><button class="aiBtn solid" type="button" data-k="inlinekey">Save key</button>${setKey('Change AI or model')}${setKey('No key? Other ways')}</div>
      <div class="aiNote aiKeyMsg" role="status"></div></div>`;
  }

  function render() {
    $('.aiWho').textContent = who();
    $('[data-k="back"]').hidden = st.view !== 'set';
    $('.aiFoot').hidden = st.view === 'set';
    if (st.view === 'set') { if (!body.contains(panelSet.host)) body.replaceChildren(panelSet.host); drawSet(panelSet); return; }
    let h = '';
    if (!st.log.length) {
      h += `<div class="aiMsg bot"><p>Hi! Ask me what's going on with your lights, or tell me what to play. I look at GlowBop's status, light health and log before I answer.</p><p>Any change shows a card first, and nothing happens until you tap <b>Do it</b>.</p></div>`;
      h += keyCard();
      h += '<div class="aiChips">' + ASK.map(q => `<button class="aiChip" type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('') + '</div>';
    }
    st.log.forEach((m, i) => {
      if (m.r === 'me') h += `<div class="aiMsg me">${md(m.t)}</div>`;
      else if (m.r === 'err') h += `<div class="aiMsg err">${md(m.t)}</div>`;
      else if (m.r === 'card') {
        h += `<div class="aiCard"><b>${esc(m.t)}</b>` + (m.done ? `<div class="done">${esc(m.done)}</div>`
          : `<div class="row"><button class="aiBtn go" type="button" data-ok="1" data-i="${i}">Do it</button><button class="aiBtn no" type="button" data-ok="0" data-i="${i}">No</button></div>`) + '</div>';
      } else {
        if (m.t) h += `<div class="aiMsg bot">${md(m.t)}</div>`;
        if (m.saw && m.saw.length) h += `<div class="aiSaw">Looked at: ${esc([...new Set(m.saw.map(s => SAW[s] || s))].join(', '))}</div>`;
      }
    });
    if (st.log.length && st.log[st.log.length - 1].r === 'err' && /key yet/.test(st.log[st.log.length - 1].t)) h += keyCard();
    if (st.busy) h += '<div class="aiBusy">Looking at GlowBop...</div>';
    body.innerHTML = h;
    body.scrollTop = body.scrollHeight;
    $('.aiCost').textContent = costLine();
    $('.aiSend').disabled = st.busy;
    panel.querySelectorAll('.aiCard button').forEach(b => { b.disabled = st.busy; });
  }

  // ───────── "Talk to GlowBop" settings: one section, shown on the Settings page (mountSettings) or inside the chat ─────────
  // 🔌 Nov 25 (Graham: "it should just be in the settings ... how do you want to talk to GlowBop? You can add in the MCP, or ... the API")
  const views = new Set();

  function mountSettings(host) {
    const v = {host, how: 'key', other: false};
    host.classList.add('aiSet');
    host.addEventListener('click', e => onSetClick(v, e));
    host.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      if (e.target.classList.contains('aiKey')) { e.preventDefault(); saveSet(v, {key: e.target.value}); }
      if (e.target.classList.contains('aiModel')) { e.preventDefault(); saveSet(v, {model: e.target.value}); }
      if (e.target.classList.contains('aiBase')) { e.preventDefault(); saveSet(v, {base: e.target.value}).then(() => findModels(v)); }
    });
    views.add(v);
    if (st.set) drawSet(v); else host.innerHTML = '<div class="aiNote">Loading...</div>';
    loadSet();
    return {refresh: loadSet, unmount: () => { views.delete(v); host.replaceChildren(); }};
  }
  const panelSet = {host: document.createElement('div'), how: 'key', other: false};
  panelSet.host.className = 'aiSet';

  function drawSet(v) {
    const s = st.set;
    if (!s) { v.host.innerHTML = '<div class="aiNote">Loading...</div>'; return; }
    const p = s.providers[s.provider], k = s.keys[s.provider], tier = tierOf(p, s.model);
    let h = `<h3>How do you want to talk to GlowBop?</h3><div class="aiSeg">
      <button class="aiBtn" type="button" data-how="key" aria-pressed="${v.how !== 'app'}">AI chat in GlowBop</button>
      <button class="aiBtn" type="button" data-how="app" aria-pressed="${v.how === 'app'}">Desktop AI app (no key)</button></div>`;
    if (v.how === 'app') { v.host.innerHTML = h + appHtml(s, v) + '<div class="aiNote aiSetMsg" role="status"></div>'; return; }
    h += '<div class="aiNote">Chat with GlowBop right here: with your own AI account and key (you pay that company per question), or free with a model running on this laptop.</div>';
    h += '<h3>Which AI</h3><div class="aiSeg">' + Object.keys(s.providers).map(id =>
      `<button class="aiBtn" type="button" data-prov="${id}" aria-pressed="${id === s.provider}">${esc(s.providers[id].short || s.providers[id].name)}</button>`).join('') + '</div>';
    if (p.local) { v.host.innerHTML = h + localHtml(s, p, v) + '<div class="aiNote aiSetMsg" role="status"></div>'; if (v.localFor !== p.base) findModels(v); return; }
    h += '<h3>How smart</h3><div class="aiTiers">' + p.tiers.map(t =>
      `<button class="aiTier" type="button" data-model="${esc(t.id)}" aria-pressed="${t.id === s.model}"><b>${esc(t.label)}</b><span>${esc(t.name)} · ${cents(t.cents)}</span></button>`).join('') + '</div>';
    h += `<div class="aiChips"><button class="aiBtn" type="button" data-k="other" aria-expanded="${!!(v.other || !tier)}">${v.other || !tier ? 'Hide other model' : 'Use another model'}</button></div>`;
    if (v.other || !tier)
      h += `<input class="aiModel" value="${esc(tier ? '' : s.model)}" placeholder="Model name, e.g. ${esc(p.tiers[0].id)}" aria-label="Other model name" autocomplete="off" spellcheck="false">
        <div class="aiChips"><button class="aiBtn" type="button" data-k="usemodel">Use this model</button></div>`;
    h += `<h3>Your ${esc(p.name)} key</h3>`;
    if (k.has_key) h += `<div class="aiOk">Key saved${k.ends ? ', ends in ' + esc(k.ends) : ''}.</div>`;
    if (s.can_set_key) {
      h += `<input class="aiKey" type="password" placeholder="${k.has_key ? 'Paste a new key to replace it' : 'Paste your ' + esc(p.name) + ' API key'}" aria-label="${esc(p.name)} API key" autocomplete="off" spellcheck="false">
        <div class="aiChips"><button class="aiBtn solid" type="button" data-k="savekey">Save key</button>${k.has_key ? '<button class="aiBtn no" type="button" data-k="forget">Forget key</button>' : ''}</div>
        <div class="aiNote">Get one at ${esc(p.keys_at)}. Locked with Windows on this laptop, outside the GlowBop folder: never logged, never shown again, only sent to ${esc(p.name)}.</div>`;
    } else {
      h += '<div class="aiNote">Add or change keys on the laptop. Keys never travel over the Wi-Fi.</div>';
    }
    h += `<h3>What gets sent</h3><div class="aiNote">Your questions, plus what GlowBop sees: status, light names and health, effect names and log lines, with network addresses trimmed and anything that looks like a password or token removed. It goes to ${esc(p.name)} only.</div>`;
    if (s.demo) h += '<div class="aiNote">Demo mode: a pretend assistant answers and nothing is sent to the lights.</div>';
    v.host.innerHTML = h + '<div class="aiNote aiSetMsg" role="status"></div>';
  }

  // 🔌 Nov 25 (Graham: "Yes, build both"): one GlowBop server for every desktop AI app on this laptop (Claude, ChatGPT / Codex,
  // Gemini CLI, LM Studio). Uses your own app's plan, no API key. Each app asks before every change. Graham pastes; we never edit their files.
  function appHtml(s, v) {
    let h = '<div class="aiNote">Talk to GlowBop from an AI app on this laptop, on that app\'s own plan. No API key and no extra bill. ' +
      'The app gets the same GlowBop tools as the chat here, and asks you before every change.</div>';
    if (!s.mcp) return h + '<div class="aiNote">Set this up on the laptop: open GlowBop there and come back to this screen.</div>';
    const apps = s.mcp.apps || [], a = apps.find(x => x.id === v.app) || apps[0];
    v.app = a.id;
    h += '<h3>Which app</h3><div class="aiSeg">' + apps.map(x =>
      `<button class="aiBtn" type="button" data-app="${esc(x.id)}" aria-pressed="${x.id === a.id}">${esc(x.name)}</button>`).join('') + '</div>';
    h += a.steps.map((t, i) => `<h3>${i + 1}. ${['Open', 'Paste', 'Restart'][i] || 'Then'}</h3><div class="aiNote">${esc(t)}</div>` +
      (i === 0 ? `<div class="aiNote">File: <code>${esc(a.file)}</code></div>` : '') +
      (i === 1 ? `<pre class="aiCode" tabindex="0" aria-label="${esc(a.name)} settings to paste">${esc(a.text)}</pre>
        <div class="aiChips"><button class="aiBtn solid" type="button" data-k="copy">Copy</button></div>` : '')).join('');
    return h + '<div class="aiNote">Then ask it: <b>"What\'s wrong with my lights?"</b> GlowBop has to be running.</div>';
  }

  // 🏠 a model running on this laptop (LM Studio or Ollama): free, no key, nothing leaves the laptop
  function localHtml(s, p, v) {
    let h = `<div class="aiNote">Runs on this laptop with LM Studio or Ollama. Free, no key, and nothing leaves the laptop. Small models can be slow or pick the wrong tool; a bigger one helps.</div>
      <h3>Local AI server</h3>
      <input class="aiBase" value="${esc(p.base)}" aria-label="Local AI server address" autocomplete="off" spellcheck="false">
      <div class="aiChips"><button class="aiBtn" type="button" data-k="savebase">Save address</button><button class="aiBtn" type="button" data-k="findmodels">Find models</button></div>
      <div class="aiNote">LM Studio: <code>http://127.0.0.1:1234</code> (Developer tab, Start Server). Ollama: <code>http://localhost:11434</code>. Only this laptop's addresses work.</div>
      <h3>Model</h3>`;
    if (v.localErr) h += `<div class="aiNote">${esc(v.localErr)}</div>`;
    else if (!v.localModels) h += '<div class="aiNote">Looking for models...</div>';
    else if (!v.localModels.length) h += '<div class="aiNote">The server is on but has no chat model yet. Download one in LM Studio or Ollama (one that can use tools, for example a Qwen3 model), then tap Find models.</div>';
    else h += '<div class="aiTiers">' + v.localModels.map(m =>
      `<button class="aiTier" type="button" data-model="${esc(m)}" aria-pressed="${m === s.model}"><b>${esc(m)}</b><span>Free · on this laptop</span></button>`).join('') + '</div>';
    return h + '<h3>What gets sent</h3><div class="aiNote">Nothing leaves this laptop. Your questions and what GlowBop sees go only to the local AI server.</div>';
  }

  async function findModels(v, base) {
    const p = st.set && st.set.providers.local; if (!p) return;
    v.localFor = base || p.base; v.localErr = ''; v.localModels = null;
    const r = await call('/api/ai/local/models' + (base ? '?base=' + encodeURIComponent(base) : ''));
    if (r.ok) v.localModels = r.models; else v.localErr = r.error || 'Could not ask the local AI server.';
    if (v.host.isConnected || v === panelSet) drawSet(v);
  }

  function onSetClick(v, e) {
    const b = e.target.closest('button'); if (!b || !v.host.contains(b)) return;
    if (b.dataset.how) { v.how = b.dataset.how; return drawSet(v); }
    if (b.dataset.app) { v.app = b.dataset.app; return drawSet(v); }
    if (b.dataset.prov) { const m = st.set.providers[b.dataset.prov].model; return saveSet(v, m ? {provider: b.dataset.prov, model: m} : {provider: b.dataset.prov}); }
    if (b.dataset.model) return saveSet(v, {model: b.dataset.model});
    const k = b.dataset.k, q = sel => v.host.querySelector(sel);
    if (k === 'other') { v.other = !v.other; drawSet(v); }
    else if (k === 'usemodel') saveSet(v, {model: (q('.aiModel') || {}).value});
    else if (k === 'savekey') saveSet(v, {key: (q('.aiKey') || {}).value});
    else if (k === 'forget') saveSet(v, {forget: true});
    else if (k === 'copy') copyCfg(v);
    else if (k === 'savebase') saveSet(v, {base: (q('.aiBase') || {}).value}).then(() => findModels(v));
    else if (k === 'findmodels') findModels(v, (q('.aiBase') || {}).value);
  }

  async function saveSet(v, change) {
    const s = st.set; if (!s) return;
    const b = Object.assign({provider: s.provider}, change);
    if ('key' in b) { b.key = String(b.key || '').trim(); if (!b.key) return say(v, 'Paste the key first.'); }
    if ('model' in b && !String(b.model || '').trim()) return say(v, 'Type a model name first.');
    const r = await call('/api/ai/settings', b);
    if (r.error) return say(v, r.error);
    const changed = r.provider !== s.provider || r.model !== s.model || 'key' in b || 'base' in b || b.forget;
    st.set = r;
    if (changed) newChat(true);
    redrawAll();
    say(v, b.forget ? 'Key forgotten.' : 'key' in b ? 'Key saved. You can ask GlowBop now.' : 'base' in b ? 'Address saved.' : 'Saved.');
  }

  function say(v, msg) { const el = v.host.querySelector('.aiSetMsg, .aiKeyMsg'); if (el) el.textContent = msg; }

  async function copyCfg(v) {
    const a = st.set && st.set.mcp ? (st.set.mcp.apps || []).find(x => x.id === v.app) : null, txt = a ? a.text : st.set && st.set.mcp ? st.set.mcp.full : '';
    try { await navigator.clipboard.writeText(txt); say(v, 'Copied. Paste it into the Claude settings file.'); }
    catch (e) {
      const r = document.createRange(); r.selectNodeContents(v.host.querySelector('.aiCode')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      say(v, 'Selected. Press Ctrl+C to copy.');
    }
  }

  function redrawAll() {
    views.forEach(v => { if (v === panelSet) return; if (v.host.isConnected) drawSet(v); else views.delete(v); });   // the panel's own copy redraws in render()
    render();
  }

  let loading = null;
  function loadSet() {
    if (!loading) loading = call('/api/ai/settings').then(s => { loading = null; if (!s.error) st.set = s; redrawAll(); });
    return loading;
  }

  function openSettings() {
    if (typeof window.GBAI.openSettings === 'function') { close(); try { window.GBAI.openSettings(); } catch (e) {} return; }
    st.view = 'set'; render(); loadSet();
  }

  // ───────── chat ─────────
  function take(r) {
    st.busy = false;
    if (r.cid) st.cid = r.cid;
    if (r.error) st.log.push({r: 'err', t: r.error});
    else {
      st.cost = r.cost;
      if (r.expired) st.log.push({r: 'err', t: 'That card had expired, so nothing was changed.'});
      if (r.reply || (r.tools && r.tools.length)) st.log.push({r: 'bot', t: r.reply, saw: r.tools});
      if (r.pending) st.log.push({r: 'card', t: r.pending.summary, id: r.pending.id});
    }
    keep(); render();
  }

  async function send(text) {
    text = (text || '').trim(); if (!text || st.busy) return;
    st.log.forEach(m => { if (m.r === 'card' && !m.done) m.done = 'Skipped, you asked something else.'; });
    st.log.push({r: 'me', t: text}); st.busy = true; ta.value = ''; grow(); render();
    take(await call('/api/ai/chat', {cid: st.cid, text}));
  }

  async function answer(i, ok) {
    const m = st.log[i]; if (!m || m.done || st.busy) return;
    m.done = ok ? 'Done.' : 'Not done.'; st.busy = true; render();
    const r = await call('/api/ai/confirm', {cid: st.cid, id: m.id, ok});
    if (r.error && /gone/.test(r.error)) m.done = 'This card is no longer active.';
    take(r);
  }

  async function inlineKey() {
    const inp = body.querySelector('.aiKey'), msg = body.querySelector('.aiKeyMsg');
    const key = inp ? inp.value.trim() : '';
    if (!key) { if (msg) msg.textContent = 'Paste the key first.'; return; }
    const r = await call('/api/ai/settings', {provider: st.set.provider, key});
    if (r.error) { if (msg) msg.textContent = r.error; return; }
    st.set = r;
    if (st.log.length && /key yet/.test(st.log[st.log.length - 1].t)) st.log.pop();
    st.log.push({r: 'bot', t: 'Key saved. Ask me anything about your lights.'}); keep();
    redrawAll(); ta.focus();
  }

  async function newChat(quiet) {
    if (st.cid) call('/api/ai/new', {cid: st.cid});
    st.cid = null; st.log = []; st.cost = null; keep();
    if (!quiet) render();
  }

  // the button steps around whatever already sits on the bottom-right: the tools bar, the phone tab bar, other corner keys
  function place() {
    if (fab.hidden) return;
    const vis = el => el && el.getClientRects().length && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
    if (!vis(fab)) return;
    let right = 16, bottom = 16;
    const tools = document.getElementById('gbTools'), nav = document.getElementById('pnav');
    if (vis(tools)) {
      const r = tools.getBoundingClientRect();
      if (r.height > r.width) right = Math.max(right, innerWidth - r.left + 12);
      else bottom = Math.max(bottom, innerHeight - r.top + 12);
    }
    if (vis(nav)) bottom = Math.max(bottom, innerHeight - nav.getBoundingClientRect().top + 12);
    // anything else pinned to the screen under that spot (mini player, Live map key, layout key): sit just above it
    fab.style.pointerEvents = 'none';
    for (let i = 0; i < 4; i++) {
      const x = innerWidth - right - 28, y = innerHeight - bottom - 28;
      let el = document.elementFromPoint(x, y), bar = null;
      for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement)
        if (getComputedStyle(el).position === 'fixed') bar = el;
      if (!bar || bar === panel) break;
      const r = bar.getBoundingClientRect();
      if (r.height > innerHeight * 0.4) break;                 // a full-screen sheet or overlay: it covers the button anyway
      bottom = innerHeight - r.top + 12;
    }
    fab.style.pointerEvents = '';
    fab.style.right = right + 'px';
    fab.style.bottom = bottom === 16 ? 'calc(16px + env(safe-area-inset-bottom, 0px))' : bottom + 'px';   // bars already include the home strip
  }
  place(); addEventListener('resize', place); addEventListener('hashchange', () => setTimeout(place, 300)); setInterval(place, 1500);

  // 🎤 Nov 25 (Graham wants to talk to GlowBop by voice). One listener for every mic key (the chat's and console v2's Ask bar).
  //   (Graham: "when you push the talk button, it activates, and then it stays on until you push send"): dictation like the
  //   Claude app. Tap the mic: it stays on through any pause and keeps typing into the box. Tap Send (or Enter): it stops and
  //   sends. Tap the mic again: it stops and leaves the words in the box. Never sends by itself. Safety: off after 3 minutes
  //   with no new words.
  // The browser can only listen on the laptop itself (a secure page); on the iPad / phone over Wi-Fi the keyboard's own mic does it.
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, IDLE_OFF_MS = 180000;
  let live = null;
  function listen(o) {        // o: {field, button, onnote(words), onstop(text)}; a second call while on = stop
    const say = t => o.onnote && o.onnote(t);
    if (live) { live.stop(); return; }
    if (!SR || !window.isSecureContext) { o.field.focus(); say('Tap the mic on your keyboard to talk.'); return; }
    const before = o.field.value.trim(), ph = o.field.placeholder;
    let finals = '', interim = '', done = false, detached = false, err = null, quickFails = 0, startedAt = 0, idle = null;
    const rec = new SR(); rec.lang = navigator.language || 'en-US'; rec.interimResults = true; rec.continuous = true;
    const show = () => {
      if (detached) return;
      o.field.value = [before, finals, interim].join(' ').replace(/\s+/g, ' ').trim();
      o.field.dispatchEvent(new Event('input', {bubbles: true}));
    };
    const arm = () => { clearTimeout(idle); idle = setTimeout(() => { err = 'idle'; stop(); }, IDLE_OFF_MS); };
    // detach = the text is being sent now: stop listening and never touch the box again
    function stop(detach) { if (detach) detached = true; done = true; clearTimeout(idle); try { rec.stop(); } catch (e) { end(); } }
    function end() {
      if (live !== api) return;
      live = null; clearTimeout(idle);
      if (o.button) o.button.setAttribute('aria-pressed', 'false');
      if (!detached) { o.field.placeholder = ph; interim = ''; show(); }
      if (err === 'not-allowed' || err === 'service-not-allowed') say('The mic is blocked. Allow it for this page, then try again.');
      else if (err === 'idle') say('The mic turned off after 3 minutes of quiet.');
      else if (err) say('The mic stopped (' + err + ').');
      if (o.onstop) o.onstop(o.field.value.trim());
    }
    rec.onresult = e => {
      interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finals += ' ' + t; else interim += ' ' + t;
      }
      quickFails = 0; show(); arm();
    };
    rec.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') { err = e.error; done = true; } };
    rec.onend = () => {                 // browsers end a listening session on their own after a pause: start it again, he's not done
      if (!done) {
        quickFails = Date.now() - startedAt < 1000 ? quickFails + 1 : 0;
        if (quickFails < 8) { try { startedAt = Date.now(); rec.start(); return; } catch (e) {} }
        err = err || 'the browser keeps turning it off';
      }
      end();
    };
    const api = {stop};
    live = api;
    if (o.button) o.button.setAttribute('aria-pressed', 'true');
    o.field.placeholder = 'Listening... talk, then tap Send';
    try { startedAt = Date.now(); rec.start(); arm(); } catch (e) { err = 'could not start'; done = true; end(); }
  }
  function stopListening(detach) { if (live) live.stop(detach); }

  function note(t) { const c = $('.aiCost'); c.textContent = t; setTimeout(() => { if (c.textContent === t) c.textContent = costLine(); }, 5000); }
  function mic() { listen({field: ta, button: $('.aiMic'), onnote: note}); }
  function sendBox() { stopListening(true); send(ta.value); }

  function grow() { ta.style.height = 'auto'; ta.style.height = Math.min(132, ta.scrollHeight) + 'px'; }
  function open() { panel.hidden = false; fab.hidden = true; st.view = 'chat'; loadSet(); render(); setTimeout(() => ta.focus(), 50); }
  // Nov 25 (console v2 draws its own Ask field): tell the page the chat closed, so it can put focus back on its field
  function close() {
    panel.hidden = true; fab.hidden = false;
    if (getComputedStyle(fab).display !== 'none') fab.focus();
    dispatchEvent(new CustomEvent('gbai-close'));
    if (typeof window.GBAI.onclose === 'function') { try { window.GBAI.onclose(); } catch (e) {} }
  }

  fab.addEventListener('click', open);
  form.addEventListener('submit', e => { e.preventDefault(); sendBox(); });
  ta.addEventListener('input', grow);
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendBox(); } });
  panel.addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
    if (e.key === 'Enter' && e.target.classList.contains('aiKey') && !panelSet.host.contains(e.target)) { e.preventDefault(); inlineKey(); }
  });
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || panelSet.host.contains(b)) return;      // settings inside the panel handle their own clicks
    if (b.dataset.q) return send(b.dataset.q);
    if (b.dataset.ok) return answer(+b.dataset.i, b.dataset.ok === '1');
    const k = b.dataset.k;
    if (k === 'close') close();
    else if (k === 'gear' || k === 'settings') openSettings();
    else if (k === 'back') { st.view = 'chat'; render(); }
    else if (k === 'new') { st.view = 'chat'; newChat(); }
    else if (k === 'inlinekey') inlineKey();
    else if (k === 'mic') mic();
  });
  panelSet.host.addEventListener('click', e => onSetClick(panelSet, e));
  panelSet.host.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    if (e.target.classList.contains('aiKey')) { e.preventDefault(); saveSet(panelSet, {key: e.target.value}); }
    if (e.target.classList.contains('aiModel')) { e.preventDefault(); saveSet(panelSet, {model: e.target.value}); }
    if (e.target.classList.contains('aiBase')) { e.preventDefault(); saveSet(panelSet, {base: e.target.value}).then(() => findModels(panelSet)); }
  });
  views.add(panelSet);

  window.GBAI = {open, close, send, mountSettings, listen, stopListening, openSettings: null};
})();
