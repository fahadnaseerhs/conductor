// ==========================================================================
// Client Portal Frontend Script
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const authView = document.getElementById('client-auth-view');
  const dashboardView = document.getElementById('client-dashboard-view');
  const loginForm = document.getElementById('client-login-form');
  const codeInput = document.getElementById('client-code-input');
  const authError = document.getElementById('auth-error-msg');
  
  const clientNameDisplay = document.getElementById('client-company-name');
  const clientCodeDisplay = document.getElementById('client-code-display');
  const googleStatusPill = document.getElementById('google-conn-status');
  const connectGoogleBtn = document.getElementById('connect-google-btn');
  const disconnectGoogleBtn = document.getElementById('disconnect-google-btn');
  
  const oauthDisconnectedPanel = document.getElementById('oauth-disconnected-panel');
  const oauthConnectedPanel = document.getElementById('oauth-connected-panel');
  const oauthConnectedEmail = document.getElementById('oauth-connected-email');
  
  const logoutBtn = document.getElementById('client-logout-btn');
  const saveAvailabilityBtn = document.getElementById('save-availability-btn');

  let currentClientCode = null;

  // Check URL query parameters for login code (e.g. ?code=CLI-001)
  const urlParams = new URLSearchParams(window.location.search);
  const codeFromUrl = urlParams.get('code');
  if (codeFromUrl) {
    attemptLogin(codeFromUrl);
  }

  // Handle Login form
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = codeInput.value.trim().toUpperCase();
      if (!code) return;
      attemptLogin(code);
    });
  }

  // Handle Logout
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      currentClientCode = null;
      localStorage.removeItem('clientCode');
      
      // Update URL without reloading
      const url = new URL(window.location);
      url.searchParams.delete('code');
      window.history.pushState({}, '', url);

      authView.style.display = 'flex';
      dashboardView.style.display = 'none';
      if (loginForm) loginForm.reset();
      authError.style.display = 'none';
    });
  }

  // Attempt login with Client Code
  async function attemptLogin(code) {
    try {
      authError.style.display = 'none';
      const response = await fetch(`/api/client/${code}`);
      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Invalid Client Code');
      }

      const client = result.data;
      currentClientCode = client.clientCode;
      localStorage.setItem('clientCode', currentClientCode);
      
      // Update URL query string
      const url = new URL(window.location);
      url.searchParams.set('code', currentClientCode);
      window.history.pushState({}, '', url);

      // Render client info
      clientNameDisplay.textContent = client.name;
      clientCodeDisplay.textContent = client.clientCode;
      
      // Show dashboard
      authView.style.display = 'none';
      dashboardView.style.display = 'flex';

      // Set OAuth status
      updateOAuthUI(client.googleConnected, client.gmail);
      
      // Load availability
      setupAvailabilityUI(client.availabilityWindows);
      
      if (window.lucide) window.lucide.createIcons();
    } catch (err) {
      console.error(err);
      authError.textContent = err.message || 'Error communicating with server.';
      authError.style.display = 'block';
    }
  }

  function updateOAuthUI(isConnected, email) {
    if (isConnected) {
      googleStatusPill.className = 'google-status-pill badge badge-status-active';
      googleStatusPill.innerHTML = `<i data-lucide="check-circle"></i><span>Google Calendar Connected</span>`;
      
      oauthDisconnectedPanel.style.display = 'none';
      oauthConnectedPanel.style.display = 'block';
      oauthConnectedEmail.textContent = email || '';
    } else {
      googleStatusPill.className = 'google-status-pill badge badge-outline';
      googleStatusPill.innerHTML = `<i data-lucide="alert-circle" class="text-warning"></i><span>Google Calendar Not Connected</span>`;
      
      oauthDisconnectedPanel.style.display = 'block';
      oauthConnectedPanel.style.display = 'none';
    }
    if (window.lucide) window.lucide.createIcons();
  }

  // Configure availability UI with data
  function setupAvailabilityUI(windows) {
    // Reset all checkboxes to unchecked first
    document.querySelectorAll('.day-enable').forEach(checkbox => {
      checkbox.checked = false;
      toggleRowInputs(checkbox, false);
    });

    if (!windows || windows.length === 0) return;

    windows.forEach(w => {
      const row = document.querySelector(`.availability-day-row[data-day="${w.dayOfWeek}"]`);
      if (row) {
        const checkbox = row.querySelector('.day-enable');
        const startInput = row.querySelector('.time-start');
        const endInput = row.querySelector('.time-end');

        checkbox.checked = true;
        toggleRowInputs(checkbox, true);
        startInput.value = w.startTime;
        endInput.value = w.endTime;
      }
    });
  }

  // Handle checkboxes toggling inputs
  document.querySelectorAll('.day-enable').forEach(checkbox => {
    checkbox.addEventListener('change', (e) => {
      toggleRowInputs(e.target, e.target.checked);
    });
  });

  function toggleRowInputs(checkbox, isEnabled) {
    const row = checkbox.closest('.availability-day-row');
    const timeInputs = row.querySelectorAll('input[type="time"]');
    timeInputs.forEach(input => {
      input.disabled = !isEnabled;
    });
  }

  // Save availability
  if (saveAvailabilityBtn) {
    saveAvailabilityBtn.addEventListener('click', async () => {
      const windows = [];
      const rows = document.querySelectorAll('.availability-day-row');
      
      rows.forEach(row => {
        const day = parseInt(row.getAttribute('data-day'));
        const checkbox = row.querySelector('.day-enable');
        const startTime = row.querySelector('.time-start').value;
        const endTime = row.querySelector('.time-end').value;

        if (checkbox.checked) {
          windows.push({
            dayOfWeek: day,
            startTime,
            endTime
          });
        }
      });

      try {
        const response = await fetch(`/api/client/${currentClientCode}/availability`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ windows })
        });
        
        const result = await response.json();
        if (!result.success) {
          throw new Error(result.error || 'Failed to save availability');
        }

        alert('Availability windows saved successfully!');
      } catch (err) {
        console.error(err);
        alert(`Error: ${err.message}`);
      }
    });
  }

  // Connect Google Calendar (mock behavior for now, or oauth redirect)
  if (connectGoogleBtn) {
    connectGoogleBtn.addEventListener('click', () => {
      // Direct redirect to connect calendar OAuth flow
      window.location.href = `/api/client/${currentClientCode}/connect-calendar`;
    });
  }

  // Disconnect Google Calendar
  if (disconnectGoogleBtn) {
    disconnectGoogleBtn.addEventListener('click', async () => {
      try {
        const response = await fetch(`/api/client/${currentClientCode}/disconnect-calendar`, {
          method: 'POST'
        });
        const result = await response.json();
        if (result.success) {
          updateOAuthUI(false, null);
          alert('Google Calendar disconnected.');
        } else {
          alert('Failed to disconnect Google Calendar.');
        }
      } catch (err) {
        console.error(err);
        alert('Error communicating with server.');
      }
    });
  }
});
