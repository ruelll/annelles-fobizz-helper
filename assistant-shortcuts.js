(() => {
  const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  const collator = new Intl.Collator('de', { numeric: true, sensitivity: 'base' });
  let enabled = false;
  let assistants = [];
  let current;
  let frame;

  function remove() {
    if (!current) return;
    current.group.classList.remove('jumbo-shortcuts-active');
    current.panel.remove();
    current = undefined;
  }

  function sync() {
    const anchor = enabled && document.querySelector('.main-sidebar [data-testid="link_my-assistants"]');
    const group = anchor?.parentElement;
    if (!group || !assistants.length) {
      remove();
      return;
    }

    const nativeLinks = [...group.querySelectorAll(':scope > a.sidebar-link:has(.assistant-avatar-wrapper)')];
    const nativeEntries = nativeLinks.map(native => ({
      name: native.querySelector('.sidebar-link__name')?.textContent.trim(),
      native
    })).filter(entry => entry.name);
    const sameName = (entries, name) => entries.filter(entry => entry.name === name);
    const entries = assistants.map(assistant => ({
      ...assistant,
      native: sameName(assistants, assistant.name).length === 1 &&
        sameName(nativeEntries, assistant.name).length === 1
        ? nativeEntries.find(entry => entry.name === assistant.name).native : undefined
    }));
    for (const entry of nativeEntries) {
      if (!entries.some(assistant => assistant.native === entry.native)) entries.push(entry);
    }
    entries.sort((a, b) => collator.compare(a.name, b.name));
    const project = new URLSearchParams(location.search).get('projectId');
    const signature = JSON.stringify([project, entries.map(({ id, name, native }) => [id, name, nativeLinks.indexOf(native)])]);
    if (current?.group === group && current.panel.parentNode === group && current.signature === signature &&
        nativeLinks.length === current.nativeLinks.length &&
        nativeLinks.every((link, index) => link === current.nativeLinks[index])) return;

    remove();
    const panel = document.createElement('label');
    panel.className = 'sidebar-link jumbo-assistant-shortcuts';
    panel.title = 'Vom Addon hinzugefügt';
    const icon = anchor.querySelector('.sidebar-link__icon')?.cloneNode(true);
    if (icon) {
      icon.setAttribute('aria-hidden', 'true');
      panel.append(icon);
    }
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Addon: Assistenten öffnen');
    select.append(new Option('Assistenten öffnen', ''));
    entries.forEach(({ name }, index) => select.append(new Option(name, String(index))));
    select.addEventListener('change', () => {
      if (select.selectedIndex < 1) return;
      const { id, native } = entries[select.selectedIndex - 1];
      select.selectedIndex = 0;
      if (native?.isConnected) {
        native.click();
        return;
      }
      if (!id) return;
      const url = new URL('/ai/chats/assistants/' + id, location.origin);
      if (project) url.searchParams.set('projectId', project);
      location.assign(url.href);
    });
    panel.append(select);
    group.classList.add('jumbo-shortcuts-active');
    anchor.after(panel);
    current = { group, panel, signature, nativeLinks };
  }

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
      assistants = JSON.parse(event.detail).assistants.filter(assistant =>
        typeof assistant?.id === 'string' && uuid.test(assistant.id) &&
        typeof assistant.name === 'string' && assistant.name.trim());
      schedule();
    } catch {}
  });
  const observer = new MutationObserver(schedule);
  function toggle(value) {
    enabled = value === true;
    observer.disconnect();
    if (enabled) {
      observer.observe(document, { childList: true, subtree: true, characterData: true });
      window.dispatchEvent(new Event('jumbo-api-snapshot'));
    } else {
      assistants = [];
    }
    sync();
  }
  chrome.storage.local.get({ enabled: true }).then(settings => toggle(settings.enabled));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.enabled) toggle(changes.enabled.newValue);
  });
})();
