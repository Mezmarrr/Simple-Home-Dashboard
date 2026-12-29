// Optional text client for a dedicated Home Assistant conversation entity.
(() => {
  'use strict';
  const app = window.HouseApp;
  const settings = app?.config?.jarvis;
  if (settings?.enabled !== true || document.getElementById('jarvis')) return;

  const agent = String(settings.agent || '').trim();
  const valid = /^conversation\.[a-z0-9_]+$/.test(agent);
  const tab = document.createElement('button');
  tab.type = 'button';
  tab.dataset.view = 'jarvis';
  tab.innerHTML = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 10v4m4-8v12m4-15v18m4-14v10m4-7v4"/></svg><span>Jarvis</span>';
  document.querySelector('nav [data-view="servers"]').before(tab);
  // A ninth tab must fit between the compact phone dock and desktop rail.
  const tablet = document.createElement('style');
  tablet.textContent = '@media(min-width:701px) and (max-width:900px) and (min-height:501px){html[data-look] body>aside nav[aria-label]:has([data-view=jarvis]){display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:0}html[data-look] body>aside nav[aria-label] button{padding:5px 0;min-width:0;gap:3px;flex-direction:column}}';
  document.head.append(tablet);
  tab.onclick = () => app.show('jarvis');

  const page = document.createElement('section');
  page.id = 'jarvis';
  page.className = 'view';
  page.hidden = true;
  document.getElementById('servers').before(page);
  const root = page.attachShadow({mode:'open'});
  root.innerHTML = `
    <style>
      *{box-sizing:border-box}
      :host{color:var(--text);font:16px/1.5 system-ui}
      :host([hidden]){display:none}
      header,article,aside{border-radius:var(--corner);border:1px solid var(--line);padding:clamp(16px,2vw,28px);background:var(--panel);box-shadow:var(--depth);min-width:0}
      header{background:linear-gradient(120deg,var(--soft),var(--panel));display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      h2,h3,p{margin:0} h2,h3{font-family:var(--display);letter-spacing:-.025em}
      h2{font-size:clamp(24px,3vw,36px)}h3{font-size:19px}
      small,#status{color:var(--muted);font-size:13px}
      section{display:grid;grid-template-columns:minmax(0,2fr) minmax(220px,1fr);gap:var(--gap45);margin-top:var(--gap45)}
      input,button{font:inherit;min-height:44px;padding:9px 13px;border:1px solid var(--line);border-radius:var(--control);color:var(--text);background:var(--panel2)}
      input{min-width:0;flex:1}input::placeholder{color:var(--muted)}
      button{font-size:14px;font-weight:600;cursor:pointer}
      button:hover{border-color:var(--sage)}button:disabled{opacity:.55;cursor:default}
      button:focus-visible,input:focus-visible{outline:2px solid var(--sage);outline-offset:2px}
      button[type=submit]{background:var(--action);color:var(--onaction)}
      aside button{display:block;width:100%;text-align:left;background:var(--soft);margin:10px 0}
      form{display:flex;gap:8px;margin:12px 0}
      #log{max-height:45dvh;min-height:110px;overflow:auto;overflow-wrap:anywhere}
      #log p{white-space:pre-wrap;margin:8px 10% 8px 0;padding:12px;background:var(--panel2);border-radius:var(--control)}
      #log .me{margin:8px 0 8px 10%;background:var(--action);color:var(--onaction)}
      @media(max-width:760px){section{grid-template-columns:minmax(0,1fr)}#log{min-height:60px}header{padding:14px}input{width:0}}
    </style>
    <header><div><h2>Ask Jarvis</h2><p id="status" role="status"></p></div><button id="clear">New chat</button></header>
    <section>
      <article>
        <div id="log" role="log" aria-label="Conversation" aria-live="polite"></div>
        <form><input aria-label="Message Jarvis" placeholder="Ask a question" maxlength="1000" autocomplete="off" required><button type="submit">Send</button></form>
        <small>Visible on this screen until cleared or reloaded. Home Assistant may keep its own history.</small>
      </article>
      <aside><h3>Try asking</h3>
        <button>Give me a morning briefing.</button>
        <button>What is the weather like?</button>
        <button>What is happening at home?</button>
        <button>Tell me a riddle.</button>
        <small>Suggestions fill the message box. Choose Send to ask.</small>
      </aside>
    </section>`;
  const get = selector => root.querySelector(selector);
  const input = get('input'), log = get('#log');
  let thread, timer, request, generation = 0, busy = false;
  function update(message) {
    const ready = valid && app.ha.on;
    input.disabled = !ready;
    get('[type=submit]').disabled = busy || !ready;
    get('#status').textContent = !valid ? 'Set a conversation entity in the dashboard configuration.'
      : !ready ? 'Connect to Home Assistant to chat.'
      : message || (busy ? 'Thinking…' : 'Connected to Home Assistant');
  }
  function clear() {
    generation++;
    clearTimeout(timer);
    if (request?.id) delete app.ha.pending[request.id];
    request = thread = undefined;
    busy = false;
    input.value = '';
    log.replaceChildren();
    update();
  }
  function append(text, mine) {
    const line = document.createElement('p');
    if (mine) line.className = 'me';
    line.textContent = text;
    log.append(line);
    while (log.childElementCount > 40) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  get('#clear').onclick = clear;
  root.querySelectorAll('aside button').forEach(button => {
    button.onclick = () => {input.value = button.textContent; input.focus()};
  });
  get('form').onsubmit = async event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || busy || !valid || !app.ha.on) return;
    const turn = ++generation;
    busy = true;
    update();
    input.value = '';
    append(text, true);
    request = {type:'conversation/process', agent_id:agent, text};
    if (thread) request.conversation_id = thread;
    timer = setTimeout(() => {
      if (generation !== turn) return;
      generation++;
      if (request?.id) delete app.ha.pending[request.id];
      busy = false;
      thread = request = undefined;
      update('Timed out. Check Home Assistant before repeating a command.');
    }, 90000);
    let message;
    try {
      const reply = await app.haCall(request);
      if (generation !== turn) return;
      const answer = reply?.response?.speech?.plain?.speech;
      if (typeof answer !== 'string' || !answer.trim()) throw new Error();
      thread = reply.conversation_id || undefined;
      append(answer, false);
    } catch {
      if (generation === turn) thread = undefined;
      message = 'No reply. Check the selected agent and its model in Home Assistant.';
    } finally {
      if (generation === turn) {
        clearTimeout(timer);
        request = undefined;
        busy = false;
        update(message);
      }
    }
  };
  app.onConnected.push(clear);
  app.onDisconnected.push(clear);
  update();
})();
