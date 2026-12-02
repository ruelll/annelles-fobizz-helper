(() => {
  const chatPath = /^\/ai\/chats\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\/?$/i;
  const assistantPath = /^\/ai\/chats\/assistants\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\/?$/i;
  const toolLabels = {
    fobizz_tools: 'fobizz-Tools',
    search: 'Suche',
    transcribe_video: 'Videos transkribieren',
    code_interpreter: 'Code ausführen'
  };
  let enabled = false;
  let chats = new Map();
  let names = new Map();
  let current;
  let requestKey = 0;
  let frame;

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }

  function render(body, details) {
    body.replaceChildren();
    if (details.name) body.append(element('h2', details.name));
    if (details.description) body.append(element('p', details.description));
    if (details.model) body.append(element('p', 'Konfiguriertes Modell: ' + details.model));
    addList(body, 'Hinterlegte Wissensdateien', details.files);
    addList(body, 'Fähigkeiten', details.skills.map(skill =>
      skill.description ? skill.title + ' – ' + skill.description : skill.title));
    addList(body, 'Aktivierte Werkzeuge', details.tools.map(tool =>
      Object.hasOwn(toolLabels, tool) ? toolLabels[tool] : tool));
  }

  function addList(body, heading, entries) {
    if (!entries.length) return;
    const list = element('ul');
    for (const entry of entries) list.append(element('li', entry));
    body.append(element('h3', heading), list);
  }

  function sync() {
    const chatId = chatPath.exec(location.pathname)?.[1];
    const header = enabled && chatId && document.querySelector('.chat-conversation-layout .tools-navbar__actions');
    const link = header && header.querySelector('a[href^="/ai/chats/assistants/"]');
    const id = header && (assistantPath.exec(link?.getAttribute('href'))?.[1] || chats.get(chatId));
    const route = location.pathname + location.search;
    if (id && current?.id === id && current.route === route && current.panel.parentNode === header) {
      updateSummary(current);
      return;
    }
    if (current) {
      clearTimeout(current.timeout);
      current.panel.remove();
      current = undefined;
    }
    if (!id) return;

    const panel = element('details');
    panel.className = 'jumbo-assistant-info';
    const body = element('div');
    body.className = 'jumbo-assistant-info-body';
    body.setAttribute('aria-live', 'polite');
    const summary = element('summary');
    summary.title = 'Vom Addon hinzugefügt';
    panel.append(summary, body);
    const state = { id, route, panel, body, summary };
    current = state;
    updateSummary(state);
    panel.addEventListener('keydown', event => {
      if (event.key === 'Escape' && panel.open) {
        panel.open = false;
        summary.focus();
      }
    });
    panel.addEventListener('toggle', () => {
      if (panel.open && current === state) requestDetails(state);
    });
    header.prepend(panel);
    if (!names.has(id)) requestDetails(state);
  }

  function updateSummary(state) {
    const name = state.name || names.get(state.id);
    const label = name ? 'Über ' + name : 'Über diesen Assistenten';
    if (state.summary.textContent !== label) state.summary.textContent = label;
  }

  function requestDetails(state) {
    if (state.loaded || state.key) return;
    state.key = ++requestKey;
    state.body.replaceChildren(element('p', 'Assistenteninformationen werden geladen …'));
    state.timeout = setTimeout(() => unavailable(state), 16000);
    window.dispatchEvent(new CustomEvent('jumbo-assistant-info-request', {
      detail: JSON.stringify({ id: state.id, key: state.key })
    }));
  }

  function unavailable(state) {
    clearTimeout(state.timeout);
    state.key = undefined;
    state.body.replaceChildren(element('p', 'Assistenteninformationen sind derzeit nicht verfügbar.'));
  }

  window.addEventListener('jumbo-assistant-info-result', event => {
    try {
      const { id, key, details } = JSON.parse(event.detail);
      sync();
      if (!current || current.id !== id || current.key !== key) return;
      if (!details) {
        unavailable(current);
        return;
      }
      render(current.body, details);
      clearTimeout(current.timeout);
      current.name = details.name;
      updateSummary(current);
      current.loaded = true;
      current.key = undefined;
    } catch {}
  });

  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      sync();
    });
  }

  window.addEventListener('jumbo-api-data', event => {
    if (!enabled) return;
    try {
      const data = JSON.parse(event.detail);
      chats = new Map(data.chats.map(chat => [chat.id, chat.assistantId]));
      names = new Map(data.assistants.map(assistant => [assistant.id, assistant.name]));
      schedule();
    } catch {}
  });
  const observer = new MutationObserver(schedule);
  function toggle(value) {
    enabled = value === true;
    observer.disconnect();
    if (enabled) {
      observer.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
      window.dispatchEvent(new Event('jumbo-api-snapshot'));
    }
    else {
      chats.clear();
      names.clear();
    }
    sync();
  }
  window.addEventListener('popstate', schedule);
  document.addEventListener('click', event => {
    if (current?.panel.open && !event.composedPath().includes(current.panel)) {
      current.panel.open = false;
    }
  }, true);
  chrome.storage.local.get({ enabled: true }).then(settings => toggle(settings.enabled));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.enabled) toggle(changes.enabled.newValue);
  });
})();
