// ==========================================================================
// Tethr Control Panel Frontend Script
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  // 1. Tab Navigation System
  const navButtons = document.querySelectorAll('.nav-btn');
  const tabContents = document.querySelectorAll('.tab-content');
  const pageTitle = document.getElementById('page-title');
  const pageSubtitle = document.getElementById('page-subtitle');

  const tabMeta = {
    'clients-tab': {
      title: 'Client Management',
      subtitle: 'Add clients, view active profiles, and manage system codes.'
    },
    'roles-tab': {
      title: 'Role Management',
      subtitle: 'Map job descriptions to client profiles and Notion database boards.'
    },
    'pipeline-tab': {
      title: 'Candidate Pipeline',
      subtitle: 'Track candidate stages in sync with your Notion Kanban boards.'
    },
    'logs-tab': {
      title: 'Communication & Event Log',
      subtitle: 'Audit email dispatch, booking events, and stage transitions.'
    },
    'sandbox-tab': {
      title: 'Developer Sandbox',
      subtitle: 'Simulate Notion events, Google Calendar responses, and mock emails.'
    }
  };

  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      if (!targetTab) return;

      // Update nav buttons active state
      navButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Update tab contents visibility
      tabContents.forEach(tab => {
        tab.classList.remove('active');
        if (tab.id === targetTab) {
          tab.classList.add('active');
        }
      });

      // Update header titles
      if (tabMeta[targetTab]) {
        pageTitle.textContent = tabMeta[targetTab].title;
        pageSubtitle.textContent = tabMeta[targetTab].subtitle;
      }

      // Re-trigger icon creation for dynamic loads
      if (window.lucide) {
        window.lucide.createIcons();
      }

      // Special tab load initializations
      if (targetTab === 'clients-tab') {
        loadClients();
      } else if (targetTab === 'roles-tab') {
        loadRolesAndClientsDropdown();
      } else if (targetTab === 'pipeline-tab') {
        loadPipeline();
      } else if (targetTab === 'logs-tab') {
        loadCommunicationLogs();
      } else if (targetTab === 'sandbox-tab') {
        loadSandboxRoles();
        loadOutbox();
      }
    });
  });

  // 2. Client Management API calls
  const addClientForm = document.getElementById('add-client-form');
  const clientsTableBody = document.querySelector('#clients-table tbody');
  const refreshClientsBtn = document.getElementById('refresh-clients-btn');

  async function loadClients() {
    try {
      showTableLoading(clientsTableBody, 6);
      const response = await fetch('/api/internal/clients');
      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch clients');
      }

      const clients = result.data;
      renderClientsTable(clients);
    } catch (err) {
      console.error(err);
      renderTableError(clientsTableBody, 6, 'Failed to load clients. Is the server running?');
    }
  }

  function renderClientsTable(clients) {
    if (!clients || clients.length === 0) {
      clientsTableBody.innerHTML = `
        <tr class="table-empty-row">
          <td colspan="6">
            <div class="empty-state">
              <i data-lucide="inbox"></i>
              <p>No clients registered yet.</p>
            </div>
          </td>
        </tr>
      `;
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    clientsTableBody.innerHTML = clients.map(client => `
      <tr>
        <td><strong class="text-primary">${client.clientCode}</strong></td>
        <td><strong>${client.name}</strong></td>
        <td><code>${client.gmail}</code></td>
        <td>
          <span class="badge badge-outline">
            ${(client._count?.roles ?? client.roleCount ?? (client.roles ? client.roles.length : 0))} Open Roles
          </span>
        </td>
        <td>
          <span class="badge ${client.status === 'ACTIVE' ? 'badge-status-active' : 'badge-outline'}">
            <span class="status-dot ${client.status === 'ACTIVE' ? 'active' : 'inactive'}"></span>
            ${client.status}
          </span>
        </td>
        <td>
          <div class="actions-cell">
            <a href="/client.html?code=${client.clientCode}" target="_blank" class="btn btn-outline btn-sm btn-icon-text">
              <i data-lucide="external-link"></i>
              <span>Portal</span>
            </a>
          </div>
        </td>
      </tr>
    `).join('');

    if (window.lucide) window.lucide.createIcons();
  }

  // Handle registering new client
  if (addClientForm) {
    addClientForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const nameInput = document.getElementById('client-name');
      const gmailInput = document.getElementById('client-gmail');
      
      const name = nameInput.value.trim();
      const gmail = gmailInput.value.trim();

      if (!name || !gmail) return;

      try {
        const response = await fetch('/api/internal/clients', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ name, gmail })
        });

        const result = await response.json();

        if (!result.success) {
          throw new Error(result.error || 'Failed to create client');
        }

        // Clear inputs
        nameInput.value = '';
        gmailInput.value = '';

        // Notify user
        alert(`Successfully registered client: ${result.data.name} (${result.data.clientCode})`);
        
        // Reload list
        loadClients();
      } catch (err) {
        console.error(err);
        alert(`Error: ${err.message}`);
      }
    });
  }

  if (refreshClientsBtn) {
    refreshClientsBtn.addEventListener('click', loadClients);
  }

  // Helper formatting loaders
  function showTableLoading(tbody, colSpan) {
    tbody.innerHTML = `
      <tr>
        <td colspan="${colSpan}" class="text-center">
          <div class="loading-spinner p-4">
            <div class="spinner"></div>
          </div>
        </td>
      </tr>
    `;
  }

  function renderTableError(tbody, colSpan, message) {
    tbody.innerHTML = `
      <tr>
        <td colspan="${colSpan}">
          <div class="empty-state text-error">
            <i data-lucide="alert-circle"></i>
            <p>${message}</p>
          </div>
        </td>
      </tr>
    `;
    if (window.lucide) window.lucide.createIcons();
  }

  // Mock functions for other pages to load clients dropdowns in Roles
  async function loadRolesAndClientsDropdown() {
    const roleClientSelect = document.getElementById('role-client');
    if (!roleClientSelect) return;

    try {
      const response = await fetch('/api/internal/clients');
      const result = await response.json();

      if (result.success) {
        const clients = result.data;
        roleClientSelect.innerHTML = '<option value="" disabled selected>Select a client...</option>' + 
          clients.map(c => `<option value="${c.clientCode}">${c.name} (${c.clientCode})</option>`).join('');
      }
    } catch (e) {
      console.error('Failed to load clients dropdown', e);
    }

    // Also load the roles table
    loadRoles();
  }

  // 3. Role Management API calls
  const addRoleForm = document.getElementById('add-role-form');
  const rolesTableBody = document.querySelector('#roles-table tbody');
  const refreshRolesBtn = document.getElementById('refresh-roles-btn');

  async function loadRoles() {
    try {
      showTableLoading(rolesTableBody, 5);
      const response = await fetch('/api/internal/roles');
      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch roles');
      }

      renderRolesTable(result.data);
    } catch (err) {
      console.error(err);
      renderTableError(rolesTableBody, 5, 'Failed to load roles. Is the server running?');
    }
  }

  function renderRolesTable(roles) {
    if (!roles || roles.length === 0) {
      rolesTableBody.innerHTML = `
        <tr class="table-empty-row">
          <td colspan="5">
            <div class="empty-state">
              <i data-lucide="inbox"></i>
              <p>No role mappings configured yet.</p>
            </div>
          </td>
        </tr>
      `;
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    rolesTableBody.innerHTML = roles.map(role => `
      <tr>
        <td>
          <div class="client-info-cell">
            <strong class="text-primary">${role.client ? role.client.name : role.clientCode}</strong>
            <small>${role.clientCode}</small>
          </div>
        </td>
        <td><strong>${role.title}</strong></td>
        <td><code class="notion-id-code">${formatNotionId(role.notionDbId)}</code></td>
        <td><span class="text-muted">${new Date(role.createdAt).toLocaleDateString()}</span></td>
        <td>
          <div class="actions-cell">
            <span class="badge ${role.isActive !== false ? 'badge-status-active' : 'badge-outline'}">
              <span class="status-dot ${role.isActive !== false ? 'active' : 'inactive'}"></span>
              ${role.isActive !== false ? 'Active' : 'Inactive'}
            </span>
          </div>
        </td>
      </tr>
    `).join('');

    if (window.lucide) window.lucide.createIcons();
  }

  function formatNotionId(id) {
    if (!id || id.length < 12) return id || '—';
    return id.substring(0, 8) + '…' + id.substring(id.length - 4);
  }

  // Handle creating new role
  if (addRoleForm) {
    addRoleForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const clientCodeInput = document.getElementById('role-client');
      const titleInput = document.getElementById('role-title');
      const notionIdInput = document.getElementById('role-notion-id');

      const clientCode = clientCodeInput.value;
      const title = titleInput.value.trim();
      const notionDbId = notionIdInput.value.trim();

      if (!clientCode || !title || !notionDbId) {
        alert('All fields are required.');
        return;
      }

      try {
        const response = await fetch('/api/internal/roles', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ clientCode, title, notionDbId })
        });

        const result = await response.json();

        if (!result.success) {
          throw new Error(result.error || 'Failed to create role');
        }

        // Clear inputs
        titleInput.value = '';
        notionIdInput.value = '';
        clientCodeInput.value = '';

        // Notify user
        alert(`Successfully created role: ${result.data.title} → Notion DB linked`);

        // Reload roles table, client table, and sandbox dropdown
        loadRoles();
        loadClients();
        loadSandboxRoles();
      } catch (err) {
        console.error(err);
        alert(`Error: ${err.message}`);
      }
    });
  }

  if (refreshRolesBtn) {
    refreshRolesBtn.addEventListener('click', () => {
      loadRolesAndClientsDropdown();
    });
  }

  // 4. Candidate Pipeline (Goal 3)
  const syncNotionBtn = document.getElementById('sync-notion-btn');
  const STAGE_COLUMNS = {
    'Approved': 'cards-approved',
    'Link Sent': 'cards-link-sent',
    'Slot Picked': 'cards-slot-picked',
    'Interview Scheduled': 'cards-scheduled',
    'Waiting': 'cards-waiting',
    'Pending Feedback': 'cards-pending-feedback',
  };

  async function loadPipeline() {
    try {
      const response = await fetch('/api/internal/candidates');
      const result = await response.json();
      if (!result.success) throw new Error(result.error);
      renderKanban(result.data);
    } catch (err) {
      console.error('Pipeline load failed', err);
    }
  }

  function renderKanban(candidates) {
    Object.entries(STAGE_COLUMNS).forEach(([stage, colId]) => {
      const container = document.getElementById(colId);
      const column = container?.closest('.kanban-column');
      const countEl = column?.querySelector('.column-count');
      const stageCandidates = (candidates || []).filter(c => c.stage === stage);

      if (countEl) countEl.textContent = stageCandidates.length;
      if (!container) return;

      if (stageCandidates.length === 0) {
        container.innerHTML = '';
        return;
      }

      container.innerHTML = stageCandidates.map(c => `
        <div class="kanban-card">
          <strong>${c.name}</strong>
          <small>${c.email}</small>
          <div class="kanban-card-meta">
            <span class="badge badge-outline">${c.client?.name || c.clientCode}</span>
            ${stage === 'Approved' ? `<button class="btn btn-sm btn-primary approve-btn" data-id="${c.id}">Send Link</button>` : ''}
          </div>
        </div>
      `).join('');

      container.querySelectorAll('.approve-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          try {
            const res = await fetch(`/api/internal/candidates/${btn.dataset.id}/approve`, { method: 'POST' });
            const data = await res.json();
            if (!data.success) throw new Error(data.error);
            alert(data.data.approvalEmailSent ? 'Confirm/Hold email sent to Tethr team.' : 'Approval already pending.');
            loadPipeline();
            loadOutbox();
          } catch (e) {
            alert(`Error: ${e.message}`);
          }
        });
      });
    });
    if (window.lucide) window.lucide.createIcons();
  }

  if (syncNotionBtn) {
    syncNotionBtn.addEventListener('click', async () => {
      try {
        syncNotionBtn.disabled = true;
        const res = await fetch('/api/internal/pipeline/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
        const data = await res.json();
        if (!data.success) throw new Error(data.error);
        alert(`Synced ${data.data.synced} candidates. ${data.data.approvalsTriggered} approval emails triggered.`);
        loadPipeline();
        loadOutbox();
      } catch (e) {
        alert(`Sync failed: ${e.message}`);
      } finally {
        syncNotionBtn.disabled = false;
      }
    });
  }

  // 5. Communication Logs (Goal 13 partial)
  const refreshLogsBtn = document.getElementById('refresh-logs-btn');
  const logsTableBody = document.querySelector('#logs-table tbody');

  async function loadCommunicationLogs() {
    try {
      const res = await fetch('/api/internal/communication-logs');
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      renderLogs(data.data);
    } catch (err) {
      console.error('Logs load failed', err);
    }
  }

  function renderLogs(logs) {
    if (!logs || logs.length === 0) {
      logsTableBody.innerHTML = `<tr class="table-empty-row"><td colspan="6"><div class="empty-state"><p>No activity logs recorded yet.</p></div></td></tr>`;
      return;
    }
    logsTableBody.innerHTML = logs.map(log => `
      <tr>
        <td>${new Date(log.createdAt).toLocaleString()}</td>
        <td><code>${log.recipient}</code></td>
        <td><span class="badge badge-outline">${log.type}</span></td>
        <td>${log.subject}</td>
        <td><span class="badge ${log.status === 'SENT' ? 'badge-status-active' : 'badge-outline'}">${log.status}</span></td>
        <td><button class="btn btn-outline btn-sm view-log-btn" data-body="${encodeURIComponent(log.body)}">View</button></td>
      </tr>
    `).join('');
    logsTableBody.querySelectorAll('.view-log-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('modal-title').textContent = 'Log Details';
        document.getElementById('modal-content').innerHTML = `<pre style="white-space:pre-wrap;font-size:0.85rem">${decodeURIComponent(btn.dataset.body)}</pre>`;
        document.getElementById('modal-container').classList.add('active');
      });
    });
  }

  if (refreshLogsBtn) refreshLogsBtn.addEventListener('click', loadCommunicationLogs);

  document.getElementById('modal-close-btn')?.addEventListener('click', () => {
    document.getElementById('modal-container').classList.remove('active');
  });

  // 6. Developer Sandbox (Goals 3–4)
  const sandboxForm = document.getElementById('sandbox-candidate-form');
  const sandboxRoleSelect = document.getElementById('sandbox-role');
  const emailStream = document.getElementById('email-stream');

  function renderRoleSelectOptions(selectEl, roles, emptyMessage) {
    if (!selectEl) return;
    if (!roles || roles.length === 0) {
      selectEl.innerHTML = `<option value="" disabled selected>${emptyMessage}</option>`;
      return;
    }
    selectEl.innerHTML =
      '<option value="" disabled selected>Select a role...</option>' +
      roles.map(r => `<option value="${r.id}">${r.title} (${r.clientCode})</option>`).join('');
  }

  async function loadSandboxRoles() {
    if (!sandboxRoleSelect) return;
    try {
      const res = await fetch('/api/internal/roles');
      const data = await res.json();
      if (data.success) {
        renderRoleSelectOptions(
          sandboxRoleSelect,
          data.data,
          'No roles yet — create one in Role Management first'
        );
      }
    } catch (e) {
      console.error('Failed to load sandbox roles', e);
      renderRoleSelectOptions(sandboxRoleSelect, [], 'Failed to load roles — is the server running?');
    }
  }

  async function loadOutbox() {
    if (!emailStream) return;
    try {
      const res = await fetch('/api/sandbox/outbox');
      const data = await res.json();
      if (!data.success || !data.data.length) {
        emailStream.innerHTML = `<div class="email-empty-state"><i data-lucide="mail-warning"></i><p>Outbox is empty. Trigger an Approved candidate to send a mock email.</p></div>`;
        if (window.lucide) window.lucide.createIcons();
        return;
      }
      emailStream.innerHTML = data.data.map(email => `
        <div class="email-mock-item">
          <div class="email-mock-header">
            <span class="badge badge-accent">${email.type}</span>
            <small>${new Date(email.createdAt).toLocaleString()}</small>
          </div>
          <strong>To: ${email.recipient}</strong>
          <p class="email-subject">${email.subject}</p>
          <pre class="email-body-preview">${email.body.substring(0, 200)}...</pre>
          ${email.actionLinks ? email.actionLinks.map(l => `
            <a href="${l.url}" target="_blank" class="btn btn-sm btn-primary" style="margin:4px 4px 0 0">${l.label}</a>
          `).join('') : ''}
        </div>
      `).join('');
      if (window.lucide) window.lucide.createIcons();
    } catch (e) {
      console.error('Outbox load failed', e);
    }
  }

  if (sandboxForm) {
    sandboxForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('sandbox-cand-name').value.trim();
      const email = document.getElementById('sandbox-cand-email').value.trim();
      const roleId = sandboxRoleSelect?.value;
      const stage = document.getElementById('sandbox-stage').value;

      if (!roleId) {
        alert('Please select a role first. If the list is empty, go to Role Management and create one.');
        return;
      }

      try {
        const res = await fetch('/api/sandbox/notion/upsert', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, roleId, stage }),
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.error || 'Sandbox upsert failed');
        alert(`Candidate upserted in mock Notion. Synced: ${data.data.syncResult.synced}, approvals: ${data.data.syncResult.approvalsTriggered}`);
        sandboxForm.reset();
        loadOutbox();
        loadPipeline();
      } catch (err) {
        alert(`Error: ${err.message}`);
      }
    });
  }

  // Initial load — prefetch sandbox roles so dropdown is ready before first tab visit
  loadClients();
  loadSandboxRoles();
});

