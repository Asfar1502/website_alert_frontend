// ===============================
// Backend base URL
// ===============================
const API_BASE_URL = "http://localhost:8000"; // change if backend port different


// ===============================
// AUTH SECTION (LOGIN + REGISTER)
// ===============================

const authSection = document.getElementById("authSection");
const dashboardSection = document.getElementById("dashboardSection");
const loginBtn = document.getElementById("loginBtn");
const registerBtn = document.getElementById("registerBtn");
const authMessage = document.getElementById("authMessage");

let refreshIntervalId = null;

function showLoginView() {
  if (authSection) authSection.style.display = "block";
  if (dashboardSection) dashboardSection.style.display = "none";
}

function showDashboardView() {
  if (authSection) authSection.style.display = "none";
  if (dashboardSection) dashboardSection.style.display = "block";
}

// first screen = login
showLoginView();

if (loginBtn) loginBtn.addEventListener("click", handleLogin);
if (registerBtn) registerBtn.addEventListener("click", handleRegister);

async function handleRegister() {
  if (!authMessage) return;

  authMessage.textContent = "";
  authMessage.className = "form-message";

  const username = document.getElementById("username")?.value.trim();
  const password = document.getElementById("password")?.value.trim();

  if (!username || !password) {
    authMessage.textContent = "Please enter username and password.";
    authMessage.className = "form-message error";
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || "Register failed");
    }

    authMessage.textContent = "Account created successfully! Now you can login.";
    authMessage.className = "form-message success";
  } catch (err) {
    console.error(err);
    authMessage.textContent = "Failed to create account. Please try again.";
    authMessage.className = "form-message error";
  }
}

async function handleLogin() {
  if (!authMessage) return;

  authMessage.textContent = "";
  authMessage.className = "form-message";

  const username = document.getElementById("username")?.value.trim();
  const password = document.getElementById("password")?.value.trim();

  if (!username || !password) {
    authMessage.textContent = "Please enter username and password.";
    authMessage.className = "form-message error";
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || "Login failed");
    }

    // If backend returns token, handle here
    // const data = await res.json();
    // localStorage.setItem("token", data.token);

    authMessage.textContent = "Login successful ✅";
    authMessage.className = "form-message success";

    showDashboardView();
    startDashboardAutoRefresh();
  } catch (err) {
    console.error(err);
    authMessage.textContent = "Invalid username or password.";
    authMessage.className = "form-message error";
  }
}

function startDashboardAutoRefresh() {
  loadWebsites();
  if (!refreshIntervalId) {
    refreshIntervalId = setInterval(loadWebsites, 15000);
  }
}


// ===============================
// DASHBOARD SECTION
// ===============================

const websitesTableBody = document.getElementById("websitesTableBody");
const tableMessage = document.getElementById("tableMessage");
const form = document.getElementById("addWebsiteForm");
const formMessage = document.getElementById("formMessage");
const refreshBtn = document.getElementById("refreshBtn");

const statTotal = document.getElementById("statTotal");
const statUp = document.getElementById("statUp");
const statDown = document.getElementById("statDown");
const statAvgUptime = document.getElementById("statAvgUptime");

// If no auth section (future), start directly
if (!authSection || !dashboardSection) {
  startDashboardAutoRefresh();
}

// Fetch list of websites
async function loadWebsites() {
  if (!tableMessage) return;

  tableMessage.textContent = "Loading websites...";
  try {
    const res = await fetch(`${API_BASE_URL}/websites`);
    if (!res.ok) {
      throw new Error(`Server error: ${res.status}`);
    }
    const data = await res.json();
    renderWebsites(data);
    updateStats(data);
    if (!data || data.length === 0) {
      tableMessage.textContent =
        "No websites added yet. Add one above to start monitoring.";
    } else {
      tableMessage.textContent = "";
    }
  } catch (err) {
    console.error(err);
    tableMessage.textContent =
      "Could not load websites. Please check if the backend server is running.";
  }
}

function renderWebsites(websites) {
  if (!websitesTableBody) return;

  websitesTableBody.innerHTML = "";
  (websites || []).forEach((site) => {
    const tr = document.createElement("tr");

    const nameTd = document.createElement("td");
    nameTd.textContent = site.name || "Unnamed";
    tr.appendChild(nameTd);

    const urlTd = document.createElement("td");
    const link = document.createElement("a");
    link.href = site.url;
    link.textContent = site.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.style.color = "#38bdf8";
    urlTd.appendChild(link);
    tr.appendChild(urlTd);

    const statusTd = document.createElement("td");
    const statusPill = createStatusPill(site.status, site.is_unstable);
    statusTd.appendChild(statusPill);
    tr.appendChild(statusTd);

    const codeTd = document.createElement("td");
    codeTd.textContent = site.status_code ?? "-";
    tr.appendChild(codeTd);

    const uptimeTd = document.createElement("td");
    if (typeof site.uptime === "number") {
      uptimeTd.textContent = site.uptime.toFixed(2) + " %";
    } else {
      uptimeTd.textContent = "-";
    }
    tr.appendChild(uptimeTd);

    const rtTd = document.createElement("td");
    if (typeof site.avg_response_time_ms === "number") {
      rtTd.textContent = site.avg_response_time_ms + " ms";
    } else {
      rtTd.textContent = "-";
    }
    tr.appendChild(rtTd);

    const lastTd = document.createElement("td");
    lastTd.textContent = formatDateTime(site.last_checked);
    tr.appendChild(lastTd);

    const actionsTd = document.createElement("td");
    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Remove";
    deleteBtn.className = "btn btn-danger";
    deleteBtn.addEventListener("click", () => {
      if (confirm(`Remove "${site.name}" from monitoring?`)) {
        deleteWebsite(site.id);
      }
    });
    actionsTd.appendChild(deleteBtn);
    tr.appendChild(actionsTd);

    websitesTableBody.appendChild(tr);
  });
}

function createStatusPill(status, isUnstable) {
  const container = document.createElement("div");
  const dot = document.createElement("span");
  dot.classList.add("dot");
  container.classList.add("status-pill");

  const label = document.createElement("span");

  const s = (status || "UNKNOWN").toUpperCase();

  if (s === "UP") {
    container.classList.add("status-up-pill");
    label.textContent = isUnstable ? "UP (Unstable)" : "UP";
  } else if (s === "DOWN") {
    container.classList.add("status-down-pill");
    label.textContent = "DOWN";
  } else {
    container.classList.add("status-unknown-pill");
    label.textContent = "UNKNOWN";
  }

  container.appendChild(dot);
  container.appendChild(label);
  return container;
}

function formatDateTime(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

function updateStats(websites) {
  if (!statTotal || !statUp || !statDown || !statAvgUptime) return;

  const total = websites.length;
  const up = websites.filter(
    (w) => (w.status || "").toUpperCase() === "UP"
  ).length;
  const down = websites.filter(
    (w) => (w.status || "").toUpperCase() === "DOWN"
  ).length;

  const uptimeValues = websites
    .map((w) => (typeof w.uptime === "number" ? w.uptime : null))
    .filter((v) => v !== null);

  let avgUptime = 0;
  if (uptimeValues.length > 0) {
    const sum = uptimeValues.reduce((a, b) => a + b, 0);
    avgUptime = sum / uptimeValues.length;
  }

  statTotal.textContent = total;
  statUp.textContent = up;
  statDown.textContent = down;
  statAvgUptime.textContent = avgUptime.toFixed(1) + " %";
}

if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!formMessage) return;

    formMessage.textContent = "";
    formMessage.className = "form-message";

    const name = document.getElementById("name").value.trim();
    const url = document.getElementById("url").value.trim();
    const interval = parseInt(
      document.getElementById("interval").value,
      10
    );

    if (!name || !url || !interval) {
      formMessage.textContent = "Please fill all fields.";
      formMessage.className = "form-message error";
      return;
    }

    const payload = {
      name,
      url,
      check_interval: interval,
    };

    try {
      formMessage.textContent = "Adding website...";
      const res = await fetch(`${API_BASE_URL}/websites`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || `Server error: ${res.status}`);
      }

      formMessage.textContent = "Website added and monitoring started ✅";
      formMessage.className = "form-message success";
      form.reset();
      document.getElementById("interval").value = 60;
      loadWebsites();
    } catch (err) {
      console.error(err);
      formMessage.textContent =
        "Failed to add website. Please check the URL and backend logs.";
      formMessage.className = "form-message error";
    }
  });
}

async function deleteWebsite(id) {
  try {
    const res = await fetch(`${API_BASE_URL}/websites/${id}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      throw new Error(`Server error: ${res.status}`);
    }

    loadWebsites();
  } catch (err) {
    console.error(err);
    alert("Failed to remove website. Check backend.");
  }
}

if (refreshBtn) {
  refreshBtn.addEventListener("click", () => {
    loadWebsites();
  });
}
