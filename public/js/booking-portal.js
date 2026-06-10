// ==========================================================================
// Candidate Booking Page — Goals 5 (token security)
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  const loadingView = document.getElementById('booking-loading-view');
  const errorView = document.getElementById('booking-error-view');
  const mainView = document.getElementById('booking-main-view');
  const successView = document.getElementById('booking-success-view');
  const errorTitle = document.getElementById('error-title');
  const errorDesc = document.getElementById('error-desc');

  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');

  if (!token) {
    showError('Missing Booking Link', 'No scheduling token was provided in this URL.');
    return;
  }

  let validatedData = null;
  let allSlots = [];
  let selectedSlot = null;

  bootstrap();

  async function bootstrap() {
    try {
      const response = await fetch(`/api/booking/validate/${encodeURIComponent(token)}`);
      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Invalid token');
      }

      validatedData = result.data;
      populateWelcome(validatedData);

      const slotsRes = await fetch(`/api/booking/slots/${encodeURIComponent(token)}`);
      const slotsResult = await slotsRes.json();

      if (!slotsResult.success) {
        throw new Error(slotsResult.error || 'Could not load slots');
      }

      allSlots = slotsResult.data.slots;
      renderDateButtons(allSlots);
      showView(mainView);
    } catch (err) {
      showError('Invalid Scheduling Link', err.message);
    }
  }

  function populateWelcome(data) {
    document.getElementById('candidate-welcome').textContent = `Hello, ${data.candidateName}`;
    document.getElementById('candidate-role-summary').innerHTML =
      `Schedule your interview for <strong>${data.roleTitle}</strong> with <strong>${data.clientName}</strong>.`;
  }

  function renderDateButtons(slots) {
    const grid = document.getElementById('date-buttons-grid');
    const dates = [...new Set(slots.map(s => s.start.split('T')[0]))];

    if (dates.length === 0) {
      document.getElementById('slots-no-availability').style.display = 'block';
      return;
    }

    grid.innerHTML = dates.map((dateStr, i) => {
      const d = new Date(dateStr + 'T12:00:00');
      return `<button class="date-btn ${i === 0 ? 'active' : ''}" data-date="${dateStr}">
        <span class="date-day">${d.toLocaleDateString(undefined, { weekday: 'short' })}</span>
        <span class="date-num">${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
      </button>`;
    }).join('');

    grid.querySelectorAll('.date-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        grid.querySelectorAll('.date-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderTimeSlots(btn.getAttribute('data-date'));
      });
    });

    renderTimeSlots(dates[0]);
  }

  function renderTimeSlots(dateStr) {
    const daySlots = allSlots.filter(s => s.start.startsWith(dateStr));
    const slotsGrid = document.getElementById('time-slots-grid');
    const emptyState = document.getElementById('slots-empty-state');
    const noAvail = document.getElementById('slots-no-availability');

    emptyState.style.display = 'none';
    noAvail.style.display = daySlots.length === 0 ? 'block' : 'none';
    slotsGrid.style.display = daySlots.length > 0 ? 'grid' : 'none';

    slotsGrid.innerHTML = daySlots.map(slot => {
      const time = new Date(slot.start).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
      return `<button class="slot-btn" data-start="${slot.start}" data-end="${slot.end}">${time}</button>`;
    }).join('');

    slotsGrid.querySelectorAll('.slot-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        slotsGrid.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSlot = { start: btn.dataset.start, end: btn.dataset.end };
        document.getElementById('selected-slot-display').textContent =
          new Date(selectedSlot.start).toLocaleString(undefined, {
            weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
          });
        document.getElementById('checkout-footer').style.display = 'flex';
      });
    });
  }

  document.getElementById('cancel-selection-btn')?.addEventListener('click', () => {
    selectedSlot = null;
    document.getElementById('checkout-footer').style.display = 'none';
    document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('active'));
  });

  document.getElementById('confirm-booking-btn')?.addEventListener('click', async () => {
    if (!selectedSlot) return;
    const btn = document.getElementById('confirm-booking-btn');
    btn.disabled = true;

    try {
      const response = await fetch(`/api/booking/confirm/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slotStart: selectedSlot.start, slotEnd: selectedSlot.end }),
      });
      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Booking failed');
      }

      document.getElementById('success-summary').textContent =
        `Your interview is confirmed for ${new Date(selectedSlot.start).toLocaleString()}.`;
      document.getElementById('success-candidate-email').textContent = validatedData.candidateEmail;
      document.getElementById('success-client-gmail').textContent = validatedData.clientName;
      showView(successView);
    } catch (err) {
      alert(`Error: ${err.message}`);
      btn.disabled = false;
    }
  });

  function showError(title, desc) {
    errorTitle.textContent = title;
    errorDesc.textContent = desc;
    showView(errorView);
  }

  function showView(view) {
    [loadingView, errorView, mainView, successView].forEach(v => {
      if (v) v.style.display = 'none';
    });
    view.style.display = 'block';
    if (window.lucide) window.lucide.createIcons();
  }
});
