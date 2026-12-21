(() => {
  const apiBase = window.WEDDING_CONFIG.apiBaseUrl.replace(/\/$/, '');
  const tokenInput = document.getElementById('admin-token');
  const feedback = document.getElementById('admin-feedback');
  const dashboard = document.getElementById('dashboard');
  const filters = ['filter-search', 'filter-status', 'filter-event', 'filter-travel', 'filter-hub'];
  let guestRows = [];

  function showError(message) {
    feedback.textContent = message;
  }

  async function api(path, options = {}) {
    const response = await fetch(`${apiBase}${path}`, {
      ...options,
      headers: { Authorization: `Bearer ${tokenInput.value}`, ...(options.headers || {}) }
    });
    const body = response.headers.get('content-type')?.includes('application/json') ? await response.json() : null;
    if (!response.ok) throw new Error(body?.error || 'Request failed.');
    return body;
  }

  function renderMetrics(stats) {
    const labels = [
      ['Responses', stats.responses],
      ['Confirmed headcount', stats.confirmedHeadcount],
      ['Tentative', stats.tentative],
      ['Declined', stats.declined],
      ...Object.entries(stats.byEvent).map(([event, count]) => [`${event[0].toUpperCase()}${event.slice(1)} plates`, count])
    ];
    const metrics = document.getElementById('metrics');
    metrics.replaceChildren(...labels.map(([label, value]) => {
      const card = document.createElement('article');
      const number = document.createElement('strong');
      number.textContent = value;
      const name = document.createElement('span');
      name.textContent = label;
      card.append(number, name);
      return card;
    }));
  }

  function renderGuests() {
    const search = document.getElementById('filter-search').value.trim().toLowerCase();
    const status = document.getElementById('filter-status').value;
    const event = document.getElementById('filter-event').value;
    const travel = document.getElementById('filter-travel').value;
    const hub = document.getElementById('filter-hub').value;
    const today = new Date().toISOString().slice(0, 10);
    const soon = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    const tbody = document.getElementById('guest-rows');
    const filtered = guestRows.filter((guest) =>
      (!search || `${guest.name} ${guest.contact}`.toLowerCase().includes(search)) &&
      (!status || guest.status === status) &&
      (!event || guest.events.includes(event)) &&
      (!travel || guest.travelMode === travel) &&
      (!hub || guest.travelHub === hub)
    );
    tbody.replaceChildren(...filtered.map((guest) => {
      const row = document.createElement('tr');
      if (guest.status === 'TENTATIVE' && guest.tentativeConfirmBy) {
        if (guest.tentativeConfirmBy < today) row.classList.add('is-overdue');
        else if (guest.tentativeConfirmBy <= soon) row.classList.add('is-due-soon');
      }
      const values = [
        `${guest.name}\n${guest.contact}`,
        guest.status,
        guest.headcount,
        guest.events.join(', '),
        `${guest.travelMode || '—'} / ${guest.travelHub || '—'}`,
        [guest.arrivalAt, guest.carrierNumber].filter(Boolean).join(' · ') || '—',
        guest.tentativeConfirmBy || '—'
      ];
      values.forEach((value) => {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.appendChild(cell);
      });
      return row;
    }));
  }

  document.getElementById('admin-load').addEventListener('click', async () => {
    try {
      const [stats, guests] = await Promise.all([api('/api/admin/stats'), api('/api/admin/rsvps')]);
      guestRows = guests;
      renderMetrics(stats);
      renderGuests();
      dashboard.hidden = false;
      showError('');
    } catch (error) {
      dashboard.hidden = true;
      showError(error.message);
    }
  });

  filters.forEach((id) => document.getElementById(id).addEventListener('input', renderGuests));
  document.getElementById('export-csv').addEventListener('click', async () => {
    try {
      const response = await fetch(`${apiBase}/api/admin/export?format=csv`, { headers: { Authorization: `Bearer ${tokenInput.value}` } });
      if (!response.ok) throw new Error('CSV export failed. Check admin access and retry.');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'wedding-rsvps.csv';
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      showError(error.message);
    }
  });
})();
