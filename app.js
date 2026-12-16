// Checklist: ticks are kept in this browser only.
const KEY = 'aip-c01-progress';
const boxes = [...document.querySelectorAll('.check input')];

let saved = [];
try { saved = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}

function update() {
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
document.getElementById('filter').addEventListener('input', event => {
  const query = event.target.value.trim().toLowerCase();
  let shown = 0;
  for (const row of document.querySelectorAll('table.notes tbody tr')) {
    row.hidden = !row.textContent.toLowerCase().includes(query);
    if (!row.hidden) shown++;
  }
  document.getElementById('no-match').hidden = shown > 0;
});
