const todoForm = document.querySelector('[data-form="create"]');
const todoList = document.querySelector('[data-list="todos"]');
const searchInput = document.querySelector('[data-field="search"]');
const sortSelect = document.querySelector('[data-field="sort"]');
const filterButtons = document.querySelectorAll(".seg-btn");

const createSection =
  document.getElementById("createSection") || document.querySelector(".create");
const toggleFormBtn = document.querySelector('[data-action="open-create"]');
const refreshBtn = document.querySelector('[data-action="refresh"]');

const statTotal =
  document.querySelector('[data-stat="count"]') ||
  document.getElementById("total");
const statDone = document.querySelector('[data-stat="done"]');
const statActive = document.querySelector('[data-stat="active"]');
const emptyState =
  document.querySelector('[data-state="empty"]') ||
  document.getElementById("emptyState");

const listWrap = document.querySelector(".list-wrap");
let pagerContainer = document.querySelector(".pager");

if (!pagerContainer) {
  pagerContainer = document.createElement("div");
  pagerContainer.className = "pager";
  pagerContainer.style.cssText =
    "display: flex; align-items: center; justify-content: center; gap: 16px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--border);";
  listWrap.appendChild(pagerContainer);
}

let todos = JSON.parse(localStorage.getItem("todos")) || [
  {
    id: 1,
    title: "Express bilan TODO API yozish",
    description:
      "CRUD endpointlar: GET (pagination), POST, PATCH, DELETE. UI’dan ishlatib ko‘rish.",
    completed: false,
    created: "2026-05-14",
  },
  {
    id: 2,
    title: "Swagger response formatni tushunish",
    description: "API response: count, next, previous, results bilan keladi.",
    completed: true,
    created: "2026-05-13",
  },
];

let currentFilter = "all";
let currentPage = 1;
const itemsPerPage = 2;

function renderTodos() {
  todoList.innerHTML = "";

  let filtered = todos.filter((todo) => {
    const searchWord = searchInput.value.toLowerCase();
    const matchesSearch =
      todo.title.toLowerCase().includes(searchWord) ||
      (todo.description && todo.description.toLowerCase().includes(searchWord));

    if (currentFilter === "active") return !todo.completed && matchesSearch;
    if (currentFilter === "completed") return todo.completed && matchesSearch;
    return matchesSearch;
  });

  const sortBy = sortSelect.value;
  if (sortBy === "newest") filtered.sort((a, b) => b.id - a.id);
  if (sortBy === "oldest") filtered.sort((a, b) => a.id - b.id);
  if (sortBy === "az") filtered.sort((a, b) => a.title.localeCompare(b.title));
  if (sortBy === "za") filtered.sort((a, b) => b.title.localeCompare(a.title));

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;

  if (currentPage > totalPages) currentPage = totalPages;

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedTodos = filtered.slice(startIndex, endIndex);

  if (paginatedTodos.length === 0) {
    if (emptyState) emptyState.removeAttribute("hidden");
    if (emptyState) emptyState.style.display = "block";
  } else {
    if (emptyState) emptyState.setAttribute("hidden", "true");
    if (emptyState) emptyState.style.display = "none";
  }

  paginatedTodos.forEach((todo) => {
    const li = document.createElement("li");
    li.className = `todo-item ${todo.completed ? "is-done" : ""}`;
    li.setAttribute("data-id", todo.id);

    li.innerHTML = `
      <button class="check ${todo.completed ? "is-checked" : ""}" type="button" aria-label="Toggle status" onclick="toggleTodo(${todo.id})">
        <span class="check-icon" aria-hidden="true">${todo.completed ? "✓" : ""}</span>
      </button>

      <div class="todo-content">
        <div class="todo-top">
          <h3 class="todo-title">${todo.title}</h3>
          <span class="badge ${todo.completed ? "badge-done" : "badge-active"}">
            ${todo.completed ? "Completed" : "Active"}
          </span>
        </div>
        ${todo.description ? `<p class="todo-desc">${todo.description}</p>` : ""}

        <div class="meta">
          <span class="meta-item">
            <span class="meta-label">ID:</span>
            <span class="meta-value">${todo.id}</span>
          </span>
          <span class="meta-item">
            <span class="meta-label">Created:</span>
            <span class="meta-value">${todo.created}</span>
          </span>
        </div>
      </div>

      <div class="todo-actions">
        <button class="icon-btn" type="button" title="Edit" onclick="editTodo(${todo.id})">✎</button>
        <button class="icon-btn danger" type="button" title="Delete" onclick="deleteTodo(${todo.id})">🗑</button>
      </div>
    `;
    todoList.appendChild(li);
  });

  renderPager(currentPage, totalPages);
  updateStats();
}

function renderPager(page, totalPages) {
  pagerContainer.innerHTML = `
    <button class="seg-btn" type="button" ${page === 1 ? 'disabled style="opacity: 0.4; cursor: not-allowed;"' : ""} onclick="changePage(${page - 1})">← Prev</button>
    <span style="font-size: 13px; color: var(--muted);">Page ${page} / ${totalPages}</span>
    <button class="seg-btn" type="button" ${page === totalPages ? 'disabled style="opacity: 0.4; cursor: not-allowed;"' : ""} onclick="changePage(${page + 1})">Next →</button>
  `;
}

window.changePage = function (newPage) {
  currentPage = newPage;
  renderTodos();
};

todoForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const titleInput = document.getElementById("todoTitle");
  const descInput = document.getElementById("todoDesc");

  if (!titleInput.value.trim()) return;

  const newTodo = {
    id: Date.now(),
    title: titleInput.value.trim(),
    description: descInput.value.trim(),
    completed: false,
    created: new Date().toISOString().split("T")[0],
  };

  todos.unshift(newTodo);
  saveAndRender();
  todoForm.reset();

  currentPage = 1;
  renderTodos();
});

window.toggleTodo = function (id) {
  todos = todos.map((todo) =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo,
  );
  saveAndRender();
};

window.deleteTodo = function (id) {
  if (confirm("Ushbu vazifani rostdan ham o'chirmoqchimisiz?")) {
    todos = todos.filter((todo) => todo.id !== id);
    saveAndRender();
  }
};

window.editTodo = function (id) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;

  const newTitle = prompt("Sarlavhani tahrirlang:", todo.title);
  if (newTitle === null || newTitle.trim() === "") return;

  const newDesc = prompt("Tavsifni tahrirlang:", todo.description);

  todo.title = newTitle.trim();
  todo.description = newDesc ? newDesc.trim() : "";

  saveAndRender();
};

function updateStats() {
  const total = todos.length;
  const done = todos.filter((t) => t.completed).length;
  const active = total - done;

  if (statTotal) statTotal.textContent = total;
  if (statDone) statDone.textContent = done;
  if (statActive) statActive.textContent = active;
}

function saveData() {
  localStorage.setItem("todos", JSON.stringify(todos));
}

function saveAndRender() {
  saveData();
  renderTodos();
}

searchInput.addEventListener("input", () => {
  currentPage = 1;
  renderTodos();
});

sortSelect.addEventListener("change", renderTodos);

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    currentFilter = btn.getAttribute("data-filter");
    currentPage = 1;
    renderTodos();
  });
});

if (refreshBtn) {
  refreshBtn.addEventListener("click", () => {
    refreshBtn.textContent = "🔄 Loading...";
    refreshBtn.disabled = true;
    setTimeout(() => {
      refreshBtn.textContent = "Refresh";
      refreshBtn.disabled = false;
      renderTodos();
    }, 400);
  });
}

if (toggleFormBtn && createSection) {
  createSection.style.display = "block";
  toggleFormBtn.textContent = "✕ Close";

  toggleFormBtn.addEventListener("click", () => {
    if (
      createSection.style.display === "none" ||
      createSection.style.display === ""
    ) {
      createSection.style.display = "block";
      toggleFormBtn.textContent = "✕ Close";
    } else {
      createSection.style.display = "none";
      toggleFormBtn.textContent = "+ New todo";
    }
  });
}
