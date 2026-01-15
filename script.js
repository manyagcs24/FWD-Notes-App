/* ======================================================
   AUTH + COMMON LOGIC
====================================================== */
(() => {
  const byId = (id) => document.getElementById(id);
  const showError = (el, txt) => { if (el) el.textContent = txt || ""; };

  /* SIGNUP */
  const signupForm = byId("signupForm");
  if (signupForm) {
    signupForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const email = signupForm.email.value.trim();
      const password = signupForm.password.value;
      const confirm = signupForm.confirmPassword.value;
      const err = byId("error");
      showError(err, "");

      if (!email.endsWith("@bmsce.ac.in"))
        return showError(err, "Use your official email");

      if (password.length < 6)
        return showError(err, "Password must be at least 6 characters");

      if (password !== confirm)
        return showError(err, "Passwords do not match");

      try {
        const res = await fetch("http://localhost:5000/api/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });

        if (res.ok) window.location.href = "index.html";
        else showError(err, "Signup failed");
      } catch (err) {
        console.error(err);
      }
    });
  }

  /* LOGIN */
  const loginForm = byId("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const email = loginForm.email.value.trim();
      const password = loginForm.password.value;

      if (!email.endsWith("@bmsce.ac.in")) return;

      try {
        const res = await fetch("http://localhost:5000/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });

        if (res.ok) {
          localStorage.setItem("userEmail", email);
          window.location.href = "index3.html";
        } else {
          alert("Invalid credentials");
        }
      } catch (err) {
        console.error(err);
      }
    });
  }
})();

/* ======================================================
   EXPLORE NOTES PAGE
====================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const notesList = document.getElementById("notesContainer");
  if (!notesList) return;

  /* LOGIN GUARD */
  const userEmail = localStorage.getItem("userEmail");
  if (!userEmail) {
    alert("Please log in again.");
    window.location.href = "index.html";
    return;
  }

  const username = userEmail.split("@")[0];

  /* NAVBAR USERNAME */
  const navbarUsername = document.getElementById("navbarUsername");
  if (navbarUsername) navbarUsername.textContent = username;

  /* SEARCH + SORT */
  const searchInput = document.getElementById("searchInput");
  const sortUpvotesBtn = document.getElementById("sortUpvotes");
  const sortDateBtn = document.getElementById("sortDate");

  /* MODAL ELEMENTS */
  const modalForm = document.querySelector(".modal-form");
  const newNoteToggle = document.getElementById("newNoteToggle");
  const modalTitle = document.getElementById("modalTitle");
  const submitBtn = document.getElementById("submitNoteBtn");
  const deleteBtn = document.getElementById("deleteNoteBtn");

  const noteTitle = document.getElementById("noteTitle");
  const noteContent = document.getElementById("noteContent");
  const noteTags = document.getElementById("noteTags");
  const noteDriveLink = document.getElementById("noteDriveLink");

  let cachedNotes = [];
  let currentSort = "upvotes";

  /* ---------------------------
     RENDER NOTES
  ---------------------------- */
  function renderNotes(notes) {
    notesList.innerHTML = "";

    notes.forEach(note => {
      notesList.innerHTML += `
        <article class="note-card">
          <div class="note-body">
            <h2 class="note-title">${note.title}</h2>
            <p class="note-text">${note.content}</p>

            <div class="note-tags">
              ${note.tags.map(t => `<span class="note-tag">${t}</span>`).join("")}
            </div>

            ${note.driveLink ? `<a href="${note.driveLink}" target="_blank" class="drive-link">⤴ View PDF</a>` : ""}
          </div>

          <div class="note-footer">
            <div class="footer-left">👤 ${note.author.split("@")[0]}</div>

            <div class="upvote-bar" data-id="${note._id}">
              👍 <span class="upvote-text">${note.upvotes} Upvotes</span>
            </div>

            <div class="footer-right">
              <span>${new Date(note.createdAt).toLocaleDateString()}</span>
              ${
                note.author === userEmail
                  ? `<button class="edit-btn" data-id="${note._id}">✏️ Edit</button>`
                  : ""
              }
            </div>
          </div>
        </article>
      `;
    });
  }

  /* ---------------------------
     SORT LOGIC
  ---------------------------- */
  function getSortedNotes(notes) {
    const sorted = [...notes];

    if (currentSort === "upvotes") {
      sorted.sort((a, b) => b.upvotes - a.upvotes);
    } else {
      sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return sorted;
  }

  /* ---------------------------
     FETCH NOTES
  ---------------------------- */
  async function fetchNotes() {
    try {
      const res = await fetch("http://localhost:5000/api/notes");
      const notes = await res.json();
      cachedNotes = notes;
      renderNotes(getSortedNotes(cachedNotes));
    } catch (err) {
      console.error("Fetch error:", err);
    }
  }

  fetchNotes();

  /* ---------------------------
     SEARCH
  ---------------------------- */
  searchInput.addEventListener("input", () => {
    const q = searchInput.value.toLowerCase().trim();

    if (!q) return renderNotes(getSortedNotes(cachedNotes));

    const filtered = cachedNotes.filter(n =>
      n.title.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q) ||
      n.tags.some(t => t.toLowerCase().includes(q))
    );

    renderNotes(getSortedNotes(filtered));
  });

  /* ---------------------------
     SORT BUTTONS
  ---------------------------- */
  sortUpvotesBtn.onclick = () => {
    currentSort = "upvotes";
    sortUpvotesBtn.classList.add("active");
    sortDateBtn.classList.remove("active");
    renderNotes(getSortedNotes(cachedNotes));
  };

  sortDateBtn.onclick = () => {
    currentSort = "date";
    sortDateBtn.classList.add("active");
    sortUpvotesBtn.classList.remove("active");
    renderNotes(getSortedNotes(cachedNotes));
  };

/* =========================
   CREATE / UPDATE NOTE
========================= */
modalForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const title = noteTitle.value.trim();
  const content = noteContent.value.trim();
  const tags = noteTags.value
    .split(",")
    .map(t => t.trim())
    .filter(Boolean);
  const driveLink = noteDriveLink.value.trim();

  const userEmail = localStorage.getItem("userEmail");

  // 🔐 Session guard
  if (!userEmail) {
    alert("Session expired. Please log in again.");
    window.location.href = "index.html";
    return;
  }

  if (!title || !content) {
    alert("Title and content are required");
    return;
  }

  const editingId = modalForm.dataset.editing;
  const url = editingId
    ? `http://localhost:5000/api/notes/${editingId}`
    : "http://localhost:5000/api/notes";

  const res = await fetch(url, {
    method: editingId ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title,
      content,
      tags,
      driveLink,
      author: userEmail
    })
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.message || "Failed to save note");
    return;
  }

  // ✅ Success cleanup
  modalForm.reset();
  delete modalForm.dataset.editing;
  deleteBtn.style.display = "none";
  modalTitle.textContent = "Create New Note";
  submitBtn.textContent = "Create Note";
  newNoteToggle.checked = false;

  fetchNotes();
});


  /* ---------------------------
     DELETE NOTE
  ---------------------------- */
  deleteBtn.addEventListener("click", async () => {
    const id = modalForm.dataset.editing;
    if (!id) return;

    if (!confirm("Delete this note?")) return;

    const res = await fetch(`http://localhost:5000/api/notes/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ author: userEmail })
    });

    if (!res.ok) return alert("Delete failed");

    modalForm.reset();
    delete modalForm.dataset.editing;
    deleteBtn.style.display = "none";
    newNoteToggle.checked = false;

    fetchNotes();
  });

  /* ---------------------------
     UPVOTE & EDIT
  ---------------------------- */
  notesList.addEventListener("click", async (e) => {
    const upvote = e.target.closest(".upvote-bar");
    if (upvote) {
      const id = upvote.dataset.id;
      const res = await fetch(
        `http://localhost:5000/api/notes/${id}/upvote`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userEmail })
        }
      );

      if (!res.ok) return alert("Already upvoted");

      const updated = await res.json();
      upvote.querySelector(".upvote-text").textContent =
        `${updated.upvotes} Upvotes`;
      return;
    }

    const editBtn = e.target.closest(".edit-btn");
    if (editBtn) {
      const note = cachedNotes.find(n => n._id === editBtn.dataset.id);
      if (!note) return;

      noteTitle.value = note.title;
      noteContent.value = note.content;
      noteTags.value = note.tags.join(", ");
      noteDriveLink.value = note.driveLink || "";

      modalForm.dataset.editing = note._id;
      modalTitle.textContent = "Edit Note";
      submitBtn.textContent = "Update Note";
      deleteBtn.style.display = "inline-block";
      newNoteToggle.checked = true;
    }
  });
});