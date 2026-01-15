/* ======================================================
   SETTINGS PAGE LOGIC
====================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const userEmailInput = document.getElementById("userEmail");
  const usernameInput = document.getElementById("username");

  const passwordForm = document.getElementById("passwordForm");
  const logoutBtn = document.getElementById("logoutBtn");

  // 🔐 Get logged-in user
  const userEmail = localStorage.getItem("userEmail");

  /* ---------------------------
     AUTH GUARD
  ---------------------------- */
  if (!userEmail) {
    // If not logged in, redirect
    window.location.href = "index.html";
    return;
  }

  /* ---------------------------
     SHOW USER INFO
  ---------------------------- */
  userEmailInput.value = userEmail;
  usernameInput.value = userEmail.split("@")[0];

  /* ---------------------------
     CHANGE PASSWORD
  ---------------------------- */
  passwordForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const currentPassword =
      document.getElementById("current-password").value.trim();
    const newPassword =
      document.getElementById("new-password").value.trim();
    const confirmPassword =
      document.getElementById("confirm-password").value.trim();

    if (!currentPassword || !newPassword || !confirmPassword) {
      alert("Please fill all password fields.");
      return;
    }

    if (newPassword.length < 6) {
      alert("New password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      alert("New passwords do not match.");
      return;
    }

    try {
      const res = await fetch("http://localhost:5000/api/change-password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: userEmail,
          currentPassword,
          newPassword
        })
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Password update failed.");
        return;
      }

      alert("Password updated successfully!");
      passwordForm.reset();

    } catch (err) {
      console.error("Password update error:", err);
      alert("Server error while updating password.");
    }
  });

  /* ---------------------------
     LOGOUT
  ---------------------------- */
  logoutBtn.addEventListener("click", () => {
    const confirmLogout = confirm("Are you sure you want to log out?");
    if (!confirmLogout) return;

    localStorage.removeItem("userEmail");

    // Optional: clear other stored data later
    // localStorage.clear();

    window.location.href = "index.html";
  });
});