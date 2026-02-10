
let complaints = [];
let filteredComplaints = [];
let currentFilter = 'all';

document.addEventListener('DOMContentLoaded', () => {
    loadComplaints();
    setupEventListeners();
});

function setupEventListeners() {
    const searchInput = document.getElementById('search-input');
    searchInput.addEventListener('input', handleSearch);

    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            currentFilter = btn.dataset.filter;
            filterComplaints();
        });
    });
}

async function loadComplaints() {
    try {
        const response = await fetch('/complaints');
        const data = await response.json();

        if (data.success) {
            complaints = data.data;
            filteredComplaints = complaints;
            updateStatistics();
            renderComplaints();
        } else {
            showError('Failed to load complaints');
        }
    } catch (error) {
        console.error('Error loading complaints:', error);
        showError('Failed to load complaints');
    }
}

function updateStatistics() {
    const total = complaints.length;
    const pending = complaints.filter(c => c.status === 'pending').length;
    const resolved = complaints.filter(c => c.status === 'resolved').length;
    const rejected = complaints.filter(c => c.status === 'rejected').length;

    document.getElementById('total-count').textContent = total;
    document.getElementById('pending-count').textContent = pending;
    document.getElementById('resolved-count').textContent = resolved;
    document.getElementById('rejected-count').textContent = rejected;
}

function filterComplaints() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();

    filteredComplaints = complaints.filter(complaint => {
        const statusMatch = currentFilter === 'all' || complaint.status === currentFilter;

        const searchMatch = searchTerm === '' ||
            complaint.id.toLowerCase().includes(searchTerm) ||
            complaint.name.toLowerCase().includes(searchTerm) ||
            complaint.subject.toLowerCase().includes(searchTerm);

        return statusMatch && searchMatch;
    });

    renderComplaints();
}

function handleSearch(e) {
    filterComplaints();
}

function renderComplaints() {
    const container = document.getElementById('complaints-container');

    if (filteredComplaints.length === 0) {
        container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📭</div>
        <div class="empty-state-text">No complaints found</div>
      </div>
    `;
        return;
    }

    container.innerHTML = `
    <div class="complaints-list">
      ${filteredComplaints.map(complaint => createComplaintHTML(complaint)).join('')}
    </div>
  `;

    attachComplaintEventListeners();
}

function createComplaintHTML(complaint) {
    return `
    <div class="complaint-item fade-in" data-id="${complaint.id}">
      <div class="complaint-header">
        <div class="complaint-id-status">
          <span class="complaint-id">${complaint.id}</span>
          <span class="status-badge ${complaint.status}">${complaint.status}</span>
        </div>
        <button class="expand-btn" onclick="toggleDetails('${complaint.id}')">
          <span class="expand-icon">▼</span>
        </button>
      </div>

      <h3 class="complaint-subject">${escapeHtml(complaint.subject)}</h3>

      <div class="complaint-meta">
        <div class="complaint-meta-item">
          <span>👤</span>
          <span>${escapeHtml(complaint.name)}</span>
        </div>
        <div class="complaint-meta-item">
          <span>📧</span>
          <span>${escapeHtml(complaint.email)}</span>
        </div>
        <div class="complaint-meta-item">
          <span>🕒</span>
          <span>Submitted: ${complaint.submittedAt}</span>
        </div>
      </div>

      <div class="complaint-details hidden" id="details-${complaint.id}">
        <p class="complaint-description"><strong>Description:</strong><br>${escapeHtml(complaint.description)}</p>

        <div class="complaint-actions">
          <select class="status-select" onchange="updateStatus('${complaint.id}', this.value)">
            <option value="pending" ${complaint.status === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="resolved" ${complaint.status === 'resolved' ? 'selected' : ''}>Resolved</option>
            <option value="rejected" ${complaint.status === 'rejected' ? 'selected' : ''}>Rejected</option>
          </select>
          <button class="btn btn-danger btn-small" onclick="deleteComplaint('${complaint.id}')">
            <span>Delete</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

function toggleDetails(id) {
    const details = document.getElementById(`details-${id}`);
    const expandIcon = document.querySelector(`[data-id="${id}"] .expand-icon`);

    if (details.classList.contains('hidden')) {
        details.classList.remove('hidden');
        expandIcon.textContent = '▲';
    } else {
        details.classList.add('hidden');
        expandIcon.textContent = '▼';
    }
}

async function updateStatus(id, status) {
    try {
        const response = await fetch(`/complaints/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status })
        });

        const data = await response.json();

        if (data.success) {
            showToast(`Complaint ${id} status updated to ${status}`, 'success');
            await loadComplaints();
            filterComplaints();
        } else {
            showToast(data.message || 'Failed to update status', 'error');
        }
    } catch (error) {
        console.error('Error updating status:', error);
        showToast('Failed to update status', 'error');
    }
}

async function deleteComplaint(id) {
    if (!confirm(`Are you sure you want to delete complaint ${id}?`)) {
        return;
    }

    try {
        const response = await fetch(`/complaints/${id}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.success) {
            showToast(`Complaint ${id} deleted successfully`, 'success');
            await loadComplaints();
            filterComplaints();
        } else {
            showToast(data.message || 'Failed to delete complaint', 'error');
        }
    } catch (error) {
        console.error('Error deleting complaint:', error);
        showToast('Failed to delete complaint', 'error');
    }
}

function attachComplaintEventListeners() {

}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function showError(message) {
    const container = document.getElementById('complaints-container');
    container.innerHTML = `
    <div class="empty-state">
      <div class="empty-state-icon">⚠️</div>
      <div class="empty-state-text">${message}</div>
    </div>
  `;
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}
