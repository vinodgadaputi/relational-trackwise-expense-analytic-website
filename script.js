// Global state
let currentUser = localStorage.getItem('trackwise_user') || null;
let expenses = [];
let charts = {};
let selectedMonth = 'all';

// DOM elements
let expenseForm, recentExpenses, expensesList, totalAmountEl, totalCountEl, monthlyTotalEl, 
    budgetBarInner, searchInput, filterCategory, navLinks, sections, monthFilter,
    userInfo, currentUserEl, userGreeting, loginOverlay, loginForm;

// Initialize app
document.addEventListener('DOMContentLoaded', initApp);

function initApp() {
  cacheDOM();
  checkLoginStatus();
}

function cacheDOM() {
  expenseForm = document.getElementById('expenseForm');
  recentExpenses = document.getElementById('recentExpenses');
  expensesList = document.getElementById('expensesList');
  totalAmountEl = document.getElementById('totalAmount');
  totalCountEl = document.getElementById('totalCount');
  monthlyTotalEl = document.getElementById('monthlyTotal');
  budgetBarInner = document.getElementById('budgetBarInner');
  searchInput = document.getElementById('searchDescription');
  filterCategory = document.getElementById('filterCategory');
  navLinks = document.querySelectorAll('.nav-link');
  sections = document.querySelectorAll('.section-view');
  monthFilter = document.getElementById('monthFilter');
  userInfo = document.getElementById('userInfo');
  currentUserEl = document.getElementById('currentUser');
  userGreeting = document.getElementById('userGreeting');
  loginOverlay = document.getElementById('loginOverlay');
  loginForm = document.getElementById('loginForm');
}

function checkLoginStatus() {
  if (currentUser) {
    showApp();
  } else {
    showLogin();
  }
}

function showLogin() {
  loginOverlay.style.display = 'flex';
  document.getElementById('mainApp').style.display = 'none';
  userInfo.style.display = 'none';

  loginForm.addEventListener('submit', handleLogin);
}

function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  
  if (username && password) {
    currentUser = username;
    localStorage.setItem('trackwise_user', username);
    loginOverlay.style.display = 'none';
    showApp();
  }
}

function showApp() {
  document.getElementById('mainApp').style.display = 'block';
  userInfo.style.display = 'block';
  currentUserEl.textContent = currentUser;
  userGreeting.textContent = `Welcome back, ${currentUser}!`;
  
  loadUserData();
  setupEventListeners();
  renderAll();
}

function logout() {
  localStorage.removeItem('trackwise_user');
  currentUser = null;
  window.location.href = 'login.html';
}

function loadUserData() {
  const userExpenses = localStorage.getItem(`trackwise_${currentUser}_expenses`);
  expenses = userExpenses ? JSON.parse(userExpenses) : [];
  populateMonthFilter();
}

function saveUserData() {
  localStorage.setItem(`trackwise_${currentUser}_expenses`, JSON.stringify(expenses));
}

function clearAllExpenses() {
  if (confirm('Delete ALL your expenses? This cannot be undone.')) {
    expenses = [];
    saveUserData();
    renderAll();
    showToast('🗑️ All expenses cleared!');
  }
}

function populateMonthFilter() {
  const months = {};
  expenses.forEach(e => {
    const date = new Date(e.date);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    months[monthKey] = date.toLocaleDateString('en-IN', { year: 'numeric', month: 'long' });
  });
  
  monthFilter.innerHTML = '<option value="all">All Months</option>' + 
    Object.entries(months).map(([key, label]) => 
      `<option value="${key}">${label}</option>`
    ).join('');
}

function setupEventListeners() {
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetView = link.dataset.view;
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      sections.forEach(s => s.classList.remove('active'));
      document.getElementById(targetView).classList.add('active');
      
      setTimeout(() => {
        if (targetView === 'expenses') renderExpensesList();
        if (targetView === 'analytics') renderCharts();
        if (targetView === 'dashboard') updateDashboard();
        if (targetView === 'add-expense') renderRecentExpenses();
      }, 10);
    });
  });

  expenseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(expenseForm);
    const expense = {
      id: Date.now(),
      amount: parseFloat(formData.get('amount')),
      category: formData.get('category'),
      date: formData.get('date'),
      description: formData.get('description').trim() || 'No description'
    };
    expenses.unshift(expense);
    saveUserData();
    expenseForm.reset();
    setDateToday();
    renderAll();
    showToast('✅ Expense added!');
  });

  searchInput.addEventListener('input', debounce(renderExpensesList, 300));
  filterCategory.addEventListener('change', renderExpensesList);
  monthFilter.addEventListener('change', () => {
    selectedMonth = monthFilter.value;
    renderAll();
  });
}

function setDateToday() { 
  document.getElementById('date').valueAsDate = new Date(); 
}

function formatCurrency(amount) { 
  return '₹' + amount.toLocaleString('en-IN', { minimumFractionDigits: 2 }); 
}

function getFilteredExpenses() {
  let filtered = expenses;
  if (selectedMonth !== 'all') {
    const [year, month] = selectedMonth.split('-').map(Number);
    filtered = filtered.filter(e => {
      const date = new Date(e.date);
      return date.getFullYear() === year && date.getMonth() + 1 === month;
    });
  }
  return filtered;
}

function renderAll() {
  const filteredExpenses = getFilteredExpenses();
  updateDashboard(filteredExpenses);
  renderRecentExpenses(filteredExpenses);
  populateCategoryFilter();
  renderExpensesList();
}

function updateDashboard(filteredExpenses = expenses) {
  const total = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  const count = filteredExpenses.length;
  totalAmountEl.textContent = formatCurrency(total);
  totalCountEl.textContent = count.toLocaleString();
  monthlyTotalEl.textContent = formatCurrency(total);
  const budget = 5000;
  const percent = Math.min((total / budget) * 100, 100);
  budgetBarInner.style.width = percent + '%';
  budgetBarInner.textContent = percent.toFixed(0) + '%';
}

function renderRecentExpenses(filteredExpenses = expenses) {
  recentExpenses.innerHTML = '';
  const recent = filteredExpenses.slice(0, 5);
  if (recent.length) {
    recent.forEach(e => {
      const li = document.createElement('li');
      li.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div>
            <strong>${formatCurrency(e.amount)}</strong> 
            <span style="color:#666;font-size:0.9em;">• ${e.category}</span>
            <div style="font-size:0.9em;color:#999;">${e.description}</div>
          </div>
          <span style="font-size:0.8em;color:#666;">${new Date(e.date).toLocaleDateString('en-IN')}</span>
        </div>
      `;
      recentExpenses.appendChild(li);
    });
    document.getElementById('noExpensesMessage').style.display = 'none';
  } else {
    document.getElementById('noExpensesMessage').style.display = 'block';
  }
}

function populateCategoryFilter() {
  const categories = ['all', ...new Set(getFilteredExpenses().map(e => e.category))];
  filterCategory.innerHTML = categories.map(cat => 
    `<option value="${cat}">${cat === 'all' ? 'All Categories' : cat}</option>`
  ).join('');
}

function renderExpensesList() {
  const query = searchInput.value.toLowerCase();
  const category = filterCategory.value;
  let filtered = getFilteredExpenses();
  
  filtered = filtered.filter(e => 
    (!query || e.description.toLowerCase().includes(query)) &&
    (category === 'all' || e.category === category)
  );
  
  expensesList.innerHTML = '';
  if (filtered.length) {
    filtered.forEach(e => {
      const li = document.createElement('li');
      li.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div>
            <strong style="color:#28a745;">${formatCurrency(e.amount)}</strong>
            <span style="background:#007bff;color:white;padding:0.25rem 0.5rem;border-radius:20px;font-size:0.8em;margin-left:0.5rem;">${e.category}</span>
            <div>${e.description}</div>
          </div>
          <div style="text-align:right;">
            <div>${new Date(e.date).toLocaleDateString('en-IN')}</div>
            <button class="delete-btn" onclick="deleteExpense(${e.id})">Delete</button>
          </div>
        </div>
      `;
      expensesList.appendChild(li);
    });
    document.getElementById('noExpensesFound').style.display = 'none';
  } else {
    document.getElementById('noExpensesFound').style.display = 'block';
  }
}

function deleteExpense(id) {
  if (confirm('Delete this expense?')) {
    expenses = expenses.filter(e => e.id !== id);
    saveUserData();
    renderAll();
    showToast('❌ Expense deleted!');
  }
}

function renderCharts() {
  Object.values(charts).forEach(chart => chart.destroy());
  charts = {};
  
  const filteredExpenses = getFilteredExpenses();
  const catTotals = filteredExpenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount;
    return acc;
  }, {});
  
  const labels = Object.keys(catTotals);
  const data = Object.values(catTotals);
  
  if (labels.length === 0) return;

  const ctxPie = document.getElementById('categoryChart').getContext('2d');
  charts.pie = new Chart(ctxPie, {
    type: 'pie',
    data: { 
      labels, 
      datasets: [{ 
        data, 
        backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40', '#C9CBCF'] 
      }] 
    },
    options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
  });

  const ctxBar = document.getElementById('barChart').getContext('2d');
  charts.bar = new Chart(ctxBar, {
    type: 'bar',
    data: { 
      labels, 
      datasets: [{ 
        label: 'Amount (₹)', 
        data, 
        backgroundColor: 'rgba(75,192,192,0.6)', 
        borderColor: 'rgba(75,192,192,1)', 
        borderWidth: 2 
      }] 
    },
    options: { responsive: true, scales: { y: { beginAtZero: true } } }
  });
}

function showToast(msg) {
  const toast = document.createElement('div');
  toast.textContent = msg;
  toast.style.cssText = `
    position:fixed; top:80px; right:20px; background:#28a745; color:white; 
    padding:1rem 2rem; border-radius:10px; z-index:9999; 
    box-shadow:0 4px 12px rgba(0,0,0,0.15); font-weight:500;
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function debounce(fn, delay) {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), delay);
  };
}
