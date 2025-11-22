/* progress.js
   Usage:
     - Include <script src="progress.js" defer></script>
     - When a user logs in: localStorage.setItem("currentUser", username);
     - From any game page call: updateProgress("shortTermMemory");
*/

(() => {
  // --- CONFIG: skill keys and colors (use these exact keys in calls) ---
  const SKILLS = {
    shortTermMemory: { label: "Short-term Memory", color: "#C4F2EA" },
    attention: { label: "Attention", color: "#F4A63E" },
    visuospatial: { label: "Visuospatial", color: "#5358F5" },
    reactionTime: { label: "Reaction Time", color: "#F7E9C9" },
    logicalReasoning: { label: "Logical Reasoning", color: "#B194D2" }
  };

  const STORAGE_PREFIX = "pp_progress_"; // progress_{username}

  // --- Helpers ---
  function todayISO() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  function readProgress(username) {
    if (!username) return [];
    const raw = localStorage.getItem(STORAGE_PREFIX + username);
    return raw ? JSON.parse(raw) : [];
  }

  function writeProgress(username, data) {
    localStorage.setItem(STORAGE_PREFIX + username, JSON.stringify(data));
  }

  // --- Public API: call this from game pages ---
  window.updateProgress = function (skillKey) {
    const username = localStorage.getItem("currentUser");
    if (!username) {
      console.warn("No currentUser set — progress not saved.");
      return;
    }
    if (!SKILLS[skillKey]) {
      console.error("Unknown skillKey:", skillKey);
      return;
    }
    const data = readProgress(username);
    data.push({ date: todayISO(), skill: skillKey });
    writeProgress(username, data);
    // If track page is open we try to refresh it
    if (window.renderProgressPage) window.renderProgressPage();
  };

  // --- Utility functions for charts and calendar ---
  function getEntriesForMonth(entries, year, monthIndex /* 0-based */) {
    return entries.filter(e => {
      const d = new Date(e.date + "T00:00:00");
      return d.getFullYear() === year && d.getMonth() === monthIndex;
    });
  }

  function countBySkill(entries) {
    const counts = {};
    Object.keys(SKILLS).forEach(k => counts[k] = 0);
    entries.forEach(e => { if (counts[e.skill] !== undefined) counts[e.skill]++; });
    return counts;
  }

  // produce counts per day in month => { YYYY-MM-DD: { skill:count, ... } }
  function dailyCounts(entries) {
    const days = {};
    entries.forEach(e => {
      if (!days[e.date]) days[e.date] = {};
      days[e.date][e.skill] = (days[e.date][e.skill] || 0) + 1;
    });
    return days;
  }

  // determine most practiced skill for a given week or list of entries
  function mostPracticed(entries) {
    const counts = countBySkill(entries);
    let top = null, max = -1;
    Object.keys(counts).forEach(k => {
      if (counts[k] > max) { max = counts[k]; top = k; }
    });
    return top; // could be null when all zero
  }

  // --- Chart state holders so we can destroy and recreate ---
  let barChartInstance = null;
  let donutChartInstance = null;

  // --- Main renderer used by trackmyprogress.html ---
  window.renderProgressPage = function (opts = {}) {
    // opts: container ids optional override
    const username = localStorage.getItem("currentUser");
    const calendarEl = document.getElementById(opts.calendarId || "calendar");
    const barCanvas = document.getElementById(opts.barCanvasId || "barChart");
    const donutCanvas = document.getElementById(opts.donutCanvasId || "donutChart");
    const activityText = document.getElementById(opts.activityId || "activityText");
    const legendEl = document.getElementById(opts.legendId || "legend");

    if (!username) {
      if (activityText) activityText.innerHTML = "<p>Please log in to see progress.</p>";
      if (calendarEl) calendarEl.innerHTML = "<p style='padding:20px'>Not logged in.</p>";
      return;
    }

    const entries = readProgress(username);

    // Prepare month view
    const now = new Date();
    const year = now.getFullYear();
    const monthIndex = now.getMonth();
    const monthEntries = getEntriesForMonth(entries, year, monthIndex);
    const daily = dailyCounts(monthEntries);

    // RENDER calendar (6 rows x 7 cols)
    if (calendarEl) {
      // Create days for current month in a 6x7 grid starting Monday
      calendarEl.innerHTML = "";
      const firstOfMonth = new Date(year, monthIndex, 1);
      const startWeekday = (firstOfMonth.getDay() + 6) % 7; // convert Sun(0) -> 6, Mon->0
      const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
      // last month's tail and next month's head fill will be empty cells
      const totalCells = 42;
      for (let cell = 0; cell < totalCells; cell++) {
        const cellDiv = document.createElement("div");
        cellDiv.className = "calendar-cell";
        const dayNumber = cell - startWeekday + 1;
        if (dayNumber >= 1 && dayNumber <= daysInMonth) {
          const dateISO = `${year}-${String(monthIndex + 1).padStart(2,'0')}-${String(dayNumber).padStart(2,'0')}`;
          const label = document.createElement("div");
          label.className = "cell-label";
          label.textContent = dayNumber;
          cellDiv.appendChild(label);

          // if there are entries for the date, render small stacked dots
          const dayData = daily[dateISO];
          if (dayData) {
            const skills = Object.keys(dayData);
            const container = document.createElement("div");
            container.className = "cell-dots";
            // place up to 4 tiny dots with colors, plus a numeric badge if many
            skills.forEach((sk, idx) => {
              const dot = document.createElement("span");
              dot.className = "mini-dot";
              dot.style.background = SKILLS[sk].color;
              container.appendChild(dot);
            });
            // total plays badge
            const total = Object.values(dayData).reduce((a,b)=>a+b,0);
            if (total > 4) {
              const badge = document.createElement("span");
              badge.className = "play-badge";
              badge.textContent = total;
              container.appendChild(badge);
            }
            cellDiv.appendChild(container);
          }

        } else {
          // empty placeholder cell
          cellDiv.classList.add("empty-cell");
        }
        calendarEl.appendChild(cellDiv);
      }
    }

    // BAR chart: counts per skill this month
    const counts = countBySkill(monthEntries);
    const labels = Object.keys(SKILLS).map(k => SKILLS[k].label);
    const dataValues = Object.keys(SKILLS).map(k => counts[k] || 0);
    const bgColors = Object.keys(SKILLS).map(k => SKILLS[k].color);

    if (barCanvas) {
      if (barChartInstance) barChartInstance.destroy();
      barChartInstance = new Chart(barCanvas.getContext("2d"), {
        type: "bar",
        data: {
          labels,
          datasets: [{ data: dataValues, backgroundColor: bgColors }]
        },
        options: {
          responsive: true,
          scales: { y: { beginAtZero: true, suggestedMax: Math.max(5, ...dataValues) + 2 } },
          plugins: { legend: { display: false } }
        }
      });
    }

    // DONUT chart: distribution this month
    if (donutCanvas) {
      if (donutChartInstance) donutChartInstance.destroy();
      donutChartInstance = new Chart(donutCanvas.getContext("2d"), {
        type: "doughnut",
        data: {
          labels,
          datasets: [{ data: dataValues, backgroundColor: bgColors }]
        },
        options: {
          responsive: true,
          plugins: { legend: { position: "bottom" } }
        }
      });
    }

    // Weekly / activity text: compute entries for last 7 days
    const last7 = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      last7.push(d);
    }
    const last7ISO = last7.map(d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`);
    const last7Entries = entries.filter(e => last7ISO.includes(e.date));
    const topSkillKey = mostPracticed(last7Entries);
    if (activityText) {
      if (!topSkillKey) {
        activityText.innerHTML = "<p><b>This week’s activity</b></p><p>No activity recorded this week.</p>";
      } else {
        activityText.innerHTML = `<p><b>This week’s activity</b></p><p>Most practiced skill:<br><b>${SKILLS[topSkillKey].label}</b></p>`;
      }
    }

    // Legend: build from SKILLS
    if (legendEl) {
      legendEl.innerHTML = "";
      Object.keys(SKILLS).forEach(k => {
        const item = document.createElement("div");
        item.className = "legend-item";
        const colorDot = document.createElement("div");
        colorDot.className = "legend-color";
        colorDot.style.background = SKILLS[k].color;
        const label = document.createElement("div");
        label.textContent = SKILLS[k].label;
        item.appendChild(colorDot);
        item.appendChild(label);
        legendEl.appendChild(item);
      });
    }
  };

  // optional helper: return raw stats for external use
  window.getProgressSummary = function (username) {
    const entries = readProgress(username || localStorage.getItem("currentUser"));
    return {
      totalPlays: entries.length,
      bySkill: countBySkill(entries),
      lastPlayed: entries.length ? entries[entries.length - 1].date : null
    };
  };

  // Render on load if track page is open
  document.addEventListener("DOMContentLoaded", () => {
    // slight delay to allow other scripts (music.js) to set currentUser
    setTimeout(() => {
      if (document.getElementById("calendar")) window.renderProgressPage();
    }, 120);
  });

  // expose SKILLS for callers
  window.PP_SKILLS = SKILLS;
})();
