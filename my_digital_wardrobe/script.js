/*
  ATELIER — My Digital Wardrobe
  Vanilla JavaScript only. No external libraries.

  Shared data contract with Outfit Creator:
  localStorage key: "wardrobeItems"

  Each wardrobe item uses this shape:
  {
    id, name, category, style, color, season,
    notes, favorite, image, createdAt
  }

  `category` remains compatible with Outfit Creator:
  Tops | Bottoms | Dresses | Outerwear | Accessories | Shoes
  `image` is a URL or a base64 data URL.
*/

const STORAGE_KEY = "wardrobeItems";

const sampleWardrobe = [
  {
    id: "atelier-sample-01", name: "Ivory linen shirt", category: "Tops",
    style: "Casual", color: "Ivory", season: "Spring", notes: "Lightweight everyday shirt.",
    favorite: true,
    image: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=700&q=85",
    createdAt: "2026-10-28T10:00:00.000Z"
  },
  {
    id: "atelier-sample-02", name: "Classic beige blazer", category: "Outerwear",
    style: "Formal", color: "Beige", season: "Autumn", notes: "Works with tailored trousers and denim.",
    favorite: false,
    image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=85",
    createdAt: "2026-10-27T10:00:00.000Z"
  },
  {
    id: "atelier-sample-03", name: "Relaxed blue jeans", category: "Bottoms",
    style: "Casual", color: "Blue", season: "All season", notes: "",
    favorite: false,
    image: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=700&q=85",
    createdAt: "2026-10-26T10:00:00.000Z"
  },
  {
    id: "atelier-sample-04", name: "Soft neutral dress", category: "Dresses",
    style: "Modest", color: "Beige", season: "Spring", notes: "A simple modest silhouette.",
    favorite: true,
    image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=700&q=85",
    createdAt: "2026-10-25T10:00:00.000Z"
  },
  {
    id: "atelier-sample-05", name: "Everyday leather bag", category: "Accessories",
    style: "Accessories", color: "Brown", season: "All season", notes: "",
    favorite: false,
    image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=700&q=85",
    createdAt: "2026-10-24T10:00:00.000Z"
  },
  {
    id: "atelier-sample-06", name: "Minimal white sneakers", category: "Shoes",
    style: "Casual", color: "White", season: "All season", notes: "",
    favorite: false,
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=85",
    createdAt: "2026-10-23T10:00:00.000Z"
  },
  {
    id: "atelier-sample-07", name: "Black tailored trousers", category: "Bottoms",
    style: "Formal", color: "Black", season: "All season", notes: "",
    favorite: false,
    image: "https://images.unsplash.com/photo-1509551388413-e18d0ac5d495?auto=format&fit=crop&w=700&q=85",
    createdAt: "2026-10-22T10:00:00.000Z"
  },
  {
    id: "atelier-sample-08", name: "Soft pink blouse", category: "Tops",
    style: "Formal", color: "Pink", season: "Spring", notes: "",
    favorite: false,
    image: "https://images.unsplash.com/photo-1564257577-9f8d7c6f3c3b?auto=format&fit=crop&w=700&q=85",
    createdAt: "2026-10-21T10:00:00.000Z"
  }
];

let wardrobe = loadWardrobe();
let editingItemId = null;
let selectedImageData = "";
let selectedImageSource = "";
let currentStyle = "All";
let currentType = "All";
let currentView = "grid";
let toastTimer;

const $ = selector => document.querySelector(selector);
const wardrobeGrid = $("#wardrobeGrid");

function loadWardrobe() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleWardrobe));
      return [...sampleWardrobe];
    }
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [...sampleWardrobe];
  } catch (error) {
    console.error("Could not load wardrobe data:", error);
    return [...sampleWardrobe];
  }
}

function saveWardrobe() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(wardrobe));
    $("#savedIndicator").textContent = "● All changes saved locally";
    window.dispatchEvent(new Event("atelier:wardrobe-updated"));
    return true;
  } catch (error) {
    $("#savedIndicator").textContent = "Storage limit reached";
    showToast("Storage is full. Please use a smaller image.");
    console.error(error);
    return false;
  }
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

function makeId() {
  return `wardrobe-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function getFilters() {
  return {
    query: $("#searchInput").value.trim().toLowerCase(),
    style: currentStyle,
    type: currentType,
    color: $("#colorFilter").value,
    season: $("#seasonFilter").value
  };
}

function getFilteredItems() {
  const filters = getFilters();
  let items = wardrobe.filter(item => {
    const style = item.style || (item.category === "Accessories" ? "Accessories" : "Casual");
    const text = `${item.name} ${item.category} ${style} ${item.color || ""} ${item.season || ""} ${item.notes || ""}`.toLowerCase();
    return (filters.style === "All" || style === filters.style)
      && (filters.type === "All" || item.category === filters.type)
      && (filters.color === "All" || (item.color || "") === filters.color)
      && (filters.season === "All" || (item.season || "") === filters.season)
      && text.includes(filters.query);
  });

  const sort = $("#sortSelect").value;
  if (sort === "name") items.sort((a,b) => a.name.localeCompare(b.name));
  else if (sort === "category") items.sort((a,b) => a.category.localeCompare(b.category));
  else if (sort === "favorites") items.sort((a,b) => Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)));
  else items.sort((a,b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  return items;
}

function renderStats() {
  $("#totalCount").textContent = wardrobe.length;
  $("#clothingCount").textContent = wardrobe.filter(item => item.category !== "Accessories" && item.category !== "Shoes").length;
  $("#accessoryCount").textContent = wardrobe.filter(item => item.category === "Accessories" || item.category === "Shoes").length;
  $("#favoriteCount").textContent = wardrobe.filter(item => item.favorite).length;
  $("#styleAllCount").textContent = wardrobe.length;
}

function renderWardrobe() {
  const items = getFilteredItems();
  $("#visibleCount").textContent = `(${items.length})`;
  $("#resultsMessage").textContent = items.length === wardrobe.length
    ? `Showing all ${items.length} pieces`
    : `Showing ${items.length} of ${wardrobe.length} pieces`;

  wardrobeGrid.classList.toggle("list-view", currentView === "list");

  if (!items.length) {
    wardrobeGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-mark">a.</div>
        <h3>No pieces found</h3>
        <p>Try changing your filters, or add a new piece to your closet.</p>
        <button class="button button-dark" data-empty-add>＋ Add new item</button>
      </div>`;
    return;
  }

  wardrobeGrid.innerHTML = items.map(item => {
    const style = item.style || (item.category === "Accessories" ? "Accessories" : "Casual");
    return `
      <article class="wardrobe-card">
        <div class="card-photo">
          ${item.image
            ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"><div class="photo-placeholder" style="display:none">Image unavailable</div>`
            : `<div class="photo-placeholder">No photo added</div>`}
          <span class="card-badge">${escapeHTML(style)}</span>
          <button class="favorite-button ${item.favorite ? "is-favorite" : ""}" data-favorite="${escapeHTML(item.id)}" aria-label="Toggle favorite" title="Add to favorites">${item.favorite ? "♥" : "♡"}</button>
        </div>
        <div class="card-details">
          <h3 class="card-name">${escapeHTML(item.name)}</h3>
          <div class="card-meta"><span>${escapeHTML(item.category)}</span><span>${escapeHTML(item.color || "No color")}</span></div>
          <div class="card-tags">
            ${item.season ? `<span class="card-tag">${escapeHTML(item.season)}</span>` : ""}
            ${item.notes ? `<span class="card-tag">Has notes</span>` : ""}
          </div>
        </div>
        <div class="card-actions">
          <button class="card-action" data-edit="${escapeHTML(item.id)}">✎ Edit</button>
          <button class="card-action delete" data-delete="${escapeHTML(item.id)}">Remove</button>
        </div>
      </article>`;
  }).join("");
}

function renderAll() {
  renderStats();
  renderWardrobe();
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function openAddModal() {
  editingItemId = null;
  selectedImageData = "";
  selectedImageSource = "";
  $("#itemForm").reset();
  $("#imagePreview").src = "";
  $("#imagePreview").classList.add("hidden");
  $("#uploadPlaceholder").classList.remove("hidden");
  $("#modalEyebrow").textContent = "GROW YOUR COLLECTION";
  $("#modalTitle").textContent = "Add a new piece";
  $("#submitItemButton").textContent = "Save item";
  $("#itemModal").classList.remove("hidden");
}

function openEditModal(itemId) {
  const item = wardrobe.find(entry => String(entry.id) === String(itemId));
  if (!item) return;

  editingItemId = item.id;
  selectedImageData = item.image || "";
  selectedImageSource = item.image || "";
  $("#itemForm").reset();

  $("#itemName").value = item.name || "";
  $("#itemType").value = item.category || "";
  $("#itemStyle").value = item.style || (item.category === "Accessories" ? "Accessories" : "Casual");
  $("#itemColor").value = item.color || "";
  $("#itemSeason").value = item.season || "";
  $("#itemNotes").value = item.notes || "";
  $("#itemFavorite").checked = Boolean(item.favorite);

  if (item.image) {
    $("#imagePreview").src = item.image;
    $("#imagePreview").classList.remove("hidden");
    $("#uploadPlaceholder").classList.add("hidden");
  } else {
    $("#imagePreview").classList.add("hidden");
    $("#uploadPlaceholder").classList.remove("hidden");
  }

  $("#modalEyebrow").textContent = "UPDATE YOUR COLLECTION";
  $("#modalTitle").textContent = "Edit wardrobe item";
  $("#submitItemButton").textContent = "Save changes";
  $("#itemModal").classList.remove("hidden");
}

function closeItemModal() {
  $("#itemModal").classList.add("hidden");
}

function handleImageSelection(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showToast("Please choose an image file.");
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    showToast("Please choose an image smaller than 2 MB.");
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    selectedImageData = reader.result;
    $("#imagePreview").src = selectedImageData;
    $("#imagePreview").classList.remove("hidden");
    $("#uploadPlaceholder").classList.add("hidden");
  };
  reader.readAsDataURL(file);
}

function saveItem(event) {
  event.preventDefault();

  const name = $("#itemName").value.trim();
  const category = $("#itemType").value;
  const style = $("#itemStyle").value;
  if (!name || !category || !style) {
    showToast("Please fill in the required fields.");
    return;
  }

  const previous = editingItemId
    ? wardrobe.find(item => String(item.id) === String(editingItemId))
    : null;

  const item = {
    id: previous ? previous.id : makeId(),
    name,
    category,
    style,
    color: $("#itemColor").value,
    season: $("#itemSeason").value,
    notes: $("#itemNotes").value.trim(),
    favorite: $("#itemFavorite").checked,
    image: selectedImageData || "",
    createdAt: previous?.createdAt || new Date().toISOString()
  };

  if (previous) {
    wardrobe = wardrobe.map(entry => String(entry.id) === String(editingItemId) ? item : entry);
  } else {
    wardrobe.unshift(item);
  }

  if (!saveWardrobe()) return;
  closeItemModal();
  renderAll();
  showToast(previous ? "Wardrobe item updated." : "New piece added to your wardrobe.");
}

function deleteItem(itemId) {
  const item = wardrobe.find(entry => String(entry.id) === String(itemId));
  if (!item) return;
  if (!confirm(`Remove "${item.name}" from your wardrobe?`)) return;

  wardrobe = wardrobe.filter(entry => String(entry.id) !== String(itemId));
  if (!saveWardrobe()) return;
  renderAll();
  showToast("Item removed from your wardrobe.");
}

function toggleFavorite(itemId) {
  wardrobe = wardrobe.map(item => String(item.id) === String(itemId)
    ? { ...item, favorite: !item.favorite }
    : item);
  if (!saveWardrobe()) return;
  renderAll();
}

function clearFilters() {
  $("#searchInput").value = "";
  $('input[name="styleFilter"][value="All"]').checked = true;
  currentStyle = "All";
  currentType = "All";
  $("#typeFilter").value = "All";
  $("#colorFilter").value = "All";
  $("#seasonFilter").value = "All";
  $("#quickCategories").querySelectorAll(".quick-chip").forEach(chip => chip.classList.toggle("active", chip.dataset.quick === "All"));
  renderWardrobe();
}

/* Event listeners */
$("#addItemButton").addEventListener("click", openAddModal);
$("#itemForm").addEventListener("submit", saveItem);
$("#chooseImageButton").addEventListener("click", () => $("#itemImage").click());
$("#itemImage").addEventListener("change", event => handleImageSelection(event.target.files[0]));

$("#itemModal").addEventListener("click", event => {
  if (event.target === $("#itemModal") || event.target.closest("[data-close-modal]")) closeItemModal();
});

$("#helpButton").addEventListener("click", () => $("#helpModal").classList.remove("hidden"));
$("#helpModal").addEventListener("click", event => {
  if (event.target === $("#helpModal") || event.target.closest("[data-close-help]")) {
    $("#helpModal").classList.add("hidden");
  }
});

$("#searchInput").addEventListener("input", renderWardrobe);
["typeFilter", "colorFilter", "seasonFilter", "sortSelect"].forEach(id => {
  $(`#${id}`).addEventListener("change", renderWardrobe);
});

document.querySelectorAll('input[name="styleFilter"]').forEach(input => {
  input.addEventListener("change", () => {
    currentStyle = input.value;
    renderWardrobe();
  });
});

$("#quickCategories").addEventListener("click", event => {
  const chip = event.target.closest("[data-quick]");
  if (!chip) return;
  currentType = chip.dataset.quick;
  $("#typeFilter").value = currentType;
  $("#quickCategories").querySelectorAll(".quick-chip").forEach(button => button.classList.toggle("active", button === chip));
  renderWardrobe();
});

$("#clearFilters").addEventListener("click", clearFilters);

document.querySelectorAll(".view-button").forEach(button => {
  button.addEventListener("click", () => {
    currentView = button.dataset.view;
    document.querySelectorAll(".view-button").forEach(btn => btn.classList.toggle("active", btn === button));
    renderWardrobe();
  });
});

wardrobeGrid.addEventListener("click", event => {
  if (event.target.closest("[data-empty-add]")) {
    openAddModal();
    return;
  }
  const favorite = event.target.closest("[data-favorite]");
  if (favorite) {
    toggleFavorite(favorite.dataset.favorite);
    return;
  }
  const edit = event.target.closest("[data-edit]");
  if (edit) {
    openEditModal(edit.dataset.edit);
    return;
  }
  const remove = event.target.closest("[data-delete]");
  if (remove) deleteItem(remove.dataset.delete);
});

/* Keep this page in sync if Outfit Creator or another page changes wardrobeItems. */
window.addEventListener("storage", event => {
  if (event.key === STORAGE_KEY) {
    wardrobe = loadWardrobe();
    renderAll();
  }
});

window.addEventListener("atelier:wardrobe-updated", () => {
  wardrobe = loadWardrobe();
  renderAll();
});

renderAll();
