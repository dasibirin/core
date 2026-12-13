const grid = document.querySelector("#drinkGrid");
const emptyState = document.querySelector("#emptyState");
const count = document.querySelector("#drinkCount");
const searchInput = document.querySelector("#searchInput");
const modal = document.querySelector("#modalBackdrop");
const form = document.querySelector("#drinkForm");
const modalTitle = document.querySelector("#modalTitle");
const toast = document.querySelector("#toast");

let drinks = [];
let activeCategory = "All";
let users = [];
let currentUser = null;

const categoryLabels = { Bottle: "בקבוק", Can: "פחית", Cup: "כוס" };
const categoryEmoji = { Bottle: "🥤", Can: "🥫", Cup: "☕" };

async function api(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed (${response.status})`);
  }
  if (response.status === 204) return null;
  return response.json();
}

async function loadDrinks() {
  try {
    drinks = await api("/Drink");
    render();
  } catch (error) {
    showToast("לא ניתן לטעון את המשקאות");
  }
}

async function loadUsers() {
  try {
    users = await api("/User");
    renderUsers();
  } catch {
    showToast("לא ניתן לטעון את המשתמשים");
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function render() {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = drinks.filter((drink) => {
    const categoryMatch = activeCategory === "All" || drink.category === activeCategory;
    const text = `${drink.name ?? ""} ${drink.category ?? ""}`.toLowerCase();
    return categoryMatch && (!query || text.includes(query));
  });

  count.textContent = filtered.length;
  emptyState.hidden = filtered.length !== 0;

  grid.innerHTML = filtered.map((drink) => {
    const name = escapeHtml(drink.name || "משקה ללא שם");
    const category = categoryLabels[drink.category] || drink.category || "משקה";
    const image = drink.imageUrl
      ? `<img class="drink-image" src="${escapeHtml(drink.imageUrl)}" alt="${name}" onerror="this.replaceWith(createEmoji('${drink.category || "Bottle"}'))">`
      : `<span class="drink-emoji">${categoryEmoji[drink.category] || "🥤"}</span>`;

    return `
      <article class="drink-card">
        <div class="drink-visual">
          <span class="category-pill">${escapeHtml(category)}</span>
          <div class="card-actions">
            <button class="card-action edit" type="button" aria-label="עריכת ${name}" data-action="edit" data-id="${drink.id}">✎</button>
            <button class="card-action delete" type="button" aria-label="מחיקת ${name}" data-action="delete" data-id="${drink.id}">⌫</button>
          </div>
          ${image}
        </div>
        <div class="drink-details">
          <h2>${name}</h2>
          <div class="drink-meta">
            <span class="drink-volume">${drink.volumeMl} מ״ל</span>
            <span class="drink-price">₪${Number(drink.price).toFixed(2)}</span>
          </div>
        </div>
      </article>`;
  }).join("");
}

function renderUsers() {
  const query = document.querySelector("#userSearchInput").value.trim().toLowerCase();
  const filtered = users.filter((user) =>
    `${user.name} ${user.email}`.toLowerCase().includes(query)
  );

  document.querySelector("#userCount").textContent = filtered.length;
  document.querySelector("#usersTableBody").innerHTML = filtered.map((user) => {
    const name = escapeHtml(user.name);
    const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("");
    const roleKey = (user.role || "Viewer").toLowerCase();
    const roleLabel = { admin: "מנהל", editor: "עורך", viewer: "צופה", customer: "לקוח" }[roleKey] || user.role;
    const permissions = (user.permissions || []).map((permission) =>
      `<span class="permission-chip">${escapeHtml(permission)}</span>`
    ).join("");

    return `
      <div class="user-row">
        <div class="user-profile">
          <span class="user-avatar">${escapeHtml(initials)}</span>
          <div>
            <div class="user-name">${name}</div>
            <div class="user-email">${escapeHtml(user.email)}</div>
          </div>
        </div>
        <span class="role-badge ${roleKey}">${roleLabel}</span>
        <div class="permission-list">${permissions}</div>
        <span class="status-badge ${user.isActive ? "active" : "inactive"}">${user.isActive ? "פעיל" : "מושבת"}</span>
        <div class="user-row-actions">
          <button class="card-action edit" type="button" aria-label="עריכת ${name}" data-user-action="edit" data-id="${user.id}">✎</button>
          <button class="card-action delete" type="button" aria-label="מחיקת ${name}" data-user-action="delete" data-id="${user.id}">⌫</button>
        </div>
      </div>`;
  }).join("");
}

window.createEmoji = function(category) {
  const emoji = document.createElement("span");
  emoji.className = "drink-emoji";
  emoji.textContent = categoryEmoji[category] || "🥤";
  return emoji;
};

function openModal(drink = null) {
  form.reset();
  document.querySelector("#drinkId").value = drink?.id ?? "";
  document.querySelector("#drinkName").value = drink?.name ?? "";
  document.querySelector("#drinkPrice").value = drink?.price ?? "";
  document.querySelector("#drinkVolume").value = drink?.volumeMl ?? "";
  document.querySelector("#drinkCategory").value = drink?.category ?? "Bottle";
  document.querySelector("#drinkImage").value = drink?.imageUrl ?? "";
  modalTitle.textContent = drink ? "עריכת משקה" : "משקה חדש";
  modal.hidden = false;
  document.querySelector("#drinkName").focus();
}

function closeModal() {
  modal.hidden = true;
}

function openUserModal(user = null) {
  document.querySelector("#userForm").reset();
  document.querySelector("#userId").value = user?.id ?? "";
  document.querySelector("#userName").value = user?.name ?? "";
  document.querySelector("#userEmail").value = user?.email ?? "";
  document.querySelector("#userRole").value = "Customer";
  document.querySelector("#userAccessCode").value = "";
  document.querySelector("#userActive").checked = user ? user.isActive : true;
  document.querySelector("#userModalTitle").textContent = user ? "עריכת משתמש" : "משתמש חדש";
  document.querySelector("#userModalBackdrop").hidden = false;
  document.querySelector("#userName").focus();
}

function closeUserModal() {
  document.querySelector("#userModalBackdrop").hidden = true;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2400);
}

document.querySelector("#loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const accessCode = document.querySelector("#accessCode").value;
  const loginError = document.querySelector("#loginError");

  try {
    currentUser = await api("/User/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessCode })
    });
    loginError.hidden = true;
    document.querySelector("#loginScreen").hidden = true;
    document.querySelector("#appShell").hidden = false;

    document.querySelector("#usersNavButton").hidden = currentUser.role !== "Admin";
    document.querySelector("#addDrinkButton").hidden = currentUser.role === "Customer";
  } catch {
    loginError.hidden = false;
  }
});

document.querySelector("#addDrinkButton").addEventListener("click", () => openModal());
document.querySelector("#closeModalButton").addEventListener("click", closeModal);
document.querySelector("#cancelButton").addEventListener("click", closeModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});

document.querySelector(".nav").addEventListener("click", (event) => {
  const button = event.target.closest(".nav-item");
  if (!button) return;
  document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
  button.classList.add("active");

  if (button.dataset.view) {
    const showUsers = button.dataset.view === "users";
    document.querySelector("#drinksView").hidden = showUsers;
    document.querySelector("#usersView").hidden = !showUsers;
    if (showUsers && users.length === 0) loadUsers();
    return;
  }

  document.querySelector("#drinksView").hidden = false;
  document.querySelector("#usersView").hidden = true;
  activeCategory = button.dataset.category;
  render();
});

searchInput.addEventListener("input", render);
document.querySelector("#userSearchInput").addEventListener("input", renderUsers);
document.querySelector("#addUserButton").addEventListener("click", () => openUserModal());
document.querySelector("#closeUserModalButton").addEventListener("click", closeUserModal);
document.querySelector("#cancelUserButton").addEventListener("click", closeUserModal);
document.querySelector("#userModalBackdrop").addEventListener("click", (event) => {
  if (event.target === event.currentTarget) closeUserModal();
});

grid.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const drink = drinks.find((item) => item.id === id);

  if (button.dataset.action === "edit") {
    openModal(drink);
    return;
  }

  if (!window.confirm(`למחוק את "${drink.name}"?`)) return;
  try {
    await api(`/Drink/${id}`, { method: "DELETE" });
    drinks = drinks.filter((item) => item.id !== id);
    render();
    showToast("המשקה נמחק");
  } catch {
    showToast("המחיקה נכשלה");
  }
});

document.querySelector("#usersTableBody").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-user-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const user = users.find((item) => item.id === id);

  if (button.dataset.userAction === "edit") {
    openUserModal(user);
    return;
  }

  if (!window.confirm(`למחוק את "${user.name}"?`)) return;
  try {
    await api(`/User/${id}`, {
      method: "DELETE",
      headers: { "X-Manager-Code": "1234" }
    });
    users = users.filter((item) => item.id !== id);
    renderUsers();
    showToast("המשתמש נמחק");
  } catch {
    showToast("המחיקה נכשלה");
  }
});

document.querySelector("#userForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = document.querySelector("#userId").value;
  const payload = {
    name: document.querySelector("#userName").value.trim(),
    email: document.querySelector("#userEmail").value.trim(),
    role: document.querySelector("#userRole").value,
    isActive: document.querySelector("#userActive").checked,
    accessCode: document.querySelector("#userAccessCode").value.trim()
  };

  try {
    if (id) {
      const updated = await api(`/User/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Manager-Code": "1234"
        },
        body: JSON.stringify(payload)
      });
      users = users.map((item) => item.id === updated.id ? updated : item);
      showToast("המשתמש עודכן");
    } else {
      const created = await api("/User", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Manager-Code": "1234"
        },
        body: JSON.stringify(payload)
      });
      users.push(created);
      showToast("המשתמש נוסף");
    }
    closeUserModal();
    renderUsers();
  } catch {
    showToast("השמירה נכשלה");
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = document.querySelector("#drinkId").value;
  const payload = {
    name: document.querySelector("#drinkName").value.trim(),
    price: Number(document.querySelector("#drinkPrice").value),
    volumeMl: Number(document.querySelector("#drinkVolume").value),
    category: document.querySelector("#drinkCategory").value,
    imageUrl: document.querySelector("#drinkImage").value.trim()
  };

  try {
    if (id) {
      const updated = await api(`/Drink/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      drinks = drinks.map((item) => item.id === updated.id ? updated : item);
      showToast("המשקה עודכן");
    } else {
      const created = await api("/Drink", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      drinks.push(created);
      showToast("המשקה נוסף");
    }
    closeModal();
    render();
  } catch {
    showToast("השמירה נכשלה");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) closeModal();
});

loadDrinks();
