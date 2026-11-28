const KEYS = {
  posts: "communityPosts",
  savedOutfits: "savedOutfits",
  likes: "atelierCommunityLikes",
  saves: "atelierCommunitySaves"
};

const demoPosts = [
  {
    postId: "sample-casual-01", title: "Soft neutrals for slow days",
    description: "A relaxed mix of warm layers and everyday basics. Simple pieces, effortlessly put together.",
    creator: "Mariam A.", creatorInitial: "M", category: "Casual", likes: 128, comments: [
      { author: "Nour", text: "Love the neutral palette!" },
      { author: "Salma", text: "Such an easy everyday look." }
    ], publishedAt: "2026-11-12T10:30:00.000Z",
    image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85"
  },
  {
    postId: "sample-formal-02", title: "A timeless tailored moment",
    description: "Clean lines, beautiful structure, and a little confidence in every detail.",
    creator: "Laila H.", creatorInitial: "L", category: "Formal", likes: 96, comments: [
      { author: "Mariam", text: "The blazer makes the whole look." }
    ], publishedAt: "2026-11-11T15:00:00.000Z",
    image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=85"
  },
  {
    postId: "sample-modest-03", title: "Elegant layers",
    description: "Modest styling with soft proportions and thoughtful details.",
    creator: "Hana M.", creatorInitial: "H", category: "Modest", likes: 214, comments: [],
    publishedAt: "2026-11-10T12:00:00.000Z",
    image: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=85"
  },
  {
    postId: "sample-accessories-04", title: "Details make the outfit",
    description: "A few carefully chosen accessories can completely change the mood.",
    creator: "Farida K.", creatorInitial: "F", category: "Accessories", likes: 78, comments: [],
    publishedAt: "2026-11-09T09:15:00.000Z",
    image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=85"
  },
  {
    postId: "sample-casual-05", title: "Weekend denim",
    description: "Denim, relaxed shapes, and a look that works from morning to sunset.",
    creator: "Nadine S.", creatorInitial: "N", category: "Casual", likes: 164, comments: [],
    publishedAt: "2026-11-08T11:00:00.000Z",
    image: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=85"
  },
  {
    postId: "sample-formal-06", title: "The occasion edit",
    description: "A polished outfit idea for days when you want something special.",
    creator: "Jana R.", creatorInitial: "J", category: "Formal", likes: 105, comments: [],
    publishedAt: "2026-11-07T14:00:00.000Z",
    image: "https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=900&q=85"
  }
];

let communityPosts = readJSON(KEYS.posts, []);
let likedPosts = readJSON(KEYS.likes, []);
let savedPosts = readJSON(KEYS.saves, []);
let activeFilter = "All";
let searchText = "";
let sortMode = "recent";
let visibleCount = 8;
let activeCommentPostId = null;
let toastTimer = null;

const feedGrid = document.querySelector("#feedGrid");
const feedEmpty = document.querySelector("#feedEmpty");
const toast = document.querySelector("#toast");

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    console.warn("Could not read localStorage key:", key, error);
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    showToast("Your browser storage is full. Try removing a large uploaded image.");
    console.error(error);
    return false;
  }
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

function postId(post) {
  return String(post.postId || post.id || "");
}

function getAllPosts() {
  // Demo posts are shown only when the creator has not published anything yet.
  // They are never inserted into the shared communityPosts array.
  const realPosts = Array.isArray(communityPosts)
    ? communityPosts.filter(post => post.visibility !== "private")
    : [];
  return realPosts.length ? realPosts : demoPosts;
}

function getPostDate(post) {
  const dateValue = post.publishedAt || post.createdAt;
  if (!dateValue) return new Date(0);
  const date = new Date(dateValue);
  return Number.isNaN(date.getTime()) ? new Date(0) : date;
}

function formatDate(post) {
  const date = getPostDate(post);
  if (date.getTime() === 0) return "Recently shared";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date);
}

function getPostCategory(post) {
  if (post.category) return post.category;
  const items = Array.isArray(post.items) ? post.items : [];
  const categories = items.map(item => item.category || "");
  if (categories.includes("Accessories")) return "Accessories";
  if (post.styleCategory) return post.styleCategory;
  return "Outfit";
}

function getPostImages(post) {
  if (post.image) return [post.image];
  if (post.coverImage) return [post.coverImage];
  const items = Array.isArray(post.items) ? post.items : [];
  return items.filter(item => item.image).slice(0, 2).map(item => item.image);
}

function imageMarkup(post) {
  const images = getPostImages(post);
  if (!images.length) {
    return `<img src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85" alt="Fashion outfit inspiration">`;
  }
  if (images.length > 1) {
    return `<div class="multi-image">${images.map((src, index) =>
      `<img src="${escapeHTML(src)}" alt="${escapeHTML(post.title || "Outfit")} item ${index + 1}" loading="lazy">`
    ).join("")}</div>`;
  }
  return `<img src="${escapeHTML(images[0])}" alt="${escapeHTML(post.title || "Fashion outfit")}" loading="lazy">`;
}

function creatorName(post) {
  return post.creator || post.author || post.username || (post.audience === "someone" ? `Styled for ${post.recipient || "someone"}` : "Atelier member");
}

function matchesPost(post) {
  const category = getPostCategory(post);
  const searchable = [
    post.title, post.description, creatorName(post), category,
    ...(post.items || []).map(item => `${item.name || ""} ${item.category || ""}`)
  ].join(" ").toLowerCase();

  const matchesSearch = searchable.includes(searchText);
  const matchesCategory = activeFilter === "All" ||
    (activeFilter === "Saved" ? savedPosts.includes(postId(post)) : category.toLowerCase() === activeFilter.toLowerCase());

  return matchesSearch && matchesCategory;
}

function renderFeed() {
  let posts = getAllPosts().filter(matchesPost);

  posts.sort((a, b) => sortMode === "popular"
    ? Number(b.likes || 0) - Number(a.likes || 0)
    : getPostDate(b) - getPostDate(a));

  const shown = posts.slice(0, visibleCount);
  feedGrid.innerHTML = shown.map(renderPostCard).join("");
  feedEmpty.classList.toggle("hidden", posts.length > 0);
  feedGrid.classList.toggle("hidden", posts.length === 0);
  document.querySelector("#loadMoreButton").classList.toggle("hidden", posts.length <= visibleCount);
}

function renderPostCard(post) {
  const id = postId(post);
  const liked = likedPosts.includes(id);
  const saved = savedPosts.includes(id);
  const likes = Math.max(0, Number(post.likes || 0) + (liked && !post.likedByCurrentUser ? 1 : 0));
  const comments = Array.isArray(post.comments) ? post.comments.length : 0;

  return `
    <article class="post-card" data-post-card="${escapeHTML(id)}">
      <div class="post-image-wrap">
        ${imageMarkup(post)}
        <span class="post-category">${escapeHTML(getPostCategory(post))}</span>
      </div>
      <div class="post-info">
        <h3 class="post-title">${escapeHTML(post.title || "Untitled outfit")}</h3>
        <p class="post-description">${escapeHTML(post.description || "A style idea shared with the Atelier community.")}</p>
        <div class="post-author">
          <span class="author-avatar">${escapeHTML((creatorName(post).trim()[0] || "A").toUpperCase())}</span>
          <span><span class="author-name">${escapeHTML(creatorName(post))}</span><span class="post-date">${formatDate(post)}</span></span>
        </div>
        <div class="post-actions">
          <button class="action-button ${liked ? "active" : ""}" data-like="${escapeHTML(id)}" aria-pressed="${liked}">
            <span class="action-icon">${liked ? "♥" : "♡"}</span> Like
          </button>
          <button class="action-button" data-comment="${escapeHTML(id)}">
            <span class="action-icon">▢</span> ${comments}
          </button>
          <span class="action-spacer"></span>
          <span class="post-likes">${likes} likes</span>
          <button class="action-button ${saved ? "save-active" : ""}" data-save="${escapeHTML(id)}" aria-label="${saved ? "Unsave" : "Save"} outfit" aria-pressed="${saved}">
            <span class="action-icon">${saved ? "▣" : "▢"}</span>
          </button>
        </div>
      </div>
    </article>
  `;
}

function toggleLike(id) {
  const index = likedPosts.indexOf(id);
  if (index >= 0) {
    likedPosts.splice(index, 1);
  } else {
    likedPosts.push(id);
  }
  writeJSON(KEYS.likes, likedPosts);
  renderFeed();
}

function toggleSave(id) {
  const index = savedPosts.indexOf(id);
  if (index >= 0) {
    savedPosts.splice(index, 1);
    showToast("Removed from your saved inspiration.");
  } else {
    savedPosts.push(id);
    showToast("Saved to your inspiration collection.");
  }
  writeJSON(KEYS.saves, savedPosts);
  renderFeed();
}

function updateSharedPost(id, updater) {
  const index = communityPosts.findIndex(post => postId(post) === id);
  if (index < 0) return false;
  communityPosts[index] = updater({ ...communityPosts[index] });
  return writeJSON(KEYS.posts, communityPosts);
}

function openComments(id) {
  activeCommentPostId = id;
  const post = getAllPosts().find(item => postId(item) === id);
  if (!post) return;
  document.querySelector("#commentsTitle").textContent = `Comments on ${post.title || "this look"}`;
  renderComments(post);
  document.querySelector("#commentsModal").classList.remove("hidden");
  document.querySelector("#commentInput").focus();
}

function renderComments(post) {
  const comments = Array.isArray(post.comments) ? post.comments : [];
  const list = document.querySelector("#commentsList");
  if (!comments.length) {
    list.innerHTML = `<p class="no-comments">No comments yet. Be the first to share a kind thought.</p>`;
    return;
  }
  list.innerHTML = comments.map(comment => `
    <div class="comment">
      <strong>${escapeHTML(comment.author || "Atelier member")}</strong>
      <p>${escapeHTML(comment.text || "")}</p>
    </div>
  `).join("");
}

function addComment(text) {
  const post = communityPosts.find(item => postId(item) === activeCommentPostId);
  if (!post) {
    showToast("Comments on sample inspiration are only a preview in this demo.");
    return false;
  }
  if (!Array.isArray(post.comments)) post.comments = [];
  post.comments.push({ author: "You", text, createdAt: new Date().toISOString() });
  if (!writeJSON(KEYS.posts, communityPosts)) return false;
  renderComments(post);
  renderFeed();
  showToast("Your comment was added.");
  return true;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

function setFilter(filter) {
  activeFilter = filter;
  document.querySelectorAll(".filter-chip").forEach(button => {
    button.classList.toggle("active", button.dataset.filter === filter);
  });
  visibleCount = 8;
  renderFeed();
}

// Feed actions (event delegation)
feedGrid.addEventListener("click", event => {
  const likeButton = event.target.closest("[data-like]");
  const saveButton = event.target.closest("[data-save]");
  const commentButton = event.target.closest("[data-comment]");
  if (likeButton) toggleLike(likeButton.dataset.like);
  else if (saveButton) toggleSave(saveButton.dataset.save);
  else if (commentButton) openComments(commentButton.dataset.comment);
});

document.querySelector("#feedFilters").addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (button) setFilter(button.dataset.filter);
});

document.querySelector("#categoryGrid").addEventListener("click", event => {
  const card = event.target.closest("[data-filter]");
  if (card) {
    setFilter(card.dataset.filter);
    document.querySelector("#community").scrollIntoView({ behavior: "smooth" });
  }
});

document.querySelector("#showAllCategories").addEventListener("click", () => {
  setFilter("All");
  document.querySelector("#community").scrollIntoView({ behavior: "smooth" });
});

document.querySelector("#feedSearch").addEventListener("input", event => {
  searchText = event.target.value.trim().toLowerCase();
  visibleCount = 8;
  renderFeed();
});

document.querySelector("#sortSelect").addEventListener("change", event => {
  sortMode = event.target.value;
  renderFeed();
});

document.querySelector("#loadMoreButton").addEventListener("click", () => {
  visibleCount += 8;
  renderFeed();
});

document.querySelector("#resetFeed").addEventListener("click", () => {
  searchText = "";
  document.querySelector("#feedSearch").value = "";
  setFilter("All");
});

document.querySelector("#closeComments").addEventListener("click", () => {
  document.querySelector("#commentsModal").classList.add("hidden");
});
document.querySelector("#commentsModal").addEventListener("click", event => {
  if (event.target.id === "commentsModal") event.currentTarget.classList.add("hidden");
});

document.querySelector("#commentForm").addEventListener("submit", event => {
  event.preventDefault();
  const input = document.querySelector("#commentInput");
  const text = input.value.trim();
  if (!text) return;
  if (addComment(text)) input.value = "";
});

// Refresh the feed when Outfit Creator publishes a design in this tab,
// or when another page/tab updates localStorage.
window.addEventListener("atelier:outfit-published", () => {
  communityPosts = readJSON(KEYS.posts, []);
  renderFeed();
});
window.addEventListener("storage", event => {
  if ([KEYS.posts, KEYS.likes, KEYS.saves].includes(event.key)) {
    communityPosts = readJSON(KEYS.posts, []);
    likedPosts = readJSON(KEYS.likes, []);
    savedPosts = readJSON(KEYS.saves, []);
    renderFeed();
  }
});

renderFeed();
