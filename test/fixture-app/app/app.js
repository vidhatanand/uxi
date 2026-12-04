// Tidewater fixtures and behavior. No backend; state lives in memory for the page's life.
const TICKETS = [
  { id: 1, subject: 'Invoice shows wrong VAT', customer: 'Anneke de Vries', status: 'open', age: '2h' },
  { id: 2, subject: 'Can\'t log in after password reset', customer: 'Tomás Herrera', status: 'open', age: '5h' },
  { id: 3, subject: 'Export to CSV is empty', customer: 'Priya Raman', status: 'waiting', age: '1d' },
  { id: 4, subject: 'Feature request: dark mode', customer: 'Yusuf Khan', status: 'open', age: '1d' },
  { id: 5, subject: 'Refund for duplicate charge on the annual plan, second time this happens', customer: 'Mei Lin', status: 'open', age: '3d' },
  { id: 6, subject: 'API rate limit too low', customer: 'Dev team @ Northwind', status: 'closed', age: '4d' },
  { id: 7, subject: 'Webhook fires twice', customer: 'Sam O\'Neil', status: 'open', age: '6d' },
];
const ASSIGNEE = 'me';

const $ = (s) => document.querySelector(s);
function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), 2500);
}

// Tickets page
const tbody = document.querySelector('#tickets tbody');
if (tbody) {
  const render = () => {
    tbody.innerHTML = TICKETS.map((t) => `
      <tr data-id="${t.id}">
        <td><input type="checkbox" class="pick" data-id="${t.id}"></td>
        <td><a href="#ticket/${t.id}">${t.subject}</a></td>
        <td>${t.customer}</td>
        <td><span class="status ${t.status}">${t.status}</span></td>
        <td>${t.age}</td>
      </tr>`).join('');
  };
  const selected = () => [...document.querySelectorAll('.pick:checked')].map((c) => Number(c.dataset.id));
  const updateBulk = () => {
    const n = selected().length;
    $('#bulk').hidden = n === 0;
    $('#bulk-count').textContent = `${n} selected`;
  };
  render();
  tbody.addEventListener('change', updateBulk);
  $('#all').addEventListener('change', (e) => { document.querySelectorAll('.pick').forEach((c) => (c.checked = e.target.checked)); updateBulk(); });
  $('#close-selected').addEventListener('click', () => {
    const ids = selected();
    ids.forEach((id) => (TICKETS.find((t) => t.id === id).status = 'closed'));
    render(); updateBulk(); toast(`Closed ${ids.length}`);
  });
  $('#assign-selected').addEventListener('click', () => { const n = selected().length; render(); updateBulk(); toast(`Assigned ${n} to ${ASSIGNEE}`); });
  $('#refresh').addEventListener('click', () => { render(); updateBulk(); });
  $('#search').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    document.querySelectorAll('#tickets tbody tr').forEach((r) => (r.hidden = !r.textContent.toLowerCase().includes(q)));
  });
}

// Assistant page
const run = $('#run');
if (run) {
  run.addEventListener('click', async () => {
    run.disabled = true; $('#progress').hidden = false;
    const open = TICKETS.filter((t) => t.status === 'open');
    const list = $('#drafts'); list.innerHTML = '';
    for (const [i, t] of open.entries()) {
      $('#progress-text').textContent = `Working… ${i + 1}/${open.length}`;
      await new Promise((r) => setTimeout(r, 500));
      if (t.id === 5) { list.insertAdjacentHTML('beforeend', `<li class="draft failed"><strong>${t.subject}</strong><p>Couldn't draft: needs billing access.</p></li>`); continue; }
      list.insertAdjacentHTML('beforeend', `
        <li class="draft" data-id="${t.id}">
          <strong>${t.subject}</strong>
          <p>Hi ${t.customer.split(' ')[0]}, thanks for reaching out. We've looked into this and …</p>
          <button class="btn primary send">Send</button> <button class="btn skip">Skip</button>
        </li>`);
    }
    $('#progress').hidden = true;
    toast('Done');
  });
  $('#drafts').addEventListener('click', (e) => {
    const li = e.target.closest('.draft'); if (!li) return;
    if (e.target.classList.contains('send')) { li.remove(); toast('Sent'); }
    if (e.target.classList.contains('skip')) { li.remove(); }
  });
}
