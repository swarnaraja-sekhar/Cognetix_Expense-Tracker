// ===== Expense Tracker Application =====
// Initialize transactions from LocalStorage
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let deleteId = null;
let expenseChart = null;
let monthlyChart = null;
let currentDate = new Date();

// DOM Elements
const transactionForm = document.getElementById('transactionForm');
const transactionList = document.getElementById('transactionList');
const totalIncomeEl = document.getElementById('totalIncome');
const totalExpenseEl = document.getElementById('totalExpense');
const balanceEl = document.getElementById('balance');
const emptyState = document.getElementById('emptyState');
const transactionTable = document.getElementById('transactionTable');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toastMessage');
const confirmModal = document.getElementById('confirmModal');
const confirmDeleteBtn = document.getElementById('confirmDelete');
const cancelDeleteBtn = document.getElementById('cancelDelete');
const darkModeToggle = document.getElementById('darkModeToggle');
const filterCategory = document.getElementById('filterCategory');
const filterType = document.getElementById('filterType');
const exportBtn = document.getElementById('exportBtn');
const editIdInput = document.getElementById('editId');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');
const prevMonthBtn = document.getElementById('prevMonth');
const nextMonthBtn = document.getElementById('nextMonth');
const currentMonthEl = document.getElementById('currentMonth');
const monthlyIncomeEl = document.getElementById('monthlyIncome');
const monthlyExpenseEl = document.getElementById('monthlyExpense');
const monthlyNetEl = document.getElementById('monthlyNet');
const noChartData = document.getElementById('noChartData');

// ===== Initialize Application =====
document.addEventListener('DOMContentLoaded', () => {
    // Set default date to today
    document.getElementById('date').valueAsDate = new Date();
    
    // Load dark mode preference
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark-mode');
        darkModeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    }
    
    // Initialize the app
    renderTransactions();
    updateSummary();
    updateCharts();
    updateMonthlyDisplay();
});

// ===== Event Listeners =====

// Form submission
transactionForm.addEventListener('submit', handleFormSubmit);

// Cancel edit
cancelBtn.addEventListener('click', cancelEdit);

// Dark mode toggle
darkModeToggle.addEventListener('click', toggleDarkMode);

// Filters
filterCategory.addEventListener('change', renderTransactions);
filterType.addEventListener('change', renderTransactions);

// Export to CSV
exportBtn.addEventListener('click', exportToCSV);

// Modal events
confirmDeleteBtn.addEventListener('click', confirmDeleteTransaction);
cancelDeleteBtn.addEventListener('click', closeModal);

// Close modal on outside click
confirmModal.addEventListener('click', (e) => {
    if (e.target === confirmModal) closeModal();
});

// Monthly navigation
prevMonthBtn.addEventListener('click', () => navigateMonth(-1));
nextMonthBtn.addEventListener('click', () => navigateMonth(1));

// ===== Form Handling =====
function handleFormSubmit(e) {
    e.preventDefault();
    
    const title = document.getElementById('title').value.trim();
    const amount = parseFloat(document.getElementById('amount').value);
    const type = document.getElementById('type').value;
    const category = document.getElementById('category').value;
    const date = document.getElementById('date').value;
    const editId = editIdInput.value;
    
    // Validation
    if (!title || !amount || !type || !category || !date) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    if (amount <= 0) {
        showToast('Amount must be greater than 0', 'error');
        return;
    }
    
    if (editId) {
        // Update existing transaction
        updateTransaction(editId, { title, amount, type, category, date });
    } else {
        // Add new transaction
        addTransaction({ title, amount, type, category, date });
    }
    
    // Reset form
    transactionForm.reset();
    document.getElementById('date').valueAsDate = new Date();
    editIdInput.value = '';
    submitBtn.innerHTML = '<i class="fas fa-plus"></i> Add Transaction';
    cancelBtn.style.display = 'none';
}

// ===== CRUD Operations =====

// Add new transaction
function addTransaction(data) {
    const transaction = {
        id: generateId(),
        ...data,
        createdAt: new Date().toISOString()
    };
    
    transactions.push(transaction);
    saveToLocalStorage();
    renderTransactions();
    updateSummary();
    updateCharts();
    updateMonthlyDisplay();
    showToast('Transaction added successfully!');
}

// Update transaction
function updateTransaction(id, data) {
    const index = transactions.findIndex(t => t.id === id);
    if (index !== -1) {
        transactions[index] = {
            ...transactions[index],
            ...data,
            updatedAt: new Date().toISOString()
        };
        saveToLocalStorage();
        renderTransactions();
        updateSummary();
        updateCharts();
        updateMonthlyDisplay();
        showToast('Transaction updated successfully!');
    }
}

// Delete transaction
function deleteTransaction(id) {
    deleteId = id;
    confirmModal.classList.add('show');
}

function confirmDeleteTransaction() {
    if (deleteId) {
        transactions = transactions.filter(t => t.id !== deleteId);
        saveToLocalStorage();
        renderTransactions();
        updateSummary();
        updateCharts();
        updateMonthlyDisplay();
        showToast('Transaction deleted successfully!');
        closeModal();
    }
}

// Edit transaction
function editTransaction(id) {
    const transaction = transactions.find(t => t.id === id);
    if (transaction) {
        document.getElementById('title').value = transaction.title;
        document.getElementById('amount').value = transaction.amount;
        document.getElementById('type').value = transaction.type;
        document.getElementById('category').value = transaction.category;
        document.getElementById('date').value = transaction.date;
        editIdInput.value = id;
        submitBtn.innerHTML = '<i class="fas fa-save"></i> Update Transaction';
        cancelBtn.style.display = 'block';
        
        // Scroll to form
        document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
    }
}

function cancelEdit() {
    transactionForm.reset();
    document.getElementById('date').valueAsDate = new Date();
    editIdInput.value = '';
    submitBtn.innerHTML = '<i class="fas fa-plus"></i> Add Transaction';
    cancelBtn.style.display = 'none';
}

// ===== Render Transactions =====
function renderTransactions() {
    const categoryFilter = filterCategory.value;
    const typeFilter = filterType.value;
    
    // Filter transactions
    let filteredTransactions = transactions.filter(t => {
        const categoryMatch = categoryFilter === 'all' || t.category === categoryFilter;
        const typeMatch = typeFilter === 'all' || t.type === typeFilter;
        return categoryMatch && typeMatch;
    });
    
    // Sort by date (newest first)
    filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    // Toggle empty state
    if (filteredTransactions.length === 0) {
        emptyState.style.display = 'block';
        transactionTable.querySelector('thead').style.display = 'none';
    } else {
        emptyState.style.display = 'none';
        transactionTable.querySelector('thead').style.display = '';
    }
    
    // Render rows
    transactionList.innerHTML = filteredTransactions.map(transaction => `
        <tr>
            <td>${escapeHtml(transaction.title)}</td>
            <td><span class="category-badge">${transaction.category}</span></td>
            <td class="amount-${transaction.type}">
                ${transaction.type === 'income' ? '+' : '-'}₹${formatNumber(transaction.amount)}
            </td>
            <td><span class="badge badge-${transaction.type}">${transaction.type}</span></td>
            <td>${formatDate(transaction.date)}</td>
            <td>
                <div class="action-btns">
                    <button class="action-btn edit-btn" onclick="editTransaction('${transaction.id}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete-btn" onclick="deleteTransaction('${transaction.id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// ===== Update Summary =====
function updateSummary() {
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const expense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const balance = income - expense;
    
    totalIncomeEl.textContent = `₹${formatNumber(income)}`;
    totalExpenseEl.textContent = `₹${formatNumber(expense)}`;
    balanceEl.textContent = `₹${formatNumber(balance)}`;
    
    // Add color to balance
    if (balance >= 0) {
        balanceEl.style.color = 'var(--success-color)';
    } else {
        balanceEl.style.color = 'var(--danger-color)';
    }
}

// ===== Charts =====
function updateCharts() {
    updateExpenseChart();
    updateMonthlyChart();
}

function updateExpenseChart() {
    const ctx = document.getElementById('expenseChart').getContext('2d');
    
    // Get expense data by category
    const expensesByCategory = {};
    transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
            expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
        });
    
    const categories = Object.keys(expensesByCategory);
    const amounts = Object.values(expensesByCategory);
    
    // Show/hide chart based on data
    if (categories.length === 0) {
        noChartData.style.display = 'block';
        if (expenseChart) {
            expenseChart.destroy();
            expenseChart = null;
        }
        return;
    }
    
    noChartData.style.display = 'none';
    
    const colors = [
        '#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
        '#ec4899', '#14b8a6', '#f97316', '#06b6d4', '#84cc16'
    ];
    
    if (expenseChart) {
        expenseChart.destroy();
    }
    
    expenseChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: categories,
            datasets: [{
                data: amounts,
                backgroundColor: colors.slice(0, categories.length),
                borderWidth: 0,
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        usePointStyle: true,
                        font: {
                            size: 12
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return `${context.label}: ₹${formatNumber(context.parsed)} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

function updateMonthlyChart() {
    const ctx = document.getElementById('monthlyChart').getContext('2d');
    
    // Get last 6 months data
    const monthlyData = getMonthlyData(6);
    
    if (monthlyChart) {
        monthlyChart.destroy();
    }
    
    monthlyChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: monthlyData.labels,
            datasets: [
                {
                    label: 'Income',
                    data: monthlyData.income,
                    backgroundColor: 'rgba(16, 185, 129, 0.8)',
                    borderRadius: 5
                },
                {
                    label: 'Expenses',
                    data: monthlyData.expenses,
                    backgroundColor: 'rgba(239, 68, 68, 0.8)',
                    borderRadius: 5
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ₹${formatNumber(context.parsed.y)}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₹' + formatNumber(value);
                        }
                    }
                }
            }
        }
    });
}

function getMonthlyData(months) {
    const labels = [];
    const income = [];
    const expenses = [];
    
    for (let i = months - 1; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        
        const year = date.getFullYear();
        const month = date.getMonth();
        
        labels.push(date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }));
        
        const monthIncome = transactions
            .filter(t => {
                const tDate = new Date(t.date);
                return t.type === 'income' && tDate.getFullYear() === year && tDate.getMonth() === month;
            })
            .reduce((sum, t) => sum + t.amount, 0);
        
        const monthExpense = transactions
            .filter(t => {
                const tDate = new Date(t.date);
                return t.type === 'expense' && tDate.getFullYear() === year && tDate.getMonth() === month;
            })
            .reduce((sum, t) => sum + t.amount, 0);
        
        income.push(monthIncome);
        expenses.push(monthExpense);
    }
    
    return { labels, income, expenses };
}

// ===== Monthly Summary =====
function navigateMonth(direction) {
    currentDate.setMonth(currentDate.getMonth() + direction);
    updateMonthlyDisplay();
}

function updateMonthlyDisplay() {
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    currentMonthEl.textContent = `${monthNames[month]} ${year}`;
    
    // Calculate monthly totals
    const monthIncome = transactions
        .filter(t => {
            const tDate = new Date(t.date);
            return t.type === 'income' && tDate.getFullYear() === year && tDate.getMonth() === month;
        })
        .reduce((sum, t) => sum + t.amount, 0);
    
    const monthExpense = transactions
        .filter(t => {
            const tDate = new Date(t.date);
            return t.type === 'expense' && tDate.getFullYear() === year && tDate.getMonth() === month;
        })
        .reduce((sum, t) => sum + t.amount, 0);
    
    const monthNet = monthIncome - monthExpense;
    
    monthlyIncomeEl.textContent = `₹${formatNumber(monthIncome)}`;
    monthlyExpenseEl.textContent = `₹${formatNumber(monthExpense)}`;
    monthlyNetEl.textContent = `₹${formatNumber(monthNet)}`;
    
    // Color the net value
    if (monthNet >= 0) {
        monthlyNetEl.style.color = 'var(--success-color)';
    } else {
        monthlyNetEl.style.color = 'var(--danger-color)';
    }
}

// ===== Dark Mode =====
function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDarkMode = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDarkMode);
    
    if (isDarkMode) {
        darkModeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    } else {
        darkModeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    }
    
    // Update charts with new colors
    updateCharts();
}

// ===== Export to CSV =====
function exportToCSV() {
    if (transactions.length === 0) {
        showToast('No transactions to export', 'error');
        return;
    }
    
    const headers = ['ID', 'Title', 'Category', 'Amount', 'Type', 'Date'];
    const csvContent = [
        headers.join(','),
        ...transactions.map(t => [
            t.id,
            `"${t.title}"`,
            t.category,
            t.amount,
            t.type,
            t.date
        ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `expense_tracker_${formatDateForFile(new Date())}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast('Data exported successfully!');
}

// ===== Utility Functions =====

// Generate unique ID
function generateId() {
    return Date.now() + Math.random().toString(36).substr(2, 9);
}

// Save to LocalStorage
function saveToLocalStorage() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// Format number with commas
function formatNumber(num) {
    return num.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

// Format date for filename
function formatDateForFile(date) {
    return date.toISOString().split('T')[0];
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Show toast notification
function showToast(message, type = 'success') {
    toastMessage.textContent = message;
    toast.className = 'toast';
    
    if (type === 'error') {
        toast.classList.add('error');
        toast.querySelector('i').className = 'fas fa-exclamation-circle';
    } else {
        toast.querySelector('i').className = 'fas fa-check-circle';
    }
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Close modal
function closeModal() {
    confirmModal.classList.remove('show');
    deleteId = null;
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // ESC to close modal
    if (e.key === 'Escape') {
        closeModal();
        cancelEdit();
    }
});

// ===== Service Worker Registration (PWA Support) =====
// Uncomment below for PWA functionality
/*
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('ServiceWorker registration successful');
            })
            .catch(err => {
                console.log('ServiceWorker registration failed:', err);
            });
    });
}
*/
