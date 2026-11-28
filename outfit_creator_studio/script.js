const STORAGE_KEYS = {
  wardrobe: "wardrobeItems",
  outfits: "savedOutfits",
  community: "communityPosts"
};

const demoWardrobe = [
  { id: "demo-top-1", name: "Ivory linen shirt", category: "Tops", color: "Ivory", season: "Spring", image: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=700&q=85" },
  { id: "demo-top-2", name: "Soft knit top", category: "Tops", color: "Sage", season: "Autumn", image: "https://images.unsplash.com/photo-1564257577-9f8d7c6f3c3b?auto=format&fit=crop&w=700&q=85" },
  { id: "demo-bottom-1", name: "Wide-leg trousers", category: "Bottoms", color: "Sand", season: "All season", image: "https://images.unsplash.com/photo-1509551388413-e18d0ac5d495?auto=format&fit=crop&w=700&q=85" },
  { id: "demo-bottom-2", name: "Relaxed blue jeans", category: "Bottoms", color: "Blue", season: "All season", image: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=700&q=85" },
  { id: "demo-dress-1", name: "Soft neutral dress", category: "Dresses", color: "Beige", season: "Spring", image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=700&q=85" },
  { id: "demo-outer-1", name: "Classic beige blazer", category: "Outerwear", color: "Beige", season: "Autumn", image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=85" },
  { id: "demo-acc-1", name: "Everyday leather bag", category: "Accessories", color: "Brown", season: "All season", image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=700&q=85" },
  { id: "demo-shoe-1", name: "Minimal white sneakers", category: "Shoes", color: "White", season: "All season", image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=85" }
];

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.warn(`Could not read ${key} from localStorage`, error);
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));

    document.querySelector("#savedIndicator").textContent =
      "● All changes saved locally";

    return true;
  } catch (error) {
    document.querySelector("#savedIndicator").textContent =
      "Storage limit reached";

    showToast("Browser storage is full. Try using smaller images.");
    console.error(error);

    return false;
  }
}

let wardrobe = readStorage(STORAGE_KEYS.wardrobe, null);

if (!Array.isArray(wardrobe)) {
  wardrobe = demoWardrobe;
  writeStorage(STORAGE_KEYS.wardrobe, wardrobe);
}

let savedOutfits = readStorage(STORAGE_KEYS.outfits, []);
let communityPosts = readStorage(STORAGE_KEYS.community, []);

let selectedCategory = "All";
let canvasItems = [];
let selectedCanvasItemId = null;
let currentTheme = "paper";
let uploadMode = "wardrobe";
let toastTimer;

const wardrobeGrid = document.querySelector("#wardrobeGrid");
const canvasItemsEl = document.querySelector("#canvasItems");
const canvas = document.querySelector("#designCanvas");
const imageUpload = document.querySelector("#imageUpload");


/* =====================================
   HELPER FUNCTIONS
===================================== */

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function makeId(prefix = "item") {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
}

function getItemVisual(item, className = "") {
  if (item.image) {
    return `<img class="${className}" src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" loading="lazy">`;
  }
  return `<div class="item-photo-placeholder ${className}" role="img" aria-label="${escapeHTML(item.name)}">${escapeHTML(item.category || "Clothing")}</div>`;
}


/* =====================================
   WARDROBE
===================================== */

function renderWardrobe() {
  const query = document.querySelector("#wardrobeSearch")
    .value.trim().toLowerCase();

  const filtered = wardrobe.filter(item => {
    const matchesCategory =
      selectedCategory === "All" ||
      item.category === selectedCategory;

    const matchesSearch =
      `${item.name} ${item.category} ${item.color || ""}`
        .toLowerCase()
        .includes(query);

    return matchesCategory && matchesSearch;
  });

  document.querySelector("#allCount").textContent = wardrobe.length;

  if (!filtered.length) {
    wardrobeGrid.innerHTML = `
      <div class="empty-library">
        No pieces found.<br>
        Try another search or add a new item.
      </div>
    `;
    return;
  }

  wardrobeGrid.innerHTML = filtered.map(item => `
    <div
      class="wardrobe-card"
      data-add-item="${escapeHTML(item.id)}"
      title="Add ${escapeHTML(item.name)} to canvas"
      role="button"
      tabindex="0"
    >

      <div class="item-image">
        ${getItemVisual(item)}
      </div>

      <span class="add-plus">+</span>

      <button
        class="wardrobe-delete"
        data-delete-wardrobe="${escapeHTML(item.id)}"
        title="Delete ${escapeHTML(item.name)} from wardrobe"
        aria-label="Delete ${escapeHTML(item.name)}"
        style="
          position:absolute;
          left:6px;
          top:6px;
          width:22px;
          height:22px;
          border:0;
          border-radius:50%;
          background:#4B4038;
          color:#fff;
          display:grid;
          place-items:center;
          font-size:14px;
          z-index:2;
          padding:0;
        "
      >×</button>

      <div class="item-meta">
        <strong>${escapeHTML(item.name)}</strong>

        <small>
          ${escapeHTML(item.category)}
          ${item.color ? ` · ${escapeHTML(item.color)}` : ""}
        </small>
      </div>

    </div>
  `).join("");
}


/* DELETE ITEM FROM WARDROBE */

function deleteWardrobeItem(itemId) {
  const item = wardrobe.find(
    entry => String(entry.id) === String(itemId)
  );

  if (!item) return;

  const confirmed = confirm(
    `Delete "${item.name}" from your wardrobe?`
  );

  if (!confirmed) return;

  wardrobe = wardrobe.filter(
    entry => String(entry.id) !== String(itemId)
  );

  // Remove this item from the current canvas too.
  // Previously saved outfits will stay unchanged.

  canvasItems = canvasItems.filter(
    entry => String(entry.id) !== String(itemId)
  );

  if (
    selectedCanvasItemId &&
    !canvasItems.some(entry => entry.canvasId === selectedCanvasItemId)
  ) {
    selectedCanvasItemId =
      canvasItems[0]?.canvasId || null;
  }

  if (!writeStorage(STORAGE_KEYS.wardrobe, wardrobe)) return;

  renderWardrobe();
  renderCanvas();

  window.dispatchEvent(
    new Event("atelier:wardrobe-updated")
  );

  showToast("Item deleted from your wardrobe.");
}


/* ADD ITEM TO CANVAS */

function addItemToCanvas(itemId) {
  const item = wardrobe.find(
    entry => String(entry.id) === String(itemId)
  );

  if (!item) return;

  const placed = {
    ...item,
    canvasId: makeId("placed"),
    x: 0,
    y: 0
  };

  canvasItems.push(placed);
  selectedCanvasItemId = placed.canvasId;

  renderCanvas();

  showToast(`${item.name} added to your look`);
}


/* =====================================
   CANVAS
===================================== */

function renderCanvas() {
  const empty = document.querySelector("#emptyCanvas");

  if (empty) empty.remove();

  if (!canvasItems.length) {
    canvasItemsEl.innerHTML = `
      <div class="empty-canvas" id="emptyCanvas">
        <div class="empty-icon">YOUR CANVAS</div>

        <strong>Your canvas is waiting</strong>

        <span>
          Choose pieces from your wardrobe to start styling.
        </span>
      </div>
    `;
  } else {
    canvasItemsEl.innerHTML = canvasItems.map(item => `
      <div
        class="canvas-item ${
          item.canvasId === selectedCanvasItemId ? "selected" : ""
        }"
        data-canvas-id="${escapeHTML(item.canvasId)}"
        style="transform:translate(${item.x || 0}px, ${item.y || 0}px)"
      >

        ${getItemVisual(item)}

        <button
          class="remove-piece"
          data-remove-piece="${escapeHTML(item.canvasId)}"
          aria-label="Remove ${escapeHTML(item.name)}"
        >×</button>

      </div>
    `).join("");
  }

  document.querySelector("#pieceCount").textContent =
    canvasItems.length;

  document.querySelector("#canvasTitleDisplay").innerHTML =
    `${escapeHTML(
      document.querySelector("#outfitName").value || "Untitled look"
    )}<span>${String(canvasItems.length).padStart(2, "0")}</span>`;

  document.querySelector("#canvasSubtitleDisplay").textContent =
    document.querySelector("#outfitDescription").value ||
    "A look made your way.";

  canvas.className = `design-canvas theme-${currentTheme}`;
}


/* CHANGE CANVAS THEME */

function setTheme(theme) {
  currentTheme = theme;

  canvas.className = `design-canvas theme-${currentTheme}`;

  document.querySelectorAll(".theme-swatch").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.theme === theme
    );
  });
}


/* =====================================
   SAVE OUTFIT
===================================== */

function getCurrentOutfit() {
  const audience = document.querySelector(
    'input[name="audience"]:checked'
  ).value;

  return {
    id: makeId("outfit"),

    title:
      document.querySelector("#outfitName").value.trim() ||
      "Untitled look",

    description:
      document.querySelector("#outfitDescription").value.trim(),

    items: canvasItems.map(item => ({
      id: item.id,
      name: item.name,
      category: item.category,
      color: item.color || "",
      image: item.image || "",
    })),

    theme: currentTheme,
    audience,

    recipient:
      audience === "someone"
        ? document.querySelector("#recipientName").value.trim()
        : "",

    visibility:
      document.querySelector("#visibility").value,

    createdAt: new Date().toISOString()
  };
}


function saveOutfit(shouldPublish = false) {
  if (!canvasItems.length) {
    showToast("Add at least one clothing piece before saving.");
    return;
  }

  const outfit = getCurrentOutfit();

  if (outfit.audience === "someone" && !outfit.recipient) {
    showToast("Please enter who this design is for.");

    document.querySelector("#recipientName").focus();

    return;
  }

  const existingIndex = savedOutfits.findIndex(
    entry => entry.title === outfit.title
  );

  if (existingIndex >= 0) {
    outfit.id = savedOutfits[existingIndex].id;
    savedOutfits[existingIndex] = outfit;
  } else {
    savedOutfits.unshift(outfit);
  }

  const saved = writeStorage(
    STORAGE_KEYS.outfits,
    savedOutfits
  );

  if (!saved) return;

  renderSavedOutfits();

  if (shouldPublish) {
    if (
      document.querySelector("#visibility").value === "private"
    ) {
      showToast(
        "This outfit is private. Change Sharing to publish it."
      );
      return;
    }

    const post = {
      ...outfit,
      postId: makeId("post"),
      publishedAt: new Date().toISOString()
    };

    communityPosts.unshift(post);

    if (!writeStorage(STORAGE_KEYS.community, communityPosts)) {
      return;
    }

    showToast("Your design was published to the community!");
  } else {
    showToast("Outfit saved to your lookbook!");
  }

  window.dispatchEvent(
    new CustomEvent(
      shouldPublish
        ? "atelier:outfit-published"
        : "atelier:outfit-saved",
      { detail: outfit }
    )
  );
}


/* =====================================
   SAVED OUTFITS
===================================== */

function renderSavedOutfits() {
  document.querySelector("#savedCount").textContent =
    `${savedOutfits.length} ${
      savedOutfits.length === 1 ? "design" : "designs"
    }`;

  const container = document.querySelector("#savedOutfitsGrid");

  if (!savedOutfits.length) {
    container.innerHTML = `
      <div class="saved-empty">
        Your saved looks will appear here.
      </div>
    `;
    return;
  }

  container.innerHTML = savedOutfits.slice(0, 8).map(outfit => {
    const previewItems = (outfit.items || [])
      .slice(0, 3)
      .map(item =>
        item.image
          ? `<img src="${escapeHTML(item.image)}" alt="">`
          : `<span class="item-photo-placeholder">${escapeHTML(item.category || "Clothing")}</span>`
      )
      .join("");

    return `
      <article class="saved-card">

        <div
          class="saved-preview"
          style="background:${themeColor(outfit.theme)}"
        >
          ${previewItems || '<span class="saved-empty-label">No preview image</span>'}
        </div>

        <div class="saved-card-info">

          <strong title="${escapeHTML(outfit.title)}">
            ${escapeHTML(outfit.title)}
          </strong>

          <span style="
            display:flex;
            align-items:center;
            gap:8px;
            flex-shrink:0;
          ">

            <button data-load-outfit="${escapeHTML(outfit.id)}">
              Open
            </button>

            <button
              data-delete-outfit="${escapeHTML(outfit.id)}"
              title="Delete saved design"
              aria-label="Delete ${escapeHTML(outfit.title)}"
              style="color:#A45D52"
            >
              Delete
            </button>

          </span>

        </div>

      </article>
    `;
  }).join("");
}


/* DELETE SAVED DESIGN */

function deleteOutfit(outfitId) {
  const outfit = savedOutfits.find(
    entry => String(entry.id) === String(outfitId)
  );

  if (!outfit) return;

  const confirmed = confirm(
    `Delete the saved design "${outfit.title}"?`
  );

  if (!confirmed) return;

  savedOutfits = savedOutfits.filter(
    entry => String(entry.id) !== String(outfitId)
  );

  if (!writeStorage(STORAGE_KEYS.outfits, savedOutfits)) {
    return;
  }

  renderSavedOutfits();

  window.dispatchEvent(
    new CustomEvent("atelier:outfit-deleted", {
      detail: outfit
    })
  );

  showToast("Saved design deleted from your lookbook.");
}


/* THEME COLORS */

function themeColor(theme) {
  return ({
    paper: "#F1E9DE",
    sage: "#DDE1D4",
    rose: "#EBDAD5",
    dark: "#403B38"
  })[theme] || "#F1E9DE";
}


/* OPEN SAVED OUTFIT */

function loadOutfit(outfitId) {
  const outfit = savedOutfits.find(
    entry => String(entry.id) === String(outfitId)
  );

  if (!outfit) return;

  document.querySelector("#outfitName").value =
    outfit.title || "";

  document.querySelector("#outfitDescription").value =
    outfit.description || "";

  document.querySelector("#visibility").value =
    outfit.visibility || "public";

  currentTheme = outfit.theme || "paper";

  document.querySelector(
    `input[name="audience"][value="${outfit.audience || "myself"}"]`
  ).checked = true;

  document.querySelector("#recipientName").value =
    outfit.recipient || "";

  document.querySelector("#recipientGroup")
    .classList.toggle(
      "hidden",
      outfit.audience !== "someone"
    );

  canvasItems = (outfit.items || []).map(item => ({
    ...item,
    canvasId: makeId("placed"),
    x: 0,
    y: 0
  }));

  selectedCanvasItemId =
    canvasItems[0]?.canvasId || null;

  setTheme(currentTheme);
  renderCanvas();

  showToast("Saved outfit opened in the studio.");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}


/* =====================================
   TOAST MESSAGE
===================================== */

function showToast(message) {
  const toast = document.querySelector("#toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}


/* =====================================
   ADD NEW WARDROBE ITEM
===================================== */

function startUpload() {
  uploadMode = "wardrobe";

  imageUpload.value = "";
  imageUpload.click();
}


function handleImageUpload(file) {
  if (!file || !file.type.startsWith("image/")) {
    showToast("Please choose an image file.");
    return;
  }

  if (file.size > 1.5 * 1024 * 1024) {
    showToast(
      "Please choose an image smaller than 1.5 MB for this demo."
    );
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    const name = prompt(
      "Give this clothing item a name:"
    );

    if (!name || !name.trim()) return;

    const category = prompt(
      "Choose category: Tops, Bottoms, Dresses, Outerwear, Accessories, Shoes",
      "Tops"
    );

    const allowed = [
      "Tops",
      "Bottoms",
      "Dresses",
      "Outerwear",
      "Accessories",
      "Shoes"
    ];

    const safeCategory =
      allowed.includes(category) ? category : "Tops";

    const newItem = {
      id: makeId("wardrobe"),
      name: name.trim(),
      category: safeCategory,
      color: "",
      season: "All season",
      image: reader.result,
    };

    wardrobe.unshift(newItem);

    if (writeStorage(STORAGE_KEYS.wardrobe, wardrobe)) {
      renderWardrobe();

      showToast("New piece added to your wardrobe.");
    }
  };

  reader.readAsDataURL(file);
}


/* =====================================
   CANVAS ACTIONS
===================================== */

function clearCanvas() {
  if (!canvasItems.length) return;

  if (!confirm("Clear all pieces from this canvas?")) {
    return;
  }

  canvasItems = [];
  selectedCanvasItemId = null;

  renderCanvas();
}


function removeCanvasItem(id) {
  canvasItems = canvasItems.filter(
    item => item.canvasId !== id
  );

  if (selectedCanvasItemId === id) {
    selectedCanvasItemId =
      canvasItems[0]?.canvasId || null;
  }

  renderCanvas();
}


/* DRAG CANVAS ITEMS */

function enableCanvasDragging() {
  let drag = null;

  canvasItemsEl.addEventListener("pointerdown", event => {
    const piece = event.target.closest(".canvas-item");

    if (!piece || event.target.closest(".remove-piece")) {
      return;
    }

    const id = piece.dataset.canvasId;

    selectedCanvasItemId = id;

    const item = canvasItems.find(
      entry => entry.canvasId === id
    );

    if (!item) return;

    renderCanvas();

    const freshPiece = canvasItemsEl.querySelector(
      `[data-canvas-id="${CSS.escape(id)}"]`
    );

    drag = {
      id,
      startX: event.clientX,
      startY: event.clientY,
      originX: item.x || 0,
      originY: item.y || 0,
      element: freshPiece
    };

    freshPiece?.setPointerCapture?.(event.pointerId);
  });

  canvasItemsEl.addEventListener("pointermove", event => {
    if (!drag) return;

    const item = canvasItems.find(
      entry => entry.canvasId === drag.id
    );

    if (!item) return;

    item.x = Math.max(
      -90,
      Math.min(
        90,
        drag.originX + event.clientX - drag.startX
      )
    );

    item.y = Math.max(
      -75,
      Math.min(
        75,
        drag.originY + event.clientY - drag.startY
      )
    );

    const piece = canvasItemsEl.querySelector(
      `[data-canvas-id="${CSS.escape(drag.id)}"]`
    );

    if (piece) {
      piece.style.transform =
        `translate(${item.x}px, ${item.y}px)`;
    }
  });

  const endDrag = () => {
    drag = null;
  };

  canvasItemsEl.addEventListener("pointerup", endDrag);
  canvasItemsEl.addEventListener("pointercancel", endDrag);
}


/* =====================================
   NEW DESIGN / RESET
===================================== */

function resetDesign() {
  if (
    canvasItems.length &&
    !confirm(
      "Start a new design? Your saved outfits will stay in your lookbook."
    )
  ) {
    return;
  }

  canvasItems = [];
  selectedCanvasItemId = null;

  document.querySelector("#outfitName").value =
    "Untitled look";

  document.querySelector("#outfitDescription").value = "";
  document.querySelector("#recipientName").value = "";

  document.querySelector(
    'input[name="audience"][value="myself"]'
  ).checked = true;

  document.querySelector("#recipientGroup")
    .classList.add("hidden");

  document.querySelector("#visibility").value = "public";

  setTheme("paper");
  renderCanvas();
}



document.querySelector("#wardrobeSearch")
  .addEventListener("input", renderWardrobe);


// Category tabs

document.querySelector("#categoryTabs")
  .addEventListener("click", event => {

    const button = event.target.closest("[data-category]");

    if (!button) return;

    selectedCategory = button.dataset.category;

    document.querySelectorAll(".category-tab")
      .forEach(tab => {
        tab.classList.toggle("active", tab === button);
      });

    renderWardrobe();
  });


// Wardrobe cards and delete buttons

wardrobeGrid.addEventListener("click", event => {

  const deleteButton = event.target.closest(
    "[data-delete-wardrobe]"
  );

  if (deleteButton) {
    event.stopPropagation();

    deleteWardrobeItem(
      deleteButton.dataset.deleteWardrobe
    );

    return;
  }

  const card = event.target.closest("[data-add-item]");

  if (card) {
    addItemToCanvas(card.dataset.addItem);
  }
});


// Keyboard support for wardrobe cards

wardrobeGrid.addEventListener("keydown", event => {

  const card = event.target.closest("[data-add-item]");

  if (
    card &&
    (event.key === "Enter" || event.key === " ")
  ) {
    event.preventDefault();

    addItemToCanvas(card.dataset.addItem);
  }
});


// Add item button

document.querySelector("#addItemButton")
  .addEventListener("click", startUpload);


// Image upload

imageUpload.addEventListener("change", event => {
  handleImageUpload(event.target.files[0]);
});


// Outfit name and description

document.querySelector("#outfitName")
  .addEventListener("input", renderCanvas);

document.querySelector("#outfitDescription")
  .addEventListener("input", renderCanvas);


// Theme options

document.querySelector("#themeOptions")
  .addEventListener("click", event => {

    const button = event.target.closest("[data-theme]");

    if (button) {
      setTheme(button.dataset.theme);
    }
  });


// Audience options

document.querySelectorAll('input[name="audience"]')
  .forEach(input => {

    input.addEventListener("change", () => {

      document.querySelector("#recipientGroup")
        .classList.toggle(
          "hidden",
          input.value !== "someone" || !input.checked
        );

    });
  });


// Save outfit

document.querySelector("#saveButton")
  .addEventListener("click", () => {
    saveOutfit(false);
  });


// Publish outfit

document.querySelector("#publishButton")
  .addEventListener("click", () => {
    saveOutfit(true);
  });


// New design

document.querySelector("#newDesignButton")
  .addEventListener("click", resetDesign);


// Clear canvas

document.querySelector("#clearCanvasButton")
  .addEventListener("click", clearCanvas);


// Undo last added piece

document.querySelector("#undoButton")
  .addEventListener("click", () => {

    if (canvasItems.length) {
      removeCanvasItem(
        canvasItems[canvasItems.length - 1].canvasId
      );
    }
  });


// Remove selected piece

document.querySelector("#removeSelectedButton")
  .addEventListener("click", () => {

    if (selectedCanvasItemId) {
      removeCanvasItem(selectedCanvasItemId);
    } else {
      showToast("Select a piece on the canvas first.");
    }
  });


// Canvas item click events

canvasItemsEl.addEventListener("click", event => {

  const removeButton = event.target.closest(
    "[data-remove-piece]"
  );

  if (removeButton) {
    removeCanvasItem(
      removeButton.dataset.removePiece
    );

    return;
  }

  const piece = event.target.closest(".canvas-item");

  if (piece) {
    selectedCanvasItemId = piece.dataset.canvasId;

    renderCanvas();
  }
});


// Saved outfits: Open and Delete

document.querySelector("#savedOutfitsGrid")
  .addEventListener("click", event => {

    const deleteButton = event.target.closest(
      "[data-delete-outfit]"
    );

    if (deleteButton) {
      deleteOutfit(
        deleteButton.dataset.deleteOutfit
      );

      return;
    }

    const openButton = event.target.closest(
      "[data-load-outfit]"
    );

    if (openButton) {
      loadOutfit(openButton.dataset.loadOutfit);
    }
  });


// Help button

document.querySelector("#helpButton")
  .addEventListener("click", () => {
    document.querySelector("#helpModal")
      .classList.remove("hidden");
  });


// Help modal close

document.querySelector("#helpModal")
  .addEventListener("click", event => {

    if (
      event.target === document.querySelector("#helpModal") ||
      event.target.closest("[data-close-modal]")
    ) {
      document.querySelector("#helpModal")
        .classList.add("hidden");
    }
  });


// Current date

document.querySelector("#canvasDate").textContent =
  new Intl.DateTimeFormat("en", {
    month: "short",
    year: "numeric"
  }).format(new Date());


/* =====================================
   INITIALIZE PAGE
===================================== */

enableCanvasDragging();

renderWardrobe();
renderCanvas();
renderSavedOutfits();


/* =====================================
   SYNC WITH OTHER PROJECT PAGES
===================================== */

// Other pages can update wardrobeItems and dispatch:
// window.dispatchEvent(new Event("atelier:wardrobe-updated"));

window.addEventListener("atelier:wardrobe-updated", () => {

  wardrobe = readStorage(
    STORAGE_KEYS.wardrobe,
    demoWardrobe
  ) || demoWardrobe;

  renderWardrobe();
});


// Listen for changes made in another browser tab

window.addEventListener("storage", event => {

  if (event.key === STORAGE_KEYS.wardrobe) {

    wardrobe = readStorage(
      STORAGE_KEYS.wardrobe,
      demoWardrobe
    ) || demoWardrobe;

    renderWardrobe();
  }
});
