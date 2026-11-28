const LISTINGS_KEY = "atelierSwapListings";
const REQUESTS_KEY = "atelierSwapRequests";
const FAV_KEY = "atelierSwapFavourites";
const starterListings = [
  { id: "swap-01", name: "The soft-knit cardigan", category: "Clothing", size: "M", condition: "New with tags", color: "Oatmeal", wanted: "A linen shirt, a light jacket, or open to offers", contact: "@layla.edit", note: "A lovely soft knit in a warm neutral shade. Brand-new and ready for its next wardrobe.", image: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=900&q=85", createdAt: Date.now() - 600000, purchaseAt: Date.now() - 3 * 60 * 60 * 1000, verificationStatus: "approved", receiptData: "sample-receipt", owner: "Layla" },
  { id: "swap-02", name: "Everyday leather shoulder bag", category: "Bags", size: "One size", condition: "New with tags", color: "Chocolate", wanted: "A small crossbody bag or a statement accessory", contact: "@mona.style", note: "Classic shape with plenty of life left in it.", image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85", createdAt: Date.now() - 500000, purchaseAt: Date.now() - 4 * 60 * 60 * 1000, verificationStatus: "approved", receiptData: "sample-receipt", owner: "Mona" },
  { id: "swap-03", name: "Gold layered necklace", category: "Accessories", size: "One size", condition: "New with tags", color: "Gold", wanted: "Silver jewellery or delicate earrings", contact: "@nour.details", note: "Minimal layered necklace, perfect for everyday styling.", image: "https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=900&q=85", createdAt: Date.now() - 400000, purchaseAt: Date.now() - 5 * 60 * 60 * 1000, verificationStatus: "approved", receiptData: "sample-receipt", owner: "Nour" },
  { id: "swap-04", name: "Relaxed blue denim", category: "Clothing", size: "L", condition: "New with tags", color: "Blue", wanted: "A neutral top, a bag, or open to offers", contact: "@dailylooks", note: "Relaxed fit denim jeans. Comfortable and easy to style.", image: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=900&q=85", createdAt: Date.now() - 300000, purchaseAt: Date.now() - 6 * 60 * 60 * 1000, verificationStatus: "approved", receiptData: "sample-receipt", owner: "Sara" },
  { id: "swap-05", name: "Minimal white sneakers", category: "Shoes", size: "39", condition: "New with tags", color: "White", wanted: "Flats, loafers, or another everyday shoe", contact: "@wardrobejoy", note: "Clean, minimal sneakers with light signs of wear.", image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85", createdAt: Date.now() - 200000, purchaseAt: Date.now() - 7 * 60 * 60 * 1000, verificationStatus: "approved", receiptData: "sample-receipt", owner: "Hana" },
  { id: "swap-06", name: "Printed silk-look scarf", category: "Accessories", size: "One size", condition: "New with tags", color: "Rose & cream", wanted: "A bag charm, belt, or another scarf", contact: "@softdetails", note: "A soft statement scarf that adds a little color to any outfit.", image: "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=900&q=85", createdAt: Date.now() - 100000, purchaseAt: Date.now() - 8 * 60 * 60 * 1000, verificationStatus: "approved", receiptData: "sample-receipt", owner: "Farah" }
];
const $ = s => document.querySelector(s);
const grid = $("#listingGrid"), empty = $("#emptyState");
let listings = read(LISTINGS_KEY, null) || starterListings;
let favourites = new Set(read(FAV_KEY, []) || []);
let savedOnly = false, photoData = "", receiptData = "";
let activeDetail = null, toastTimer;
function read(key, fallback) { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback } catch { return fallback } }
function persist() { try { localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings)); localStorage.setItem(FAV_KEY, JSON.stringify([...favourites])); $("#savedIndicator").textContent = "● All changes saved locally" } catch { $("#savedIndicator").textContent = "Storage limit reached"; showToast("Storage is full. Try a smaller photo.") } }
function esc(value = "") { return String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])) }
function showToast(message) { const t = $("#toast"); t.textContent = message; t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2600) }
function closeModals() { document.querySelectorAll(".modal-backdrop").forEach(m => m.classList.add("hidden")) }
function openModal(id) { closeModals(); $(id).classList.remove("hidden") }
function isWithinLast24Hours(timestamp) {
  const purchasedAt = Number(timestamp);
  const age = Date.now() - purchasedAt;
  return Number.isFinite(purchasedAt) && age >= 0 && age <= 24 * 60 * 60 * 1000;
}
function isEligibleForSwap(item) {
  return isWithinLast24Hours(item.purchaseAt) && item.verificationStatus === "approved" && Boolean(item.receiptData);
}
function filteredListings() {
  const q = $("#searchInput").value.trim().toLowerCase(), cat = $("#categoryFilter").value, size = $("#sizeFilter").value, cond = $("#conditionFilter").value, sort = $("#sortFilter").value;
  let arr = listings.filter(x => isEligibleForSwap(x) && (!savedOnly || favourites.has(x.id)) && (cat === "All" || x.category === cat) && (size === "All" || x.size === size) && (cond === "All" || x.condition === cond) && (`${x.name} ${x.category} ${x.color || ""} ${x.note || ""} ${x.wanted || ""}`).toLowerCase().includes(q));
  if (sort === "name") arr.sort((a, b) => a.name.localeCompare(b.name)); else if (sort === "favorites") arr.sort((a, b) => (favourites.has(b.id) - favourites.has(a.id)) || b.createdAt - a.createdAt); else arr.sort((a, b) => b.createdAt - a.createdAt);
  return arr;
}
function render() {
  const arr = filteredListings(); $("#resultCount").textContent = `(${arr.length})`; $("#statItems").textContent = listings.filter(isEligibleForSwap).length; $("#statSaved").textContent = favourites.size; $("#savedOnlyCount").textContent = favourites.size;
  grid.innerHTML = arr.map(x => `<article class="listing-card" data-id="${esc(x.id)}">
 <div class="product-image" data-detail="${esc(x.id)}">${x.image ? `<img src="${esc(x.image)}" alt="${esc(x.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.classList.remove('hidden')">` : ''}<div class="image-fallback ${x.image ? 'hidden' : ''}">✧</div>
 <button class="favorite-btn ${favourites.has(x.id) ? 'active' : ''}" data-fav="${esc(x.id)}" aria-label="${favourites.has(x.id) ? 'Remove from' : 'Add to'} saved items">${favourites.has(x.id) ? '♥' : '♡'}</button><span class="owner-badge">♡ ${esc(x.owner || 'Community member')}</span></div>
 <div class="card-body"><div class="card-meta"><span class="tag">${esc(x.category)}</span><span class="condition">${esc(x.condition)}</span></div><h3>${esc(x.name)}</h3><p class="card-description">${esc(x.color || 'A lovely new find')} · Wants: ${esc(x.wanted || 'Open to offers')}</p><div class="card-bottom"><span class="size-label">Size: ${esc(x.size || 'One size')}</span><button class="details-btn" data-detail="${esc(x.id)}">View details ↗</button></div></div></article>`).join("");
  empty.classList.toggle("hidden", arr.length !== 0); grid.classList.toggle("hidden", arr.length === 0);
}
function openDetails(id) {
  const x = listings.find(i => i.id === id); if (!x) return; activeDetail = id;
  $("#detailContent").innerHTML = `<div class="detail-layout"><div>${x.image ? `<img class="detail-image" src="${esc(x.image)}" alt="${esc(x.name)}" onerror="this.style.display='none'">` : `<div class="detail-image image-fallback">✧</div>`}</div><div class="detail-info"><span class="tag">${esc(x.category)}</span><h2 id="detailTitle">${esc(x.name)}</h2><p>${esc(x.note || 'A brand-new piece ready for its next chapter.')}</p><div class="detail-specs"><div><small>SIZE</small><strong>${esc(x.size || 'One size')}</strong></div><div><small>CONDITION</small><strong>${esc(x.condition)}</strong></div><div><small>PURCHASED</small><strong>${new Date(x.purchaseAt).toLocaleDateString()}</strong></div><div><small>COLOR</small><strong>${esc(x.color || 'Not specified')}</strong></div><div><small>LISTED BY</small><strong>${esc(x.owner || 'Community')}</strong></div></div><p class="detail-wanted"><b>Hoping to swap for</b><br>${esc(x.wanted || 'Open to offers')}</p><p>Contact: <b>${esc(x.contact)}</b></p><div class="detail-actions"><button class="button button-dark" data-offer="${esc(x.id)}">Make an offer ↗</button><button class="button button-outline" data-detail-fav="${esc(x.id)}">${favourites.has(x.id) ? '♥ Saved' : '♡ Save item'}</button>${x.mine ? `<button class="button button-outline" data-delete="${esc(x.id)}">Remove listing</button>` : ''}</div></div></div>`;
  openModal("#detailModal");
}
function openOffer(id) { const x = listings.find(i => i.id === id); if (!x) return; $("#offerListingId").value = id; $("#offerFor").textContent = `Your offer for “${x.name}”`; closeModals(); $("#offerModal").classList.remove("hidden") }
function setCategory(cat) { $("#categoryFilter").value = cat; document.querySelectorAll(".chip").forEach(b => b.classList.toggle("active", b.dataset.category === cat)); render() }
$("#openAdd").addEventListener("click", () => { photoData = ""; receiptData = ""; $("#receiptStatus").textContent = "No invoice attached"; $("#listingForm").reset(); $("#photoPreview").classList.add("hidden"); $("#uploadPrompt").classList.remove("hidden"); openModal("#listingModal") });
$("#emptyAdd").addEventListener("click", () => $("#openAdd").click());
$("#browseButton").addEventListener("click", () => $("#collection").scrollIntoView({ behavior: "smooth" }));
$("#helpButton").addEventListener("click", () => openModal("#helpModal"));
$("#savedOnly").addEventListener("click", () => { savedOnly = !savedOnly; $("#savedOnly").classList.toggle("selected", savedOnly); $("#savedOnly").innerHTML = `${savedOnly ? '♥' : '♡'} ${savedOnly ? 'Showing saved' : 'Saved items'} <span id="savedOnlyCount">${favourites.size}</span>`; render() });
["searchInput", "categoryFilter", "sizeFilter", "conditionFilter", "sortFilter"].forEach(id => $("#" + id).addEventListener(id === "searchInput" ? "input" : "change", () => { if (id === "categoryFilter") document.querySelectorAll(".chip").forEach(b => b.classList.toggle("active", b.dataset.category === $("#categoryFilter").value)); render() }));
$("#categoryChips").addEventListener("click", e => { const b = e.target.closest("[data-category]"); if (b) setCategory(b.dataset.category) });
grid.addEventListener("click", e => {
  const fav = e.target.closest("[data-fav]"); if (fav) { const id = fav.dataset.fav; favourites.has(id) ? favourites.delete(id) : favourites.add(id); persist(); render(); return }
  const detail = e.target.closest("[data-detail]"); if (detail) openDetails(detail.dataset.detail);
});
document.addEventListener("click", e => {
  const close = e.target.closest("[data-close]"); if (close) closeModals();
  const offer = e.target.closest("[data-offer]"); if (offer) openOffer(offer.dataset.offer);
  const fav = e.target.closest("[data-detail-fav]"); if (fav) { const id = fav.dataset.detailFav; favourites.has(id) ? favourites.delete(id) : favourites.add(id); persist(); openDetails(id); render() }
  const del = e.target.closest("[data-delete]"); if (del) { const id = del.dataset.delete; listings = listings.filter(x => x.id !== id); favourites.delete(id); persist(); closeModals(); render(); showToast("Your listing has been removed.") }
});
document.querySelectorAll(".modal-backdrop").forEach(m => m.addEventListener("click", e => { if (e.target === m) closeModals() }));
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModals() });
$("#photoInput").addEventListener("change", e => { const file = e.target.files[0]; if (!file) return; if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { showToast("Please choose a JPG, PNG or WEBP image."); e.target.value = ""; return } if (file.size > 2 * 1024 * 1024) { showToast("Image is larger than 2 MB. Please choose a smaller photo."); e.target.value = ""; return } const reader = new FileReader(); reader.onload = () => { photoData = reader.result; $("#photoPreview").src = photoData; $("#photoPreview").classList.remove("hidden"); $("#uploadPrompt").classList.add("hidden") }; reader.readAsDataURL(file) });
$("#receiptInput").addEventListener("change", e => {
  const file = e.target.files[0]; if (!file) return;
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) && file.type !== "application/pdf") { showToast("Upload an invoice image or PDF."); e.target.value = ""; return }
  if (file.size > 2 * 1024 * 1024) { showToast("Invoice file must be smaller than 2 MB."); e.target.value = ""; return }
  const reader = new FileReader();
  reader.onload = () => { receiptData = reader.result; $("#receiptStatus").textContent = `Invoice attached: ${file.name}` };
  reader.readAsDataURL(file);
});
$("#listingForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#itemName").value.trim(), wanted = $("#itemWanted").value.trim(), contact = $("#itemContact").value.trim();
  const purchaseAt = new Date($("#purchaseDate").value).getTime();
  if (!name || !wanted || !contact) return;
  if (!Number.isFinite(purchaseAt)) { showToast("Enter the purchase date and time."); return }
  if (!photoData) { showToast("Add a photo of the new item before submitting."); return }
  if (!isWithinLast24Hours(purchaseAt)) { showToast("This item must have been purchased within the last 24 hours."); return }
  if (!receiptData) { showToast("Attach the purchase invoice before submitting."); return }
  const item = { id: "mine-" + Date.now(), name, category: $("#itemCategory").value, size: $("#itemSize").value, condition: "New with tags", color: $("#itemColor").value.trim(), wanted, contact, note: $("#itemNote").value.trim(), image: photoData, receiptData, purchaseAt, verificationStatus: "pending", createdAt: Date.now(), owner: "You", mine: true };
  listings.unshift(item); persist(); render(); renderReviewQueue(); closeModals(); e.target.reset(); photoData = ""; receiptData = "";
  showToast("Submitted for invoice review. It will appear after approval.");
  $("#collection").scrollIntoView({ behavior: "smooth" });
});
$("#offerForm").addEventListener("submit", e => { e.preventDefault(); const req = { id: "request-" + Date.now(), listingId: $("#offerListingId").value, offeredItem: $("#offerItem").value.trim(), message: $("#offerMessage").value.trim(), contact: $("#offerContact").value.trim(), createdAt: new Date().toISOString() }; const requests = read(REQUESTS_KEY, []) || []; requests.unshift(req); try { localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests)) } catch { } e.target.reset(); closeModals(); showToast("Swap request saved in this browser. No message was sent externally.") });
function renderReviewQueue() {
  const pending = listings.filter(x => x.mine && x.verificationStatus === "pending");
  const host = $("#reviewQueue"); if (!host) return;
  host.innerHTML = pending.length ? pending.map(x => `<article class="review-row">
 <div><strong>${esc(x.name)}</strong><small>Purchased ${new Date(x.purchaseAt).toLocaleString()}</small><small>Invoice attached</small><a class="receipt-link" href="${esc(x.receiptData)}" target="_blank" rel="noopener">View invoice</a></div>
 <div class="review-actions"><button class="button button-outline" data-review-reject="${esc(x.id)}">Reject</button><button class="button button-dark" data-review-approve="${esc(x.id)}">Approve</button></div>
 </article>`).join("") : '<p class="empty-review">No invoices are waiting for review.</p>';
}
$("#reviewButton").addEventListener("click", () => { renderReviewQueue(); openModal("#reviewModal") });
$("#reviewQueue").addEventListener("click", e => {
  const approve = e.target.closest("[data-review-approve]"), reject = e.target.closest("[data-review-reject]");
  if (!approve && !reject) return;
  const id = approve ? approve.dataset.reviewApprove : reject.dataset.reviewReject;
  const item = listings.find(x => x.id === id); if (!item) return;
  if (approve) {
    if (!isWithinLast24Hours(item.purchaseAt)) { item.verificationStatus = "expired"; showToast("This item is no longer within the 24-hour window."); }
    else { item.verificationStatus = "approved"; showToast("Invoice approved. The item is now available for swapping."); }
  } else { item.verificationStatus = "rejected"; showToast("Submission rejected."); }
  persist(); render(); renderReviewQueue();
});

render();
renderReviewQueue();
