window.WeddingApp = window.WeddingApp || {};

window.WeddingApp.initRsvp = function initRsvp(form, elements) {
  const apiBase = window.WEDDING_CONFIG.apiBaseUrl.replace(/\/$/, '');
  const { feedback, status, tentativeField, confirmBy, lookupCode, lookupButton } = elements;
  let editingCode = '';

  function showFeedback(message, isError = false) {
    feedback.textContent = message;
    feedback.classList.toggle('is-error', isError);
  }

  function updateConditionalFields() {
    const tentative = status.value === 'TENTATIVE';
    tentativeField.hidden = !tentative;
    confirmBy.required = tentative;
  }

  function toLocalDateTime(value) {
    const date = new Date(value);
    const pad = (part) => String(part).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function fill(record) {
    form.elements.name.value = record.name;
    form.elements.contact.value = record.contact;
    form.elements.side.value = record.side;
    status.value = record.status;
    confirmBy.value = record.tentativeConfirmBy || '';
    form.elements.headcount.value = record.headcount;
    form.elements.plusOneNames.value = record.plusOneNames.join('\n');
    form.querySelectorAll('input[name="events"]').forEach((input) => {
      input.checked = record.events.includes(input.value);
    });
    form.elements.travelMode.value = record.travel.mode || '';
    form.elements.travelHub.value = record.travel.hub || '';
    form.elements.arrivalAt.value = record.travel.arrivalAt ? toLocalDateTime(record.travel.arrivalAt) : '';
    form.elements.carrierNumber.value = record.travel.carrierNumber || '';
    form.elements.notes.value = record.notes;
    editingCode = record.lookupCode;
    lookupCode.value = record.lookupCode;
    document.getElementById('rsvp-submit').textContent = 'Update RSVP';
    updateConditionalFields();
  }

  status.addEventListener('change', updateConditionalFields);
  updateConditionalFields();

  lookupButton.addEventListener('click', async () => {
    const code = lookupCode.value.trim();
    if (!/^[A-F0-9]{32}$/i.test(code)) {
      showFeedback('Enter the 32-character code from your previous RSVP.', true);
      return;
    }
    lookupButton.disabled = true;
    try {
      const response = await fetch(`${apiBase}/api/rsvp/${encodeURIComponent(code)}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'We could not find that RSVP.');
      fill(result);
      showFeedback('Your RSVP is ready to edit.');
    } catch (error) {
      showFeedback(error.message, true);
    } finally {
      lookupButton.disabled = false;
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const arrival = data.get('arrivalAt');
    const payload = {
      name: data.get('name'),
      contact: data.get('contact'),
      side: data.get('side'),
      status: data.get('status'),
      tentativeConfirmBy: data.get('status') === 'TENTATIVE' ? data.get('tentativeConfirmBy') : null,
      headcount: Number(data.get('headcount')),
      plusOneNames: String(data.get('plusOneNames')).split('\n').map((name) => name.trim()).filter(Boolean),
      events: data.getAll('events'),
      notes: data.get('notes'),
      travel: {
        mode: data.get('travelMode') || undefined,
        hub: data.get('travelHub') || undefined,
        arrivalAt: arrival ? new Date(arrival).toISOString() : null,
        carrierNumber: data.get('carrierNumber')
      }
    };

    const submit = document.getElementById('rsvp-submit');
    submit.disabled = true;
    try {
      const response = await fetch(`${apiBase}${editingCode ? `/api/rsvp/${editingCode}` : '/api/rsvp'}`, {
        method: editingCode ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) {
        const detail = result.details?.map((issue) => issue.message).join(' ');
        throw new Error(detail || result.error || 'Your RSVP could not be saved.');
      }
      fill(result);
      showFeedback(`Thank you! Save this edit code: ${result.lookupCode}. You will need it to update your RSVP.`);
    } catch (error) {
      showFeedback(error.message, true);
    } finally {
      submit.disabled = false;
    }
  });
};
