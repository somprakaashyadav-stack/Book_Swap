const bookForm = document.getElementById("bookForm");
const titleInput = document.getElementById("title");
const authorInput = document.getElementById("author");
const yearInput = document.getElementById("year");
const ownerInput = document.getElementById("owner");
const descriptionInput = document.getElementById("description");
const generateBtn = document.getElementById("generateBtn");
const addBookBtn = document.getElementById("addBookBtn");
const searchInput = document.getElementById("searchInput");
const bookList = document.getElementById("bookList");
const bookCount = document.getElementById("bookCount");
const requestModal = document.getElementById("requestModal");
const insightModal = document.getElementById("insightModal");
const modalBookTitle = document.getElementById("modalBookTitle");
const contactForm = document.getElementById("contactForm");
const studentNameInput = document.getElementById("studentName");
const studentEmailInput = document.getElementById("studentEmail");
const messageInput = document.getElementById("message");
const autoFillBtn = document.getElementById("autoFillBtn");
const insightTitle = document.getElementById("insightTitle");
const insightContent = document.getElementById("insightContent");
const toastContainer = document.getElementById("toastContainer");
const loaderOverlay = document.getElementById("loaderOverlay");
const themeToggle = document.getElementById("themeToggle");
const emptyState = document.getElementById("emptyState");
const ownerEmailPrompt = document.getElementById("ownerEmailPrompt");
const ownerEmailInput = document.getElementById("ownerEmail");
const loadRequestsBtn = document.getElementById("loadRequestsBtn");
const refreshRequestsBtn = document.getElementById("refreshRequestsBtn");
const requestsList = document.getElementById("requestsList");
const emptyRequests = document.getElementById("emptyRequests");

const API_BASE = "/api";

const state = {
  books: JSON.parse(localStorage.getItem("bookswapBooks") || "[]"),
  activeBookId: null,
  ownerEmail: localStorage.getItem("bookswapOwnerEmail") || "",
};

function saveBooks() {
  localStorage.setItem("bookswapBooks", JSON.stringify(state.books));
}

function saveOwnerEmail(email) {
  state.ownerEmail = email;
  localStorage.setItem("bookswapOwnerEmail", email);
}

function updateBookCount() {
  bookCount.textContent = `${state.books.length} ${state.books.length === 1 ? "book" : "books"} listed`;
}

function createMetaPill(icon, label) {
  return `<span class="meta-pill"><span>${icon}</span>${label}</span>`;
}

function createBookCard(book) {
  const timeAgo = new Date(book.createdAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  const card = document.createElement("article");
  card.className = "book-card fade-up";
  card.dataset.id = book.id;
  card.innerHTML = `
    <div class="cover-block">${book.title.slice(0, 2).toUpperCase()}</div>
    <div>
      <h3>${book.title}</h3>
      <div class="book-meta">
        ${createMetaPill("✒️", book.author)}
        ${createMetaPill("📅", book.year)}
      </div>
      <div class="book-owner">
        ${createMetaPill("👤", book.owner)}
        ${createMetaPill("🕒", timeAgo)}
      </div>
      <p class="book-description">${book.description}</p>
    </div>
    <div class="card-bottom">
      <div class="card-actions">
        <button type="button" class="secondary-btn insight-btn" data-action="insight" data-id="${book.id}">AI Insight</button>
        <button type="button" class="primary-btn request-btn" data-action="request" data-id="${book.id}">Request Book</button>
      </div>
    </div>
  `;
  return card;
}

function showSkeletonCards(count = 3) {
  bookList.innerHTML = "";
  emptyState.classList.add("hidden");

  for (let i = 0; i < count; i += 1) {
    const skeleton = document.createElement("article");
    skeleton.className = "book-card";
    skeleton.innerHTML = `
      <div class="cover-block" style="background: rgba(255,255,255,0.08);"> </div>
      <div style="display:grid; gap:10px;">
        <div style="height:18px; width:70%; background: rgba(255,255,255,0.08); border-radius: 12px;"></div>
        <div style="height:14px; width:40%; background: rgba(255,255,255,0.08); border-radius: 12px;"></div>
        <div style="height:14px; width:50%; background: rgba(255,255,255,0.08); border-radius: 12px;"></div>
        <div style="height:100px; width:100%; background: rgba(255,255,255,0.08); border-radius: 18px;"></div>
      </div>
    `;
    bookList.appendChild(skeleton);
  }
}

function renderBookGrid() {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = state.books.filter((book) => {
    return [book.title, book.author, book.year, book.owner].some((value) =>
      String(value).toLowerCase().includes(query)
    );
  });

  bookList.innerHTML = "";

  if (!filtered.length) {
    emptyState.classList.remove("hidden");
    updateBookCount();
    return;
  }

  emptyState.classList.add("hidden");

  filtered.forEach((book) => {
    bookList.appendChild(createBookCard(book));
  });

  updateBookCount();
  observeRevealElements();
}

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(16px)";
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

function setLoader(active) {
  loaderOverlay.classList.toggle("hidden", !active);
}

function toggleButtonRipple(button) {
  button.classList.add("ripple");
  setTimeout(() => button.classList.remove("ripple"), 420);
}

async function requestBackend(endpoint, payload) {
  const response = await fetch(`${API_BASE}/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error || "An unexpected error occurred");
  }

  return data;
}

async function requestBackendGet(endpoint) {
  const response = await fetch(`${API_BASE}/${endpoint}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error || "An unexpected error occurred");
  }

  return data;
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.add("active");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove("active");
  modal.setAttribute("aria-hidden", "true");
}

async function generateDescription() {
  const title = titleInput.value.trim();
  if (!title) {
    showToast("Please enter the book title first.", "error");
    return;
  }

  toggleButtonRipple(generateBtn);
  setLoader(true);
  generateBtn.disabled = true;

  try {
    const { output } = await requestBackend("generate-description", { title });
    descriptionInput.value = output.summary || output.text || "";
    addBookBtn.disabled = false;
    showToast("Description generated successfully.");
  } catch (error) {
    console.error(error);
    showToast(error.message || "Failed to generate description.", "error");
  } finally {
    setLoader(false);
    generateBtn.disabled = false;
  }
}

function resetForm() {
  bookForm.reset();
  descriptionInput.value = "";
  addBookBtn.disabled = true;
}

bookForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (addBookBtn.disabled) return;

  const book = {
    id: crypto.randomUUID(),
    title: titleInput.value.trim(),
    author: authorInput.value.trim(),
    year: yearInput.value.trim(),
    owner: ownerInput.value.trim(),
    ownerEmail: state.ownerEmail,
    description: descriptionInput.value.trim(),
    createdAt: Date.now(),
  };

  state.books.unshift(book);
  saveBooks();
  renderBookGrid();
  resetForm();
  showToast("Book added successfully.");
});

searchInput.addEventListener("input", () => {
  renderBookGrid();
});

function getBookById(id) {
  return state.books.find((book) => book.id === id);
}

async function handleAction(event) {
  const button = event.target.closest("button");
  if (!button) return;
  const action = button.dataset.action;
  const bookId = button.dataset.id;
  if (!action || !bookId) return;

  switch (action) {
    case "insight":
      await showInsight(bookId);
      break;
    case "request":
      openRequestModal(bookId);
      break;
    default:
      break;
  }
}

async function showInsight(bookId) {
  const book = getBookById(bookId);
  if (!book) return;

  toggleButtonRipple(generateBtn);
  insightTitle.textContent = `Insight for "${book.title}"`;
  insightContent.innerHTML = "<p>Generating AI insight…</p>";
  openModal("insightModal");
  setLoader(true);

  try {
    const { output } = await requestBackend("generate-description", {
      title: book.title,
    });
    const themeItems = output.themes.map((item) => `<li>${item}</li>`).join("");

    insightContent.innerHTML = `
      <p><strong>Summary</strong></p>
      <p>${output.summary}</p>
      <p><strong>Why this book matters</strong></p>
      <p>It is ideal for students looking for practical insights and clear thematic structure.</p>
      <p><strong>Key themes</strong></p>
      <ul>${themeItems}</ul>
      <p><strong>Difficulty</strong> ${output.difficulty}</p>
      <p><strong>Ideal reader</strong> ${output.reader}</p>
    `;
  } catch (error) {
    insightContent.innerHTML = `<p class="error-message">${
      error.message || "Unable to load AI insight."
    }</p>`;
  } finally {
    setLoader(false);
  }
}

function openRequestModal(bookId) {
  const book = getBookById(bookId);
  if (!book) return;
  state.activeBookId = bookId;
  modalBookTitle.textContent = `Request "${book.title}" from ${book.owner}`;
  messageInput.value = `Hello ${book.owner},\n\nI hope you are well. I would love to borrow your copy of "${book.title}" for my studies. Please let me know if it is available.\n\nThank you!`;
  studentNameInput.value = "";
  studentEmailInput.value = "";
  openModal("requestModal");
}

async function autofillRequestMessage() {
  if (!state.activeBookId) return;
  const book = getBookById(state.activeBookId);
  if (!book) return;

  autoFillBtn.disabled = true;
  setLoader(true);
  try {
    const { text } = await requestBackend("generate-request-message", {
      title: book.title,
    });
    messageInput.value = text;
    showToast("Request message generated.");
  } catch (error) {
    showToast(error.message || "Failed to generate request text.", "error");
  } finally {
    setLoader(false);
    autoFillBtn.disabled = false;
  }
}

contactForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.activeBookId) return;

  const book = getBookById(state.activeBookId);
  if (!book) return;

  setLoader(true);

  try {
    await requestBackend("send-request", {
      bookId: book.id,
      bookTitle: book.title,
      ownerName: book.owner,
      ownerEmail: book.ownerEmail,
      requesterName: studentNameInput.value.trim(),
      requesterEmail: studentEmailInput.value.trim(),
      message: messageInput.value.trim(),
    });

    closeModal("requestModal");
    showToast("Request sent to the book owner!");
  } catch (error) {
    showToast(error.message || "Failed to send request.", "error");
  } finally {
    setLoader(false);
  }
});

async function loadRequests() {
  const email = ownerEmailInput.value.trim();
  if (!email) {
    showToast("Please enter your email address.", "error");
    return;
  }

  saveOwnerEmail(email);
  setLoader(true);

  try {
    const { requests } = await requestBackendGet(`requests/${encodeURIComponent(email)}`);

    if (!requests || requests.length === 0) {
      requestsList.classList.add("hidden");
      ownerEmailPrompt.classList.add("hidden");
      emptyRequests.classList.remove("hidden");
      showToast("No requests found.");
      return;
    }

    displayRequests(requests);
    ownerEmailPrompt.classList.add("hidden");
    emptyRequests.classList.add("hidden");
    requestsList.classList.remove("hidden");
    showToast(`Loaded ${requests.length} request(s).`);
  } catch (error) {
    showToast(error.message || "Failed to load requests.", "error");
  } finally {
    setLoader(false);
  }
}

function displayRequests(requests) {
  requestsList.innerHTML = "";

  requests.forEach((req) => {
    const createdDate = new Date(req.createdAt).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const statusClass = req.readAt ? "read" : "unread";
    const statusLabel = req.readAt ? "✓ Read" : "● New";

    const reqCard = document.createElement("div");
    reqCard.className = `request-card ${statusClass}`;
    reqCard.innerHTML = `
      <div class="request-header">
        <div>
          <h4>${req.bookTitle}</h4>
          <p class="request-from">From: <strong>${req.requesterName}</strong></p>
        </div>
        <span class="request-status">${statusLabel}</span>
      </div>
      <p class="request-message">"${req.message}"</p>
      <div class="request-footer">
        <p class="request-contact">
          📧 <a href="mailto:${req.requesterEmail}">${req.requesterEmail}</a>
        </p>
        <p class="request-date">${createdDate}</p>
      </div>
    `;

    requestsList.appendChild(reqCard);
  });
}

document.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-action]");
  if (actionButton) {
    handleAction(event);
    return;
  }

  const closeButton = event.target.closest("[data-close]");
  if (closeButton) {
    closeModal(closeButton.dataset.close);
  }
});

autoFillBtn.addEventListener("click", autofillRequestMessage);

loadRequestsBtn.addEventListener("click", loadRequests);

refreshRequestsBtn.addEventListener("click", () => {
  if (state.ownerEmail) {
    loadRequests();
  } else {
    showToast("Please enter your email first.", "error");
  }
});

ownerEmailInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") loadRequests();
});

themeToggle.addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem("bookswapTheme", isDark ? "dark" : "light");
  themeToggle.textContent = isDark ? "☀️" : "🌙";
});

function loadTheme() {
  const saved = localStorage.getItem("bookswapTheme") || "dark";
  const isDark = saved === "dark";
  document.body.classList.toggle("dark", isDark);
  themeToggle.textContent = isDark ? "☀️" : "🌙";
}

function observeRevealElements() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.18 }
  );

  document.querySelectorAll(".fade-up").forEach((element) => {
    observer.observe(element);
  });
}

function init() {
  loadTheme();
  updateBookCount();
  showSkeletonCards(3);
  setTimeout(renderBookGrid, 300);
  observeRevealElements();

  if (state.ownerEmail) {
    ownerEmailInput.value = state.ownerEmail;
    ownerEmailPrompt.classList.add("hidden");
  }
}

generateBtn.addEventListener("click", generateDescription);

init();
