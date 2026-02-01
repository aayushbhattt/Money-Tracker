// === Data Management ===
let transactions = [];
let chart = null;
let editingTransactionId = null;
let deletingTransactionId = null;
let showDetailedView = false;
let unsubscribe = null; // Firestore listener unsubscribe function

// Category colors for chart
const categoryColors = {
  shop: "#3B82F6",
  person: "#EF4444",
  online: "#10B981",
  bills: "#F59E0B",
  other: "#A855F7",
};

// Wait for Firebase to be initialized
function waitForFirebase() {
  return new Promise((resolve) => {
    if (window.db) {
      resolve();
    } else {
      const checkInterval = setInterval(() => {
        if (window.db) {
          clearInterval(checkInterval);
          resolve();
        }
      }, 100);
    }
  });
}

// === Initialize App ===
document.addEventListener("DOMContentLoaded", async () => {
  await waitForFirebase();
  console.log("Firestore ready!");
  
  setupRealtimeListener();
  initializeEventListeners();
  setDefaultDate();
});

// === Firestore Functions ===
async function setupRealtimeListener() {
  const { collection, query, orderBy, onSnapshot } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js');
  
  const transactionsRef = collection(window.db, 'transactions');
  const q = query(transactionsRef, orderBy('createdAt', 'desc'));
  
  // Listen for real-time updates
  unsubscribe = onSnapshot(q, (snapshot) => {
    transactions = [];
    snapshot.forEach((doc) => {
      transactions.push({
        firestoreId: doc.id, // Store Firestore document ID
        ...doc.data()
      });
    });
    updateUI();
  }, (error) => {
    console.error("Error loading transactions:", error);
    showToast("Error loading data from Firestore");
  });
}

async function addTransactionToFirestore(transactionData) {
  const { collection, addDoc, serverTimestamp } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js');
  
  try {
    const transactionsRef = collection(window.db, 'transactions');
    await addDoc(transactionsRef, {
      ...transactionData,
      createdAt: serverTimestamp()
    });
    console.log("Transaction added to Firestore");
  } catch (error) {
    console.error("Error adding transaction:", error);
    showToast("Error saving transaction");
  }
}

async function updateTransactionInFirestore(firestoreId, transactionData) {
  const { doc, updateDoc } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js');
  
  try {
    const transactionRef = doc(window.db, 'transactions', firestoreId);
    await updateDoc(transactionRef, transactionData);
    console.log("Transaction updated in Firestore");
  } catch (error) {
    console.error("Error updating transaction:", error);
    showToast("Error updating transaction");
  }
}

async function deleteTransactionFromFirestore(firestoreId) {
  const { doc, deleteDoc } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js');
  
  try {
    const transactionRef = doc(window.db, 'transactions', firestoreId);
    await deleteDoc(transactionRef);
    console.log("Transaction deleted from Firestore");
  } catch (error) {
    console.error("Error deleting transaction:", error);
    showToast("Error deleting transaction");
  }
}

// === Event Listeners ===
function initializeEventListeners() {
  // Modal controls
  const modalOverlay = document.getElementById("modalOverlay");
  const addTransactionBtn = document.getElementById("addTransactionBtn");
  const fabBtn = document.getElementById("fabBtn");
  const closeModalBtn = document.getElementById("closeModalBtn");

  addTransactionBtn.addEventListener("click", openModal);
  fabBtn.addEventListener("click", openModal);
  closeModalBtn.addEventListener("click", closeModal);

  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) {
      closeModal();
    }
  });

  // Form submission
  const form = document.getElementById("transactionForm");
  form.addEventListener("submit", handleFormSubmit);

  // Filter controls
  const filterPills = document.querySelectorAll(".filter-pill");
  filterPills.forEach((pill) => {
    pill.addEventListener("click", handleCategoryFilter);
  });

  const dateFilter = document.getElementById("dateFilter");
  dateFilter.addEventListener("change", handleDateFilter);
  
  // Delete confirmation modal
  const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
  const confirmOverlay = document.getElementById("confirmOverlay");
  
  cancelDeleteBtn.addEventListener("click", closeConfirmModal);
  confirmDeleteBtn.addEventListener("click", confirmDelete);
  
  confirmOverlay.addEventListener("click", (e) => {
    if (e.target === confirmOverlay) {
      closeConfirmModal();
    }
  });
  
  // Search filter
  const searchInput = document.getElementById("searchInput");
  searchInput.addEventListener("input", handleSearchFilter);
  searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      showDetailedView = currentSearchQuery.length > 0;
      updateTransactionList();
    }
  });
}

// === Modal Functions ===
function openModal() {
  const modalOverlay = document.getElementById("modalOverlay");
  const modalTitle = document.querySelector(".modal-header h3");
  
  if (editingTransactionId) {
    modalTitle.textContent = "Edit Transaction";
  } else {
    modalTitle.textContent = "Add Transaction";
  }
  
  modalOverlay.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  const modalOverlay = document.getElementById("modalOverlay");
  modalOverlay.classList.remove("active");
  document.body.style.overflow = "auto";

  // Reset form and editing state
  document.getElementById("transactionForm").reset();
  editingTransactionId = null;
  setDefaultDate();
}

function closeConfirmModal() {
  const confirmOverlay = document.getElementById("confirmOverlay");
  confirmOverlay.classList.remove("active");
  deletingTransactionId = null;
}

function setDefaultDate() {
  const dateInput = document.getElementById("date");
  const today = new Date().toISOString().split("T")[0];
  dateInput.value = today;
}

// === Form Handling ===
async function handleFormSubmit(e) {
  e.preventDefault();

  const formData = new FormData(e.target);

  if (editingTransactionId) {
    // Edit existing transaction
    const transaction = transactions.find((t) => t.id === editingTransactionId);
    if (transaction) {
      const updatedData = {
        id: editingTransactionId,
        amount: parseFloat(formData.get("amount")),
        recipient: formData.get("recipient"),
        category: formData.get("category"),
        description: formData.get("description") || "",
        date: formData.get("date"),
      };
      
      await updateTransactionInFirestore(transaction.firestoreId, updatedData);
      showToast("Transaction updated successfully!");
    }
  } else {
    // Add new transaction
    const transaction = {
      id: Date.now(),
      amount: parseFloat(formData.get("amount")),
      recipient: formData.get("recipient"),
      category: formData.get("category"),
      description: formData.get("description") || "",
      date: formData.get("date"),
    };
    
    await addTransactionToFirestore(transaction);
    showToast("Transaction added successfully!");
  }

  closeModal();
}

// === Filter Functions ===
let currentCategoryFilter = "all";
let currentDateFilter = "all";
let currentSearchQuery = "";

function handleCategoryFilter(e) {
  const filterPills = document.querySelectorAll(".filter-pill");
  filterPills.forEach((pill) => pill.classList.remove("active"));
  e.target.classList.add("active");

  currentCategoryFilter = e.target.dataset.filter;
  updateTransactionList();
}

function handleDateFilter(e) {
  currentDateFilter = e.target.value;
  updateTransactionList();
}

function handleSearchFilter(e) {
  currentSearchQuery = e.target.value.toLowerCase().trim();
  if (currentSearchQuery.length === 0) {
    showDetailedView = false;
  }
  updateTransactionList();
}

function filterTransactions() {
  let filtered = [...transactions];

  // Category filter
  if (currentCategoryFilter !== "all") {
    filtered = filtered.filter((t) => t.category === currentCategoryFilter);
  }
  
  // Search filter by recipient name
  if (currentSearchQuery) {
    filtered = filtered.filter((t) => 
      t.recipient.toLowerCase().includes(currentSearchQuery)
    );
  }

  // Date filter
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (currentDateFilter) {
    case "today":
      filtered = filtered.filter((t) => {
        const transactionDate = new Date(t.date);
        return transactionDate >= today;
      });
      break;
    case "week":
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);
      filtered = filtered.filter((t) => {
        const transactionDate = new Date(t.date);
        return transactionDate >= weekAgo;
      });
      break;
    case "month":
      const monthAgo = new Date(today);
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      filtered = filtered.filter((t) => {
        const transactionDate = new Date(t.date);
        return transactionDate >= monthAgo;
      });
      break;
  }

  return filtered;
}

// === UI Update Functions ===
function updateUI() {
  updateBalance();
  updateStats();
  updateChart();
  updateTransactionList();
}

function updateBalance() {
  const total = transactions.reduce((sum, t) => sum + t.amount, 0);
  const balanceElement = document.getElementById("totalBalance");
  balanceElement.textContent = formatCurrency(total);
}

function updateStats() {
  const totalSpent = transactions.reduce((sum, t) => sum + t.amount, 0);
  const transactionCount = transactions.length;

  document.getElementById("totalSpent").textContent =
    formatCurrency(totalSpent);
  document.getElementById("transactionCount").textContent = transactionCount;
}

function updateChart() {
  const chartContainer = document.querySelector(".chart-container");
  const emptyState = document.getElementById("chartEmptyState");

  if (transactions.length === 0) {
    chartContainer.classList.remove("active");
    emptyState.classList.remove("hidden");
    return;
  }

  chartContainer.classList.add("active");
  emptyState.classList.add("hidden");

  // Calculate spending by category
  const categoryTotals = {};
  transactions.forEach((t) => {
    if (!categoryTotals[t.category]) {
      categoryTotals[t.category] = 0;
    }
    categoryTotals[t.category] += t.amount;
  });

  const labels = Object.keys(categoryTotals).map((cat) => capitalizeFirst(cat));
  const data = Object.values(categoryTotals);
  const colors = Object.keys(categoryTotals).map((cat) => categoryColors[cat]);

  // Destroy existing chart
  if (chart) {
    chart.destroy();
  }

  // Create new chart
  const ctx = document.getElementById("spendingChart").getContext("2d");
  chart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: labels,
      datasets: [
        {
          data: data,
          backgroundColor: colors,
          borderWidth: 0,
          spacing: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            padding: 15,
            font: {
              size: 12,
              family:
                '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif',
            },
            usePointStyle: true,
            pointStyle: "circle",
          },
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              const label = context.label || "";
              const value = context.parsed || 0;
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentage = ((value / total) * 100).toFixed(1);
              return `${label}: ₹${value.toFixed(2)} (${percentage}%)`;
            },
          },
          backgroundColor: "rgba(0, 0, 0, 0.8)",
          padding: 12,
          cornerRadius: 8,
          titleFont: {
            size: 14,
          },
          bodyFont: {
            size: 13,
          },
        },
      },
      cutout: "70%",
    },
  });
}

function updateTransactionList() {
  const transactionList = document.getElementById("transactionList");
  const emptyState = document.getElementById("historyEmptyState");

  const filtered = filterTransactions();

  if (filtered.length === 0) {
    transactionList.classList.remove("active");
    emptyState.classList.remove("hidden");
    updateFilteredTotal(0);
    return;
  }

  transactionList.classList.add("active");
  emptyState.classList.add("hidden");
  
  // Calculate and display filtered total
  const filteredTotal = filtered.reduce((sum, t) => sum + t.amount, 0);
  updateFilteredTotal(filteredTotal);

  transactionList.innerHTML = filtered
    .map(
      (transaction) => `
        <div class="transaction-item ${showDetailedView ? 'detailed' : ''}">
            <div class="transaction-icon ${transaction.category}">
                ${getInitials(transaction.recipient)}
            </div>
            <div class="transaction-details">
                <div class="transaction-recipient">${transaction.recipient}</div>
                <div class="transaction-date">${formatDate(transaction.date)}</div>
                ${showDetailedView && transaction.description ? `<div class="transaction-description">${transaction.description}</div>` : ''}
                ${showDetailedView ? `<div class="transaction-category-tag">${capitalizeFirst(transaction.category)}</div>` : ''}
            </div>
            <div class="transaction-amount-wrapper">
                <div class="transaction-amount">-₹${transaction.amount.toFixed(2)}</div>
                <div class="transaction-actions">
                    <button class="edit-btn" onclick="editTransaction(${transaction.id})">Edit</button>
                    <button class="delete-btn" onclick="showDeleteConfirm('${transaction.firestoreId}')">Delete</button>
                </div>
            </div>
        </div>
    `,
    )
    .join("");
}

// === Edit Transaction ===
function editTransaction(id) {
  const transaction = transactions.find((t) => t.id === id);
  if (!transaction) return;

  editingTransactionId = id;

  // Pre-fill form
  document.getElementById("amount").value = transaction.amount;
  document.getElementById("recipient").value = transaction.recipient;
  document.getElementById("category").value = transaction.category;
  document.getElementById("description").value = transaction.description;
  document.getElementById("date").value = transaction.date;

  openModal();
}

// === Update Filtered Total ===
function updateFilteredTotal(amount) {
  const filteredAmountElement = document.querySelector(".filtered-amount");
  filteredAmountElement.textContent = formatCurrency(amount);
}

// === Delete Transaction ===
function showDeleteConfirm(firestoreId) {
  deletingTransactionId = firestoreId;
  const confirmOverlay = document.getElementById("confirmOverlay");
  confirmOverlay.classList.add("active");
}

async function confirmDelete() {
  if (deletingTransactionId) {
    await deleteTransactionFromFirestore(deletingTransactionId);
    showToast("Transaction deleted");
    closeConfirmModal();
  }
}

// === Helper Functions ===
function formatCurrency(amount) {
  return `₹${amount.toFixed(2)}`;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const transactionDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  if (transactionDate.getTime() === today.getTime()) {
    return (
      "Today, " +
      date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    );
  } else if (transactionDate.getTime() === yesterday.getTime()) {
    return (
      "Yesterday, " +
      date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    );
  } else {
    return (
      date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) +
      ", " +
      date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    );
  }
}

function getInitials(name) {
  const words = name.trim().split(" ");
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

function capitalizeFirst(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function showToast(message) {
  // Simple toast notification
  const toast = document.createElement("div");
  toast.textContent = message;
  toast.style.cssText = `
        position: fixed;
        bottom: 100px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        font-size: 14px;
        z-index: 10000;
        animation: slideInUp 0.3s ease;
    `;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}

// Cleanup on page unload
window.addEventListener("beforeunload", () => {
  if (unsubscribe) {
    unsubscribe();
  }
});
