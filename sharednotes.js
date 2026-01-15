document.addEventListener("DOMContentLoaded", async () => {
  const notesContainer = document.getElementById("notesContainer");
  const userSubtitle = document.getElementById("userSubtitle");

  const userEmail = localStorage.getItem("userEmail");

  if (!userEmail) {
    window.location.href = "index.html";
    return;
  }

  const username = userEmail.split("@")[0];
  userSubtitle.textContent = `Notes shared by ${username}`;

  try {
    const res = await fetch("http://localhost:5000/api/notes");
    const notes = await res.json();

    const myNotes = notes.filter(
      note => note.author.toLowerCase() === userEmail.toLowerCase()
    );

    if (myNotes.length === 0) {
      notesContainer.innerHTML = `
        <div class="empty-state">
          <h2>📭 No notes yet</h2>
          <p>You haven’t shared any notes yet.</p>
        </div>
      `;
      return;
    }

    notesContainer.innerHTML = "";

    myNotes.forEach(note => {
      notesContainer.innerHTML += `
        <article class="note-card">
          <h2 class="note-title">${note.title}</h2>
          <p class="note-text">${note.content}</p>

          <div class="note-tags">
            ${note.tags.map(t => `<span class="note-tag">${t}</span>`).join("")}
          </div>

          ${note.driveLink ? `<a href="${note.driveLink}" target="_blank" class="drive-link">📄 View PDF</a>` : ""}

          <div class="note-footer">
            <div class="note-meta">
              👍 ${note.upvotes} • ${new Date(note.createdAt).toLocaleDateString()}
            </div>

            <div class="note-actions">
              <button class="edit-btn" onclick="editNote('${note._id}')">✏️ Edit</button>
              <button class="delete-btn" onclick="deleteNote('${note._id}')">🗑 Delete</button>
            </div>
          </div>
        </article>
      `;
    });

  } catch (err) {
    console.error("Failed to load notes", err);
  }
});

/* DELETE NOTE */
async function deleteNote(id) {
  if (!confirm("Delete this note permanently?")) return;

  try {
    const res = await fetch(`http://localhost:5000/api/notes/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        author: localStorage.getItem("userEmail")
      })
    });

    if (!res.ok) {
      alert("Delete failed");
      return;
    }

    location.reload();
  } catch (err) {
    console.error(err);
  }
}

/* EDIT NOTE (redirect to Explore page modal) */
function editNote(id) {
  localStorage.setItem("editNoteId", id);
  window.location.href = "index3.html";
}