// Checklist: ticks are kept in this browser only.
// Each page with a checklist gets its own key: <body data-progress="...">, else its path.
const KEY = document.body.dataset.progress || 'progress:' + location.pathname;
const boxes = [...document.querySelectorAll('.check input')];

let saved = [];
try { saved = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}

function update() {
  if (!boxes.length) return; // Pages without a checklist must not overwrite saved ticks.
  const done = boxes.filter(b => b.checked);
  document.getElementById('progress').value = done.length / boxes.length;
  document.getElementById('progress-text').textContent = `${done.length} of ${boxes.length} done`;
  try { localStorage.setItem(KEY, JSON.stringify(done.map(b => b.id))); } catch {}
}

for (const box of boxes) {
  // Wrap the label text so checked items can be struck through.
  const text = document.createElement('span');
  text.textContent = box.nextSibling.textContent.trim();
  box.nextSibling.replaceWith(text);
  box.checked = saved.includes(box.id);
  box.addEventListener('change', update);
}
update();

// Notes filter.
document.getElementById('filter')?.addEventListener('input', event => {
  const query = event.target.value.trim().toLowerCase();
  let shown = 0;
  for (const row of document.querySelectorAll('table.notes tbody tr')) {
    row.hidden = !row.textContent.toLowerCase().includes(query);
    if (!row.hidden) shown++;
  }
  document.getElementById('no-match').hidden = shown > 0;
});

// Tabs: show one section at a time. The URL hash names the tab.
const nav = document.querySelector('nav');
const panels = [...document.querySelectorAll('main > section')];

function showTab() {
  const current = panels.find(p => '#' + p.id === location.hash) || panels[0];
  for (const panel of panels) panel.hidden = panel !== current;
  for (const link of nav.querySelectorAll('a')) {
    if (link.hash === '#' + current.id) {
      link.setAttribute('aria-current', 'page');
      // Keep the active tab in view when the bar scrolls sideways.
      nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
    } else link.removeAttribute('aria-current');
  }
}

addEventListener('hashchange', () => {
  showTab();
  // Start the new tab at its top, without jumping past the header if it is still in view.
  // A side menu is taller than a top bar and takes no room above the text.
  const barHeight = getComputedStyle(nav).flexDirection === 'column' ? 0 : nav.offsetHeight;
  const top = document.querySelector('main').offsetTop - barHeight;
  if (scrollY > top) scrollTo({ top, behavior: 'instant' });
});
showTab();
