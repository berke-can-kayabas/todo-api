const API_URL = 'http://localhost:3000/api';
const token = localStorage.getItem('token');
if (!token) window.location.href = 'login.html';

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.location.href = 'login.html';
}

async function fetchWithAuth(url, options = {}) {
    const headers = {
        ...options.headers,
        'Authorization': `Bearer ${token}`
    };
    const response = await window.fetch(url, { ...options, headers });
    if (response.status === 401 || response.status === 403) {
        logout();
    }
    return response;
}

document.addEventListener('DOMContentLoaded', () => {
    fetchBoard();
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', filterCards);
    }
});

let draggedCard = null;

async function fetchBoard() {
    try {
        const res = await fetchWithAuth(`${API_URL}/columns`);
        const columns = await res.json();
        renderBoard(columns);
    } catch (error) {
        console.error("Veri çekme hatası:", error);
    }
}

function renderBoard(columns) {
    const board = document.getElementById('board');
    board.innerHTML = '';

    columns.forEach(col => {
        const columnDiv = document.createElement('div');
        columnDiv.className = 'column';
        columnDiv.dataset.id = col.id;

        // Header
        columnDiv.innerHTML = `
            <div class="column-header" style="justify-content: space-between; align-items: center;">
                <div style="display:flex; align-items:center; gap:8px;">
                    <span ondblclick="editColumn(${col.id}, '${col.title}')" style="cursor:pointer;" title="Düzenlemek için çift tıklayın">${col.title}</span>
                    <span class="count-badge" style="font-size:0.8rem; opacity:0.8">(${col.cards.length})</span>
                </div>
                <div class="column-actions">
                    <button onclick="editColumn(${col.id}, '${col.title}')" style="background:none; border:none; cursor:pointer;" title="Düzenle">✏️</button>
                    <button onclick="deleteColumn(${col.id})" style="background:none; border:none; cursor:pointer;" title="Sil">🗑️</button>
                </div>
            </div>
            <div class="card-list" id="col-${col.id}" ondragover="handleDragOver(event)" ondrop="handleDrop(event, ${col.id})">
                <!-- Kartlar -->
            </div>
            <button class="add-card-btn" onclick="addCard(${col.id})">+ Yeni Kart</button>
        `;

        const list = columnDiv.querySelector('.card-list');

        col.cards.forEach(card => {
            const cardEl = createCardElement(card);
            list.appendChild(cardEl);
        });

        board.appendChild(columnDiv);
    });

    const addColumnDiv = document.createElement('div');
    addColumnDiv.className = 'add-column-div';
    addColumnDiv.innerText = "+ Yeni Liste Ekle";
    addColumnDiv.onclick = addColumn;
    board.appendChild(addColumnDiv);
}

function toggleFilterMenu() {
    const menu = document.getElementById('filterMenuContent');
    menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
}

function applyFilters() {
    filterCards();
    sortCards();
    document.getElementById('filterMenuContent').style.display = 'none';
}

function resetFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('filterPriority').value = 'all';
    document.getElementById('sortSelect').value = 'default';
    applyFilters();
}

window.addEventListener('click', (e) => {
    if (!e.target.closest('.filter-dropdown')) {
        const menu = document.getElementById('filterMenuContent');
        if (menu) menu.style.display = 'none';
    }
});

async function addColumn() {
    const title = prompt("Liste Başlığı:");
    if (!title) return;

    try {
        await fetchWithAuth(`${API_URL}/columns`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title })
        });
        fetchBoard();
    } catch (error) {
        console.error("Kolon ekleme hatası:", error);
    }
}

function createCardElement(card) {
    const el = document.createElement('div');
    el.className = 'card';
    el.draggable = true;
    el.dataset.id = card.id;
    el.dataset.position = card.position;
    el.dataset.title = card.title.toLocaleLowerCase('tr-TR');
    el.dataset.dueDate = card.due_date;
    el.dataset.color = card.color || '#FFFFFF';
    el.dataset.isCompleted = card.is_completed || 'false';

    if (card.color) {
        el.style.backgroundColor = card.color;
    }

    let dateHtml = '';
    if (card.due_date) {
        const date = new Date(card.due_date);
        const today = new Date();
        const diffDays = Math.ceil((date - today) / (1000 * 60 * 60 * 24));
        let dateClass = '';

        if (diffDays < 0) dateClass = 'overdue';
        else if (diffDays <= 3) dateClass = 'approaching';

        const dateStr = date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
        dateHtml = `<div class="date-badge ${dateClass}">📅 ${dateStr}</div>`;
    }

    const completedClass = card.is_completed ? 'checked' : '';
    const textClass = card.is_completed ? 'completed-text' : '';

    el.innerHTML = `
        <div style="display:flex; align-items:flex-start; gap:10px;">
            <div class="round-checkbox ${completedClass}" onclick="toggleComplete(event, ${card.id})"></div>
            <div style="flex:1;">
                <div class="card-title ${textClass}">${card.title}</div>
                <div class="card-desc">${card.description || ''}</div>
                <div class="card-meta">
                    ${dateHtml}
                    <span class="badge badge-${card.priority || 'Normal'}">${card.priority || 'Normal'}</span>
                </div>
            </div>
        </div>
        <div class="card-actions" style="position:absolute; top:5px; right:5px; opacity:0; transition:0.2s;">
            <button onclick="openEditModal(${card.id})" class="action-btn edit-btn" style="border:none; background:none; cursor:pointer; margin-right: 5px;">✏️</button>
            <button onclick="deleteCard(${card.id})" class="action-btn delete-btn" style="border:none; background:none; cursor:pointer;">🗑️</button>
        </div>
    `;

    el.addEventListener('mouseenter', () => el.querySelector('.card-actions').style.opacity = 1);
    el.addEventListener('mouseleave', () => el.querySelector('.card-actions').style.opacity = 0);

    el.addEventListener('dragstart', (e) => {
        draggedCard = el;
        e.target.classList.add('dragging');
    });

    el.addEventListener('dragend', (e) => {
        e.target.classList.remove('dragging');
        draggedCard = null;
    });

    return el;
}

function sortCards() {
    const sortBy = document.getElementById('sortSelect').value;
    const columns = document.querySelectorAll('.card-list');

    columns.forEach(list => {
        const cards = Array.from(list.children);

        cards.sort((a, b) => {
            const dateA = a.dataset.dueDate && a.dataset.dueDate !== 'null' ? new Date(a.dataset.dueDate).getTime() : null;
            const dateB = b.dataset.dueDate && b.dataset.dueDate !== 'null' ? new Date(b.dataset.dueDate).getTime() : null;
            const posA = parseInt(a.dataset.position);
            const posB = parseInt(b.dataset.position);

            if (sortBy === 'date-asc') {
                if (dateA === null) return 1;
                if (dateB === null) return -1;
                return dateA - dateB;
            } else if (sortBy === 'date-desc') {
                if (dateA === null) return 1;
                if (dateB === null) return -1;
                return dateB - dateA;
            } else {
                return posA - posB;
            }
        });

        cards.forEach(card => list.appendChild(card));
    });
}

async function toggleComplete(e, id) {
    e.stopPropagation();
    const cardEl = document.querySelector(`.card[data-id='${id}']`);
    const isCompleted = cardEl.dataset.isCompleted === 'true';
    const newStatus = !isCompleted;

    try {
        await fetchWithAuth(`${API_URL}/cards/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_completed: newStatus })
        });
        fetchBoard();
    } catch (error) {
        console.error("Tamamlama hatası:", error);
    }
}

let currentColumnId = null;
let editingCardId = null;

function addCard(columnId) {
    currentColumnId = columnId;
    editingCardId = null;

    const modalTitle = document.querySelector('#addCardModal h2');
    if (modalTitle) modalTitle.innerText = "Yeni Kart Ekle";

    const modal = document.getElementById('addCardModal');
    modal.style.display = 'flex';
    document.getElementById('addCardForm').reset();
    document.getElementById('cardTitle').focus();

    const defaultColor = document.querySelector('input[name="cardColor"][value="#FFFFFF"]');
    if (defaultColor) defaultColor.checked = true;
}

function openEditModal(cardId) {
    editingCardId = cardId;
    currentColumnId = null;

    const modalTitle = document.querySelector('#addCardModal h2');
    if (modalTitle) modalTitle.innerText = "Kart Düzenle";

    const modal = document.getElementById('addCardModal');
    modal.style.display = 'flex';

    const cardEl = document.querySelector(`.card[data-id='${cardId}']`);
    if (!cardEl) return;

    const title = cardEl.querySelector('.card-title').innerText;
    const desc = cardEl.querySelector('.card-desc').innerText;
    const prioritySpan = cardEl.querySelector('.badge');
    const priority = prioritySpan ? prioritySpan.innerText : 'Normal';
    const dueDate = cardEl.dataset.dueDate;
    const color = cardEl.dataset.color || '#FFFFFF';

    document.getElementById('cardTitle').value = title;
    document.getElementById('cardDesc').value = desc;
    document.getElementById('cardPriority').value = priority;

    // Renk Seçimi
    const colorInput = document.querySelector(`input[name="cardColor"][value="${color}"]`);
    if (colorInput) colorInput.checked = true;

    if (dueDate && dueDate !== 'null') {
        const d = new Date(dueDate);
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        document.getElementById('cardDate').value = d.toISOString().slice(0, 16);
    } else {
        document.getElementById('cardDate').value = '';
    }
}

// Modal Kapatma
function closeModal() {
    const modal = document.getElementById('addCardModal');
    modal.style.display = 'none';
    currentColumnId = null;
    editingCardId = null;
}

// Form Gönderimi
async function handleFormSubmit(e) {
    e.preventDefault();

    const title = document.getElementById('cardTitle').value;
    const description = document.getElementById('cardDesc').value;
    const priority = document.getElementById('cardPriority').value;
    const dateInput = document.getElementById('cardDate').value;
    const dueDate = dateInput ? dateInput : null;

    // Seçili Rengi Al
    const selectedColorInput = document.querySelector('input[name="cardColor"]:checked');
    const color = selectedColorInput ? selectedColorInput.value : '#FFFFFF';

    try {
        if (editingCardId) {
            const res = await fetchWithAuth(`${API_URL}/cards/${editingCardId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title, description, priority, due_date: dueDate, color
                })
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Güncelleme başarısız');
            }
        } else {
            if (!currentColumnId) {
                alert("Hata: Hangi listeye ekleneceği bilinmiyor!");
                return;
            }
            const res = await fetchWithAuth(`${API_URL}/cards`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    column_id: currentColumnId,
                    title: title,
                    description: description,
                    priority: priority,
                    due_date: dueDate,
                    color: color
                })
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Kart ekleme başarısız');
            }
        }

        closeModal();
        fetchBoard();
    } catch (error) {
        console.error("İşlem hatası:", error);
        alert("Bir hata oluştu: " + error.message);
    }
}

// Modal dışına tıklayınca kapatma
window.onclick = function (event) {
    const modal = document.getElementById('addCardModal');
    if (event.target == modal) {
        closeModal();
    }
}

function filterCards() {
    const searchInput = document.getElementById('searchInput').value.toLocaleLowerCase('tr-TR');
    const priorityFilter = document.getElementById('filterPriority').value;

    const cards = document.querySelectorAll('.card');

    cards.forEach(card => {
        const title = card.dataset.title;
        const priorityBadge = card.querySelector('.badge');
        const priority = priorityBadge ? priorityBadge.innerText : 'Normal';

        const matchesSearch = title.includes(searchInput);
        const matchesPriority = priorityFilter === 'all' || priority === priorityFilter;

        if (matchesSearch && matchesPriority) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// Kart Silme
async function deleteCard(id) {
    if (!confirm("Silmek istiyor musunuz?")) return;
    await fetchWithAuth(`${API_URL}/cards/${id}`, { method: 'DELETE' });
    fetchBoard();
}

// Sürükle ve Bırak
function handleDragOver(e) {
    e.preventDefault();
    const container = e.currentTarget;
    const afterElement = getDragAfterElement(container, e.clientY);

    if (afterElement == null) {
        container.appendChild(draggedCard);
    } else {
        container.insertBefore(draggedCard, afterElement);
    }
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.card:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;

        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

async function handleDrop(e, targetColumnId) {
    e.preventDefault();
    const cardId = draggedCard.dataset.id;
    const container = document.getElementById(`col-${targetColumnId}`);
    const cards = [...container.querySelectorAll('.card')];
    const newPosition = cards.indexOf(draggedCard);

    try {
        await fetchWithAuth(`${API_URL}/cards/${cardId}/move`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                targetColumnId: targetColumnId,
                newPosition: newPosition
            })
        });

        // Backend güncellemesi başarılı olunca
        fetchBoard();

    } catch (error) {
        console.error("Taşıma hatası:", error);
        alert("Taşıma başarısız oldu!");
        fetchBoard();
    }
}

function updateColumnCounts() {
    document.querySelectorAll('.column').forEach(col => {
        const count = col.querySelectorAll('.card').length;
        const countSpan = col.querySelector('.count-badge');
        if (countSpan) countSpan.innerText = `(${count})`;
    });
}

// Kolon Düzenleme
async function editColumn(id, currentTitle) {
    const newTitle = prompt("Yeni liste adı:", currentTitle);
    if (!newTitle || newTitle === currentTitle) return;

    try {
        await fetchWithAuth(`${API_URL}/columns/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: newTitle })
        });
        fetchBoard();
    } catch (error) {
        console.error("Kolon güncelleme hatası:", error);
    }
}

// Kolon Silme
async function deleteColumn(id) {
    if (!confirm("Bu listeyi ve içindeki tüm kartları silmek istediğinize emin misiniz?")) return;

    try {
        await fetchWithAuth(`${API_URL}/columns/${id}`, { method: 'DELETE' });
        fetchBoard();
    } catch (error) {
        console.error("Kolon silme hatası:", error);
    }
}
