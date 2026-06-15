/* ==========================================================================
   FocusFlow — Interactive Task Logic & State Management
   ========================================================================== */

// --- Constants & Global State ---
let tasks = [];
let currentTab = 'all';
let currentTheme = 'dark';

// Progress circle circumference
const PROGRESS_RADIUS = 50;
const CIRCUMFERENCE = 2 * Math.PI * PROGRESS_RADIUS;

// --- DOM Element References ---
const dom = {
  themeToggleBtn: document.getElementById('theme-toggle'),
  currentDate: document.getElementById('current-date'),
  
  // Dashboard / Progress
  progressRingBar: document.querySelector('.progress-ring-bar'),
  progressPercent: document.getElementById('progress-percent'),
  motivationalTitle: document.getElementById('motivational-title'),
  motivationalSubtitle: document.getElementById('motivational-subtitle'),
  
  // Stats
  countTotal: document.getElementById('count-total'),
  countPending: document.getElementById('count-pending'),
  countCompleted: document.getElementById('count-completed'),
  countOverdue: document.getElementById('count-overdue'),
  overdueBadge: document.getElementById('overdue-badge'),
  
  // Creation Form
  taskForm: document.getElementById('task-form'),
  taskTitle: document.getElementById('task-title'),
  taskDesc: document.getElementById('task-desc'),
  taskDue: document.getElementById('task-due'),
  taskPriority: document.getElementById('task-priority'),
  taskCategory: document.getElementById('task-category'),
  titleError: document.getElementById('title-error'),
  
  // Filters & Controls
  searchInput: document.getElementById('search-input'),
  categoryFilter: document.getElementById('category-filter'),
  sortSelect: document.getElementById('sort-select'),
  tabBtns: document.querySelectorAll('.tab-btn'),
  
  // Task List
  taskList: document.getElementById('task-list'),
  emptyState: document.getElementById('empty-state'),
  
  // Edit Modal
  editModal: document.getElementById('edit-modal'),
  editTaskForm: document.getElementById('edit-task-form'),
  editTaskId: document.getElementById('edit-task-id'),
  editTaskTitle: document.getElementById('edit-task-title'),
  editTaskDesc: document.getElementById('edit-task-desc'),
  editTaskDue: document.getElementById('edit-task-due'),
  editTaskPriority: document.getElementById('edit-task-priority'),
  editTaskCategory: document.getElementById('edit-task-category'),
  closeModal: document.getElementById('close-modal'),
  cancelEdit: document.getElementById('cancel-edit')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initDate();
  initProgressRing();
  loadTasks();
  setupEventListeners();
  render();
});

// --- Theme Management ---
function initTheme() {
  const savedTheme = localStorage.getItem('focusflow-theme') || 'dark';
  setTheme(savedTheme);
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('focusflow-theme', theme);
  currentTheme = theme;
}

// --- Date & Time Initialization ---
function initDate() {
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const today = new Date();
  dom.currentDate.textContent = today.toLocaleDateString('en-US', options);
  
  // Set minimum due date in form to today
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  const formattedToday = `${yyyy}-${mm}-${dd}`;
  dom.taskDue.min = formattedToday;
  dom.editTaskDue.min = formattedToday;
}

// --- Progress Ring Setup ---
function initProgressRing() {
  dom.progressRingBar.style.strokeDasharray = `${CIRCUMFERENCE} ${CIRCUMFERENCE}`;
  dom.progressRingBar.style.strokeDashoffset = CIRCUMFERENCE;
}

// --- LocalStorage Integration ---
function loadTasks() {
  const savedTasks = localStorage.getItem('focusflow-tasks');
  if (savedTasks) {
    try {
      tasks = JSON.parse(savedTasks);
    } catch (e) {
      console.error('Error parsing tasks from localstorage', e);
      tasks = [];
    }
  } else {
    // Demo tasks for empty initialization to look premium out-of-the-box
    tasks = [
      {
        id: 'demo-1',
        title: 'Explore FocusFlow design system',
        desc: 'Check out the glassmorphic aesthetics, fluid transitions, and sleek themes.',
        dueDate: getOffsetDateString(0),
        priority: 'high',
        category: 'work',
        completed: false,
        createdAt: Date.now() - 3600000 * 2
      },
      {
        id: 'demo-2',
        title: 'Review weekly workspace goals',
        desc: 'List critical priorities and outline project milestones.',
        dueDate: getOffsetDateString(2),
        priority: 'medium',
        category: 'finance',
        completed: false,
        createdAt: Date.now() - 3600000
      },
      {
        id: 'demo-3',
        title: 'Hit the gym for cardio session',
        desc: '30-minute interval run followed by core exercises.',
        dueDate: getOffsetDateString(1),
        priority: 'low',
        category: 'fitness',
        completed: true,
        createdAt: Date.now() - 3600000 * 5
      }
    ];
    saveTasks();
  }
}

function saveTasks() {
  localStorage.setItem('focusflow-tasks', JSON.stringify(tasks));
}

// Helper to get relative date strings for demo tasks
function getOffsetDateString(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

// --- Event Listeners Mapping ---
function setupEventListeners() {
  // Theme toggle
  dom.themeToggleBtn.addEventListener('click', () => {
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
  });

  // Task creation form
  dom.taskForm.addEventListener('submit', handleTaskSubmit);
  dom.taskTitle.addEventListener('input', () => {
    dom.taskForm.querySelector('.form-group').classList.remove('has-error');
  });

  // Filter & Search controls
  dom.searchInput.addEventListener('input', render);
  dom.categoryFilter.addEventListener('change', render);
  dom.sortSelect.addEventListener('change', render);

  // Tab switching
  dom.tabBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      dom.tabBtns.forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
      currentTab = e.currentTarget.getAttribute('data-tab');
      render();
    });
  });

  // Modal close handlers
  dom.closeModal.addEventListener('click', closeEditModal);
  dom.cancelEdit.addEventListener('click', closeEditModal);
  dom.editTaskForm.addEventListener('submit', handleEditSubmit);

  // Close modal when clicking backdrop
  dom.editModal.addEventListener('click', (e) => {
    if (e.target === dom.editModal) {
      closeEditModal();
    }
  });
}

// --- CRUD Controllers ---

// Handle Add Task Submission
function handleTaskSubmit(e) {
  e.preventDefault();
  
  const title = dom.taskTitle.value.trim();
  const desc = dom.taskDesc.value.trim();
  const dueDate = dom.taskDue.value;
  const priority = dom.taskPriority.value;
  const category = dom.taskCategory.value;

  if (!title) {
    dom.taskForm.querySelector('.form-group').classList.add('has-error');
    return;
  }

  const newTask = {
    id: 'task-' + Date.now(),
    title,
    desc,
    dueDate: dueDate || null,
    priority,
    category,
    completed: false,
    createdAt: Date.now()
  };

  tasks.unshift(newTask);
  saveTasks();
  
  // Clear inputs
  dom.taskForm.reset();
  
  render();
  
  // Small confetti burst on task addition for dopamine trigger
  triggerConfettiBurst(0.2, { spread: 40, particleCount: 15 });
}

// Toggle Task Completion State
function toggleTaskComplete(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveTasks();
    
    // Celebration
    if (task.completed) {
      triggerConfettiBurst(0.8, { spread: 80, particleCount: 50 });
      checkAllTasksCelebration();
    }
    
    render();
  }
}

// Check if all tasks are completed to trigger massive confetti
function checkAllTasksCelebration() {
  const activeCount = tasks.filter(t => !t.completed).length;
  if (activeCount === 0 && tasks.length > 0) {
    setTimeout(() => {
      // Mega confetti celebration
      triggerConfettiBurst(0.5, { spread: 120, particleCount: 150 });
      setTimeout(() => {
        triggerConfettiBurst(0.3, { spread: 150, particleCount: 100 });
      }, 200);
    }, 400);
  }
}

// Open Edit Modal
function openEditModal(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  dom.editTaskId.value = task.id;
  dom.editTaskTitle.value = task.title;
  dom.editTaskDesc.value = task.desc || '';
  dom.editTaskDue.value = task.dueDate || '';
  dom.editTaskPriority.value = task.priority;
  dom.editTaskCategory.value = task.category;

  dom.editModal.classList.add('open');
}

// Close Edit Modal
function closeEditModal() {
  dom.editModal.classList.remove('open');
  dom.editTaskForm.reset();
}

// Handle Edit Submit
function handleEditSubmit(e) {
  e.preventDefault();
  
  const id = dom.editTaskId.value;
  const title = dom.editTaskTitle.value.trim();
  const desc = dom.editTaskDesc.value.trim();
  const dueDate = dom.editTaskDue.value;
  const priority = dom.editTaskPriority.value;
  const category = dom.editTaskCategory.value;

  if (!title) return;

  tasks = tasks.map(task => {
    if (task.id === id) {
      return {
        ...task,
        title,
        desc,
        dueDate: dueDate || null,
        priority,
        category
      };
    }
    return task;
  });

  saveTasks();
  closeEditModal();
  render();
}

// Delete Task
function deleteTask(id) {
  const taskElement = document.querySelector(`[data-task-id="${id}"]`);
  if (taskElement) {
    // Add smooth CSS exit animation
    taskElement.style.opacity = '0';
    taskElement.style.transform = 'translateY(15px)';
    taskElement.style.transition = 'all 0.3s ease';
    
    setTimeout(() => {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      render();
    }, 300);
  } else {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    render();
  }
}

// --- Date helpers ---
function isOverdue(task) {
  if (task.completed || !task.dueDate) return false;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const taskDate = new Date(task.dueDate + 'T00:00:00');
  return taskDate < today;
}

function isDueToday(task) {
  if (task.completed || !task.dueDate) return false;
  
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  return task.dueDate === todayStr;
}

function formatTaskDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// --- Render Operations ---

function render() {
  // Update stats metrics
  updateStats();
  
  // Get variables for filters
  const searchTerm = dom.searchInput.value.toLowerCase().trim();
  const category = dom.categoryFilter.value;
  const sortOption = dom.sortSelect.value;

  // Filter tasks
  let filtered = tasks.filter(task => {
    // 1. Search filter
    const matchesSearch = task.title.toLowerCase().includes(searchTerm) || 
                          (task.desc && task.desc.toLowerCase().includes(searchTerm));
    
    // 2. Category filter
    const matchesCategory = category === 'all' || task.category === category;
    
    // 3. Tab filter
    let matchesTab = true;
    if (currentTab === 'active') {
      matchesTab = !task.completed;
    } else if (currentTab === 'completed') {
      matchesTab = task.completed;
    } else if (currentTab === 'overdue') {
      matchesTab = isOverdue(task);
    }
    
    return matchesSearch && matchesCategory && matchesTab;
  });

  // Sort tasks
  filtered.sort((a, b) => {
    switch (sortOption) {
      case 'date-created-desc':
        return b.createdAt - a.createdAt;
      case 'date-created-asc':
        return a.createdAt - b.createdAt;
      case 'due-date-asc':
        // Handle cases where due dates might be empty/null
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      case 'priority-desc':
        const priorityVal = { high: 3, medium: 2, low: 1 };
        return priorityVal[b.priority] - priorityVal[a.priority];
      default:
        return 0;
    }
  });

  // Render list items
  dom.taskList.innerHTML = '';
  
  if (filtered.length === 0) {
    dom.emptyState.style.display = 'flex';
  } else {
    dom.emptyState.style.display = 'none';
    
    filtered.forEach(task => {
      const li = document.createElement('li');
      li.className = `task-item ${task.completed ? 'completed' : ''}`;
      li.setAttribute('data-task-id', task.id);
      
      // Compute status dates
      let dueClass = 'due-badge';
      let dueLabel = formatTaskDate(task.dueDate);
      
      if (isOverdue(task)) {
        dueClass += ' overdue';
        dueLabel = `Overdue: ${dueLabel}`;
      } else if (isDueToday(task)) {
        dueClass += ' due-today';
        dueLabel = 'Due Today';
      }

      li.innerHTML = `
        <div class="task-item-left">
          <label class="checkbox-container" aria-label="Mark task as complete">
            <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTaskComplete('${task.id}')">
            <span class="checkmark"></span>
          </label>
          <div class="task-details">
            <span class="task-item-title">${escapeHTML(task.title)}</span>
            ${task.desc ? `<p class="task-item-desc">${escapeHTML(task.desc)}</p>` : ''}
            <div class="task-meta">
              <span class="meta-badge cat-badge-${task.category}">
                <i data-lucide="tag"></i> ${capitalize(task.category)}
              </span>
              <span class="meta-badge prio-badge-${task.priority}">
                <i data-lucide="flag"></i> ${capitalize(task.priority)}
              </span>
              ${task.dueDate ? `
                <span class="meta-badge ${dueClass}">
                  <i data-lucide="calendar"></i> ${dueLabel}
                </span>
              ` : ''}
            </div>
          </div>
        </div>
        <div class="task-actions">
          <button class="action-btn" onclick="openEditModal('${task.id}')" aria-label="Edit Task">
            <i data-lucide="edit-2"></i>
          </button>
          <button class="action-btn btn-delete" onclick="deleteTask('${task.id}')" aria-label="Delete Task">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      `;
      dom.taskList.appendChild(li);
    });
  }

  // Refresh Lucide Icons in DOM
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}

// Update counters, progress dials, and messages
function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending = total - completed;
  const overdue = tasks.filter(t => isOverdue(t)).length;

  dom.countTotal.textContent = total;
  dom.countPending.textContent = pending;
  dom.countCompleted.textContent = completed;
  dom.countOverdue.textContent = overdue;
  
  // Overdue count badge on tabs
  dom.overdueBadge.textContent = overdue;
  dom.overdueBadge.style.display = overdue > 0 ? 'inline-flex' : 'none';

  // Calculate completion percentage
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  dom.progressPercent.textContent = `${percent}%`;

  // Draw circular dial
  const offset = CIRCUMFERENCE - (percent / 100) * CIRCUMFERENCE;
  dom.progressRingBar.style.strokeDashoffset = offset;

  // Set motivational dynamic message
  updateMotivationalMessage(percent, pending, overdue);
}

// Handle motivational messages
function updateMotivationalMessage(percent, pending, overdue) {
  let title = "Ready to focus?";
  let subtitle = "Let's check off some tasks today!";

  if (tasks.length === 0) {
    title = "Fresh Start!";
    subtitle = "Create your first task to plan your day.";
  } else if (overdue > 0) {
    title = "Attention Needed!";
    subtitle = `You have ${overdue} overdue task${overdue > 1 ? 's' : ''}. Let's get back on track.`;
  } else if (percent === 100) {
    title = "Exceptional Work!";
    subtitle = "All tasks completed! Enjoy the feeling of accomplishment.";
  } else if (percent >= 75) {
    title = "Almost There!";
    subtitle = "Just a few more things to check off. Keep pushing!";
  } else if (percent >= 50) {
    title = "Steady Progress!";
    subtitle = "Halfway done! Take a quick break, then keep going.";
  } else if (percent > 0) {
    title = "Good Start!";
    subtitle = `Keep moving forward. ${pending} task${pending > 1 ? 's' : ''} left to resolve.`;
  }

  dom.motivationalTitle.textContent = title;
  dom.motivationalSubtitle.textContent = subtitle;
}

// --- Celebrations ---
function triggerConfettiBurst(yPosition, options) {
  if (typeof confetti === 'function') {
    confetti({
      origin: { y: yPosition },
      colors: ['#6366f1', '#8b5cf6', '#ec4899', '#10b981'],
      ...options
    });
  }
}

// --- Utilities ---
function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Expose completion toggles and modallers to window for inline HTML onclicks
window.toggleTaskComplete = toggleTaskComplete;
window.openEditModal = openEditModal;
window.deleteTask = deleteTask;
