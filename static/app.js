/**
 * TaskSphere Frontend Client Logic
 * Interacts with:
 * - GET    /api/items
 * - POST   /api/items
 * - GET    /api/items/{item_id}
 * - PUT    /api/items/{item_id}
 * - PATCH  /api/items/{item_id}
 * - DELETE /api/items/{item_id}
 */

// Application State
let appItems = [];
let isEditing = false;
let currentFilter = 'all';
const API_URL = ''; // Relative path because they share the same origin

// DOM Elements
const loadingState = document.getElementById('loading-state');
const emptyState = document.getElementById('empty-state');
const itemsGrid = document.getElementById('items-grid');
const countTotal = document.getElementById('count-total');
const countCompleted = document.getElementById('count-completed');
const countPercent = document.getElementById('count-percent');
const progressBarFill = document.getElementById('progress-bar-fill');
const searchInput = document.getElementById('search-input');

// Modal Elements
const itemModal = document.getElementById('item-modal');
const modalTitle = document.getElementById('modal-title');
const itemForm = document.getElementById('item-form');
const modalItemId = document.getElementById('modal-item-id');
const itemNameInput = document.getElementById('item-name');
const itemDescInput = document.getElementById('item-desc');
const saveModalBtn = document.getElementById('save-modal-btn');

// Button Listeners
document.getElementById('open-add-modal-btn').addEventListener('click', () => openModal(false));
document.getElementById('empty-create-btn').addEventListener('click', () => openModal(false));
document.getElementById('close-modal-btn').addEventListener('click', closeModal);
document.getElementById('cancel-modal-btn').addEventListener('click', closeModal);
itemForm.addEventListener('submit', handleFormSubmit);

// Filter Tab Click Handlers
document.querySelectorAll('.filter-tab').forEach(tab => {
  tab.addEventListener('click', (e) => {
    document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
    e.target.classList.add('active');
    currentFilter = e.target.getAttribute('data-filter');
    renderItems(searchInput.value.trim());
  });
});

// Local Search Filtering
searchInput.addEventListener('input', (e) => {
  renderItems(e.target.value.trim());
});

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
  fetchItems();
});

// Toast System helper
function showToast(message, type = 'info') {
  const wrapper = document.getElementById('toast-wrapper');
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  // Icon select based on toast type
  let icon = '';
  if (type === 'success') {
    icon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
  } else if (type === 'error') {
    icon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
  } else {
    icon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
  }

  toast.innerHTML = `
    ${icon}
    <div class="toast-message">${message}</div>
  `;
  
  wrapper.appendChild(toast);
  
  // Auto-remove toast after 4 seconds
  setTimeout(() => {
    toast.classList.add('removing');
    toast.addEventListener('transitionend', () => toast.remove());
  }, 4000);
}

// ----------------------------------------------------
// 🚀 API Operations (FETCH Calls)
// ----------------------------------------------------

/**
 * 1. GET /api/items
 * Fetches all items from database list
 */
async function fetchItems() {
  setLoading(true);
  try {
    const response = await fetch(`${API_URL}/api/items`);
    if (!response.ok) throw new Error('Failed to load database items');
    
    appItems = await response.json();
    renderItems();
  } catch (error) {
    console.error(error);
    showToast(error.message, 'error');
    setLoading(false);
  }
}

/**
 * 2. POST /api/items & PUT /api/items/{id}
 * Handles creation and full updates
 */
async function handleFormSubmit(e) {
  e.preventDefault();
  
  const name = itemNameInput.value.trim();
  const description = itemDescInput.value.trim();
  const completed = document.getElementById('item-completed').checked;
  const itemId = modalItemId.value;

  if (!name) {
    showToast('Item Name is required', 'error');
    return;
  }

  const payload = { name, description, completed };
  
  try {
    let response;
    if (isEditing) {
      // PUT API (Full Update)
      response = await fetch(`${API_URL}/api/items/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      // POST API (Create)
      response = await fetch(`${API_URL}/api/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    if (!response.ok) {
      const errDetail = await response.json();
      throw new Error(errDetail.detail || 'API operation failed');
    }

    const result = await response.json();
    
    if (isEditing) {
      showToast(`Successfully updated: "${result.name}" (PUT)`, 'success');
    } else {
      showToast(`Successfully created: "${result.name}" (POST)`, 'success');
    }

    closeModal();
    fetchItems(); // Reload database items
  } catch (error) {
    console.error(error);
    showToast(error.message, 'error');
  }
}

/**
 * 3. PATCH /api/items/{id}
 * Partially updates fields (e.g. only description or title dynamically)
 */
async function triggerPatchUpdate(id, key, val) {
  const payload = {};
  payload[key] = val;

  try {
    const response = await fetch(`${API_URL}/api/items/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errDetail = await response.json();
      throw new Error(errDetail.detail || 'Patch operation failed');
    }

    const updatedItem = await response.json();
    showToast(`Successfully updated ${key} via PATCH!`, 'success');
    
    // Update local state and redraw silently
    const idx = appItems.findIndex(x => x.id === id);
    if (idx !== -1) {
      appItems[idx] = updatedItem;
      renderItems(searchInput.value.trim());
    }
  } catch (error) {
    console.error(error);
    showToast(error.message, 'error');
  }
}

/**
 * 4. DELETE /api/items/{id}
 * Removes item permanently from backend database
 */
async function deleteItem(id, name) {
  if (!confirm(`Are you sure you want to delete "${name}" from the database?`)) return;

  try {
    const response = await fetch(`${API_URL}/api/items/${id}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      const errDetail = await response.json();
      throw new Error(errDetail.detail || 'Delete operation failed');
    }

    showToast(`Deleted item: "${name}"`, 'success');
    fetchItems();
  } catch (error) {
    console.error(error);
    showToast(error.message, 'error');
  }
}

// ----------------------------------------------------
// 🎨 UI Rendering & DOM manipulation
// ----------------------------------------------------

function setLoading(isLoading) {
  if (isLoading) {
    loadingState.classList.remove('hidden');
    itemsGrid.classList.add('hidden');
    emptyState.classList.add('hidden');
  } else {
    loadingState.classList.add('hidden');
  }
}

function renderItems(filterQuery = '') {
  setLoading(false);
  itemsGrid.innerHTML = '';
  
  // Filter by status tab & search query
  const filtered = appItems.filter(item => {
    // 1. Filter Tab logic
    if (currentFilter === 'pending' && item.completed) return false;
    if (currentFilter === 'completed' && !item.completed) return false;

    // 2. Search query logic
    const q = filterQuery.toLowerCase();
    return item.name.toLowerCase().includes(q) || 
           (item.description && item.description.toLowerCase().includes(q));
  });

  // Calculate & Update Stats dynamically
  const totalCount = appItems.length;
  const completedCount = appItems.filter(item => item.completed).length;
  const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  countTotal.textContent = totalCount;
  countCompleted.textContent = completedCount;
  countPercent.textContent = `${percentage}%`;
  progressBarFill.style.width = `${percentage}%`;

  if (filtered.length === 0) {
    itemsGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  itemsGrid.classList.remove('hidden');

  filtered.forEach(item => {
    const card = document.createElement('div');
    card.className = `item-card ${item.completed ? 'completed' : ''}`;
    card.id = `card-${item.id}`;
    
    card.innerHTML = `
      <div>
        <div class="item-card-header">
          <div class="card-header-left">
            <button class="completion-toggle-btn" title="${item.completed ? 'Mark as Pending' : 'Mark as Completed'}">
              <span class="toggle-circle"></span>
            </button>
            <span class="item-id-badge">ID: ${item.id}</span>
          </div>
          <div class="card-action-buttons">
            <button class="btn-icon edit-btn" title="Full Update (PUT)">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4z"/></svg>
            </button>
            <button class="btn-icon delete-btn" title="Delete Item">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
            </button>
          </div>
        </div>
        <h3 class="item-title">${escapeHTML(item.name)}</h3>
        <p class="item-description ${item.description ? '' : 'empty'}">
          ${item.description ? escapeHTML(item.description) : 'No description provided.'}
        </p>
      </div>

      <div class="item-card-actions">
        <!-- Inline PATCH forms to demonstrate partial updates -->
        <div class="patch-inputs">
          <input type="text" 
                 class="patch-input-inline desc-patch" 
                 placeholder="Quick PATCH description..." 
                 title="Press Enter to update description only via PATCH">
        </div>
      </div>
    `;

    // Event Listeners
    card.querySelector('.completion-toggle-btn').addEventListener('click', () => {
      triggerPatchUpdate(item.id, 'completed', !item.completed);
    });
    card.querySelector('.edit-btn').addEventListener('click', () => openModal(true, item));
    card.querySelector('.delete-btn').addEventListener('click', () => deleteItem(item.id, item.name));
    
    // Inline description PATCH listener (triggers on Enter)
    const patchInput = card.querySelector('.desc-patch');
    patchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        const val = patchInput.value.trim();
        if (val) {
          triggerPatchUpdate(item.id, 'description', val);
        } else {
          showToast('Please type a value to PATCH the description', 'error');
        }
      }
    });

    itemsGrid.appendChild(card);
  });
}

// ----------------------------------------------------
// 🛠️ Modal Controllers & Helpers
// ----------------------------------------------------

function openModal(editMode = false, item = null) {
  isEditing = editMode;
  itemForm.reset();
  
  if (editMode && item) {
    modalTitle.textContent = 'Edit Item (PUT)';
    modalItemId.value = item.id;
    itemNameInput.value = item.name;
    itemDescInput.value = item.description || '';
    document.getElementById('item-completed').checked = item.completed || false;
    saveModalBtn.textContent = 'Save Changes';
  } else {
    modalTitle.textContent = 'Create New Item';
    modalItemId.value = '';
    document.getElementById('item-completed').checked = false;
    saveModalBtn.textContent = 'Create Item';
  }
  
  itemModal.classList.remove('hidden');
  itemNameInput.focus();
}

function closeModal() {
  itemModal.classList.add('hidden');
}

// Simple HTML Escaping helper to prevent XSS
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
