// ===== STATE =====
let tasks = JSON.parse(localStorage.getItem('edutask_tasks') || '[]');
let currentCategory = 'all';
let currentPriority = 'all';
let currentFilter = 'all';
let currentView = 'list'; // 'list' | 'calendar'
let editingId = null;
let deletingId = null;
let calYear, calMonth;
let searchQuery = '';

// ===== INIT =====
function init() {
  const now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();

  setHeaderDate();
  bindEvents();
  render();

  // Seed sample tasks if empty
  if (tasks.length === 0) seedSampleTasks();
}

function setHeaderDate() {
  const now = new Date();
  const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
  document.getElementById('headerDate').textContent = now.toLocaleDateString('ko-KR', options);
}

function seedSampleTasks() {
  const today = new Date();
  const fmt = (d) => d.toISOString().split('T')[0];
  const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  tasks = [
    { id: uid(), title: '3학년 수학 단원 평가 준비', desc: '덧셈·뺄셈 단원 평가 문제지 제작', category: '수업준비', priority: 'high', dueDate: fmt(add(today, 2)), dueTime: '09:00', completed: false, createdAt: Date.now() },
    { id: uid(), title: '학기말 성적 처리', desc: 'NEIS에 성적 입력 및 통지표 출력', category: '행정업무', priority: 'high', dueDate: fmt(add(today, 5)), dueTime: '17:00', completed: false, createdAt: Date.now() - 1000 },
    { id: uid(), title: '김민준 학부모 상담', desc: '학습 부진 관련 상담 일정', category: '학부모상담', priority: 'medium', dueDate: fmt(add(today, 1)), dueTime: '15:00', completed: false, createdAt: Date.now() - 2000 },
    { id: uid(), title: '온라인 수업 콘텐츠 개발', desc: '구글 슬라이드 활용 디지털 수업자료', category: '수업준비', priority: 'medium', dueDate: fmt(add(today, 7)), dueTime: '', completed: false, createdAt: Date.now() - 3000 },
    { id: uid(), title: '독서 활동 과제 채점', desc: '독후감 및 독서록 피드백 작성', category: '과제관리', priority: 'medium', dueDate: fmt(today), dueTime: '18:00', completed: false, createdAt: Date.now() - 4000 },
    { id: uid(), title: '원격 연수 이수', desc: '2학기 직무 연수 15시간 완료', category: '연수', priority: 'low', dueDate: fmt(add(today, 14)), dueTime: '', completed: true, createdAt: Date.now() - 5000 },
    { id: uid(), title: '학급 환경 정리', desc: '교실 게시판 및 사물함 정돈', category: '기타', priority: 'low', dueDate: fmt(add(today, -1)), dueTime: '', completed: true, createdAt: Date.now() - 6000 },
  ];
  save();
  render();
}

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function save() {
  localStorage.setItem('edutask_tasks', JSON.stringify(tasks));
}

// ===== BIND EVENTS =====
function bindEvents() {
  // Sidebar toggle (mobile)
  document.getElementById('menuBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebarOverlay').classList.add('active');
  });
  document.getElementById('sidebarToggle').addEventListener('click', closeSidebar);

  // Overlay close
  const overlay = document.createElement('div');
  overlay.className = 'sidebar-overlay';
  overlay.id = 'sidebarOverlay';
  document.body.appendChild(overlay);
  overlay.addEventListener('click', closeSidebar);

  // Add button
  document.getElementById('addBtn').addEventListener('click', openModal);

  // Search
  document.getElementById('searchInput').addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    render();
  });

  // Category
  document.querySelectorAll('.category-item').forEach(el => {
    el.addEventListener('click', () => {
      document.querySelectorAll('.category-item').forEach(x => x.classList.remove('active'));
      el.classList.add('active');
      currentCategory = el.dataset.category;
      document.getElementById('headerTitle').textContent =
        currentCategory === 'all' ? '전체 할일' : el.querySelector('.cat-name').textContent;
      render();
    });
  });

  // Priority filter
  document.querySelectorAll('.priority-filter-item').forEach(el => {
    el.addEventListener('click', () => {
      document.querySelectorAll('.priority-filter-item').forEach(x => x.classList.remove('active'));
      el.classList.add('active');
      currentPriority = el.dataset.priority;
      render();
    });
  });

  // Filter buttons (all/active/completed)
  document.querySelectorAll('.filter-btn').forEach(el => {
    el.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(x => x.classList.remove('active'));
      el.classList.add('active');
      currentFilter = el.dataset.filter;
      render();
    });
  });

  // View toggle
  document.getElementById('listViewBtn').addEventListener('click', () => switchView('list'));
  document.getElementById('calendarViewBtn').addEventListener('click', () => switchView('calendar'));

  // Modal
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalCancel').addEventListener('click', closeModal);
  document.getElementById('modalSave').addEventListener('click', saveTask);
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.getElementById('taskTitle').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveTask();
  });

  // Delete confirm modal
  document.getElementById('deleteCancel').addEventListener('click', () => {
    document.getElementById('deleteOverlay').style.display = 'none';
    deletingId = null;
  });
  document.getElementById('deleteConfirm').addEventListener('click', confirmDelete);

  // Calendar nav
  document.getElementById('prevMonth').addEventListener('click', () => {
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendar();
  });
  document.getElementById('nextMonth').addEventListener('click', () => {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendar();
  });

  document.getElementById('detailClose').addEventListener('click', () => {
    document.getElementById('calendarDetail').style.display = 'none';
  });
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('active');
}

// ===== VIEW SWITCH =====
function switchView(view) {
  currentView = view;
  const listBtn = document.getElementById('listViewBtn');
  const calBtn = document.getElementById('calendarViewBtn');
  const listView = document.getElementById('listView');
  const calView = document.getElementById('calendarView');
  const filterBar = document.getElementById('filterBar');

  if (view === 'list') {
    listBtn.classList.add('active');
    calBtn.classList.remove('active');
    listView.style.display = 'block';
    calView.style.display = 'none';
    filterBar.style.display = 'flex';
  } else {
    calBtn.classList.add('active');
    listBtn.classList.remove('active');
    listView.style.display = 'none';
    calView.style.display = 'block';
    filterBar.style.display = 'none';
    renderCalendar();
  }
}

// ===== RENDER =====
function render() {
  renderStats();
  renderCategoryCounts();
  renderProgress();
  if (currentView === 'list') renderList();
  else renderCalendar();
}

function getFilteredTasks() {
  return tasks.filter(t => {
    if (currentCategory !== 'all' && t.category !== currentCategory) return false;
    if (currentPriority !== 'all' && t.priority !== currentPriority) return false;
    if (currentFilter === 'active' && t.completed) return false;
    if (currentFilter === 'completed' && !t.completed) return false;
    if (searchQuery) {
      const q = searchQuery;
      if (!t.title.toLowerCase().includes(q) && !(t.desc || '').toLowerCase().includes(q)) return false;
    }
    return true;
  });
}

function renderStats() {
  const now = new Date(); now.setHours(0,0,0,0);
  document.getElementById('statTotal').textContent = tasks.length;
  document.getElementById('statActive').textContent = tasks.filter(t => !t.completed).length;
  document.getElementById('statDone').textContent = tasks.filter(t => t.completed).length;
  document.getElementById('statOverdue').textContent = tasks.filter(t => {
    if (t.completed || !t.dueDate) return false;
    return new Date(t.dueDate) < now;
  }).length;
}

function renderCategoryCounts() {
  const cats = ['all', '수업준비', '과제관리', '학부모상담', '행정업무', '연수', '기타'];
  cats.forEach(c => {
    const el = document.getElementById('count-' + c);
    if (!el) return;
    el.textContent = c === 'all' ? tasks.length : tasks.filter(t => t.category === c).length;
  });
}

function renderProgress() {
  const today = new Date().toISOString().split('T')[0];
  const todayTasks = tasks.filter(t => t.dueDate === today);
  const done = todayTasks.filter(t => t.completed).length;
  const pct = todayTasks.length === 0 ? 0 : Math.round((done / todayTasks.length) * 100);
  document.getElementById('progressPercent').textContent = pct + '%';
  document.getElementById('progressFill').style.width = pct + '%';
}

// ===== LIST VIEW =====
function renderList() {
  const list = document.getElementById('todoList');
  const empty = document.getElementById('emptyState');
  const filtered = getFilteredTasks()
    .sort((a, b) => {
      const po = { high: 0, medium: 1, low: 2 };
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (po[a.priority] !== po[b.priority]) return po[a.priority] - po[b.priority];
      return (a.dueDate || 'z') < (b.dueDate || 'z') ? -1 : 1;
    });

  if (filtered.length === 0) {
    list.style.display = 'none';
    empty.style.display = 'block';
    return;
  }
  list.style.display = 'flex';
  empty.style.display = 'none';
  list.innerHTML = filtered.map(t => renderTaskItem(t)).join('');

  // Bind item events
  list.querySelectorAll('.checkbox-wrap').forEach(el => {
    el.addEventListener('click', (e) => { e.stopPropagation(); toggleTask(el.dataset.id); });
  });
  list.querySelectorAll('.edit-btn').forEach(el => {
    el.addEventListener('click', (e) => { e.stopPropagation(); openEditModal(el.dataset.id); });
  });
  list.querySelectorAll('.del-btn').forEach(el => {
    el.addEventListener('click', (e) => { e.stopPropagation(); openDeleteConfirm(el.dataset.id); });
  });
}

function renderTaskItem(t) {
  const now = new Date(); now.setHours(0,0,0,0);
  const due = t.dueDate ? new Date(t.dueDate) : null;
  const overdue = due && due < now && !t.completed;
  const dueSoon = due && !t.completed && !overdue &&
    (due - now) / 86400000 <= 2;

  let dueMeta = '';
  if (t.dueDate) {
    const label = formatDate(t.dueDate) + (t.dueTime ? ' ' + t.dueTime : '');
    const cls = overdue ? 'overdue' : dueSoon ? 'due-soon' : '';
    dueMeta = `<span class="meta-tag ${cls}">📅 ${label}</span>`;
  }

  const catIcon = { 수업준비:'🎓', 과제관리:'📝', 학부모상담:'👨‍👩‍👧', 행정업무:'🗂️', 연수:'🌱', 기타:'📌' };

  return `
    <div class="todo-item priority-${t.priority} ${t.completed ? 'completed' : ''}">
      <div class="checkbox-wrap ${t.completed ? 'checked' : ''}" data-id="${t.id}"></div>
      <div class="todo-content">
        <div class="todo-title">${escHtml(t.title)}</div>
        ${t.desc ? `<div class="todo-desc">${escHtml(t.desc)}</div>` : ''}
        <div class="todo-meta">
          <span class="meta-tag">${catIcon[t.category] || '📌'} ${t.category}</span>
          <span class="meta-tag">
            ${t.priority === 'high' ? '🔴 높음' : t.priority === 'medium' ? '🟡 보통' : '🟢 낮음'}
          </span>
          ${dueMeta}
        </div>
      </div>
      <div class="todo-actions">
        <button class="action-btn edit-btn" data-id="${t.id}" title="수정">✏️</button>
        <button class="action-btn del-btn del" data-id="${t.id}" title="삭제">🗑️</button>
      </div>
    </div>
  `;
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  const today = new Date(); today.setHours(0,0,0,0);
  const diff = (d - today) / 86400000;
  if (diff === 0) return '오늘';
  if (diff === 1) return '내일';
  if (diff === -1) return '어제';
  return d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
}

function escHtml(s) {
  return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ===== CALENDAR VIEW =====
function renderCalendar() {
  const title = `${calYear}년 ${calMonth + 1}월`;
  document.getElementById('calTitle').textContent = title;

  const firstDay = new Date(calYear, calMonth, 1);
  const lastDay = new Date(calYear, calMonth + 1, 0);
  const startDow = firstDay.getDay(); // 0=Sun
  const today = new Date();
  today.setHours(0,0,0,0);

  const grid = document.getElementById('calendarGrid');
  grid.innerHTML = '';

  // Prev month padding
  for (let i = 0; i < startDow; i++) {
    const d = new Date(calYear, calMonth, -startDow + i + 1);
    grid.appendChild(makeDayCell(d, true));
  }

  // Current month days
  for (let d = 1; d <= lastDay.getDate(); d++) {
    const date = new Date(calYear, calMonth, d);
    grid.appendChild(makeDayCell(date, false));
  }

  // Next month padding
  const total = startDow + lastDay.getDate();
  const remainder = total % 7 === 0 ? 0 : 7 - (total % 7);
  for (let i = 1; i <= remainder; i++) {
    const d = new Date(calYear, calMonth + 1, i);
    grid.appendChild(makeDayCell(d, true));
  }
}

function makeDayCell(date, otherMonth) {
  const dateStr = date.toISOString().split('T')[0];
  const dayTasks = tasks.filter(t => t.dueDate === dateStr);
  const today = new Date(); today.setHours(0,0,0,0);
  const isToday = date.getTime() === today.getTime();
  const dow = date.getDay();

  const cell = document.createElement('div');
  cell.className = [
    'cal-day',
    otherMonth ? 'other-month' : '',
    isToday ? 'today' : '',
    dow === 0 ? 'sunday' : dow === 6 ? 'saturday' : '',
    dayTasks.length > 0 ? 'has-tasks' : ''
  ].filter(Boolean).join(' ');

  const chips = dayTasks.slice(0, 3).map(t =>
    `<div class="day-task-chip ${t.completed ? 'completed' : 'priority-' + t.priority}">${escHtml(t.title)}</div>`
  ).join('');
  const more = dayTasks.length > 3 ? `<div class="day-more">+${dayTasks.length - 3}개 더</div>` : '';

  cell.innerHTML = `
    <div class="day-number">${date.getDate()}</div>
    <div class="day-tasks">${chips}${more}</div>
  `;

  cell.addEventListener('click', () => showDayDetail(dateStr, dayTasks));
  return cell;
}

function showDayDetail(dateStr, dayTasks) {
  const detailPanel = document.getElementById('calendarDetail');
  const detailDate = document.getElementById('detailDate');
  const detailList = document.getElementById('detailList');

  const d = new Date(dateStr);
  detailDate.textContent = d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });

  if (dayTasks.length === 0) {
    detailList.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:20px;">이 날은 할일이 없습니다.</p>';
  } else {
    detailList.innerHTML = dayTasks.map(t => renderTaskItem(t)).join('');
    // Bind events
    detailList.querySelectorAll('.checkbox-wrap').forEach(el => {
      el.addEventListener('click', (e) => { e.stopPropagation(); toggleTask(el.dataset.id); });
    });
    detailList.querySelectorAll('.edit-btn').forEach(el => {
      el.addEventListener('click', (e) => { e.stopPropagation(); openEditModal(el.dataset.id); });
    });
    detailList.querySelectorAll('.del-btn').forEach(el => {
      el.addEventListener('click', (e) => { e.stopPropagation(); openDeleteConfirm(el.dataset.id); });
    });
  }

  detailPanel.style.display = 'block';
  detailPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ===== TASK ACTIONS =====
function toggleTask(id) {
  const t = tasks.find(x => x.id === id);
  if (t) { t.completed = !t.completed; save(); render(); }
}

function openModal() {
  editingId = null;
  document.getElementById('modalTitle').textContent = '새 할일 추가';
  document.getElementById('taskTitle').value = '';
  document.getElementById('taskDesc').value = '';
  document.getElementById('taskCategory').value = '수업준비';
  document.getElementById('taskPriority').value = 'medium';
  document.getElementById('taskDueDate').value = '';
  document.getElementById('taskDueTime').value = '';
  document.getElementById('modalOverlay').style.display = 'flex';
  setTimeout(() => document.getElementById('taskTitle').focus(), 100);
}

function openEditModal(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  editingId = id;
  document.getElementById('modalTitle').textContent = '할일 수정';
  document.getElementById('taskTitle').value = t.title;
  document.getElementById('taskDesc').value = t.desc || '';
  document.getElementById('taskCategory').value = t.category;
  document.getElementById('taskPriority').value = t.priority;
  document.getElementById('taskDueDate').value = t.dueDate || '';
  document.getElementById('taskDueTime').value = t.dueTime || '';
  document.getElementById('modalOverlay').style.display = 'flex';
  setTimeout(() => document.getElementById('taskTitle').focus(), 100);
}

function closeModal() {
  document.getElementById('modalOverlay').style.display = 'none';
  editingId = null;
}

function saveTask() {
  const title = document.getElementById('taskTitle').value.trim();
  if (!title) {
    document.getElementById('taskTitle').focus();
    document.getElementById('taskTitle').style.borderColor = 'var(--danger)';
    setTimeout(() => document.getElementById('taskTitle').style.borderColor = '', 1500);
    return;
  }

  const data = {
    title,
    desc: document.getElementById('taskDesc').value.trim(),
    category: document.getElementById('taskCategory').value,
    priority: document.getElementById('taskPriority').value,
    dueDate: document.getElementById('taskDueDate').value,
    dueTime: document.getElementById('taskDueTime').value,
  };

  if (editingId) {
    const idx = tasks.findIndex(x => x.id === editingId);
    if (idx > -1) tasks[idx] = { ...tasks[idx], ...data };
  } else {
    tasks.unshift({ id: uid(), ...data, completed: false, createdAt: Date.now() });
  }

  save();
  closeModal();
  render();
}

function openDeleteConfirm(id) {
  deletingId = id;
  document.getElementById('deleteOverlay').style.display = 'flex';
}

function confirmDelete() {
  if (!deletingId) return;
  tasks = tasks.filter(x => x.id !== deletingId);
  deletingId = null;
  document.getElementById('deleteOverlay').style.display = 'none';
  save();
  render();
}

// ===== START =====
init();
