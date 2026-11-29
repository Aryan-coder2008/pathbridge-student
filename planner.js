const plannerKey = "pathbridge-planner-v1";
const stepsByType = {
  Scholarship: ["Read the sample eligibility criteria", "List the documents a real award might request", "Draft a short goals statement", "Review the sample application for missing answers", "In a real application, submit through the verified official source"],
  Internship: ["Review the sample role and learning goals", "List relevant coursework or project examples", "Draft a short introduction and experience summary", "Check a real role's schedule and requirements", "In a real application, submit through the verified official source"],
  Competition: ["Read the sample challenge prompt and rules", "Choose an idea that answers the prompt", "Create a first draft, prototype, or practice entry", "Check the entry against the sample judging criteria", "In a real competition, submit through the verified official source"],
  "Learning program": ["Review the sample program topics and format", "Choose a skill you want to practise", "Gather materials for a small practice activity", "Reflect on what you learned and what to try next", "For a real program, check dates and register through the verified official source"],
  "Web result": ["Open and verify the source is official", "Check current eligibility and dates on that source", "List the materials the source requests", "Prepare and review your answers", "Submit only through the verified official source"]
};

function stepsFor(entry) {
  return (stepsByType[entry.type] || stepsByType["Web result"]).map(label => ({ label, done: false, included: true }));
}

let savedItems = [];
try {
  const stored = JSON.parse(localStorage.getItem(plannerKey));
  if (Array.isArray(stored)) savedItems = stored;
} catch {}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function makeSvg(paths, size = 16) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.9");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  for (const d of paths) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  return svg;
}

function action(label, handler, extraClass = "") {
  const button = element("button", label, ("details-link " + extraClass).trim());
  button.type = "button";
  button.onclick = handler;
  return button;
}

function setSaveButtonContent(button, saved) {
  const icon = makeSvg(["m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"], 15);
  if (saved) icon.setAttribute("fill", "currentColor");
  const text = document.createTextNode(saved ? "Saved · Remove" : "Save opportunity");
  button.replaceChildren(icon, text);
  button.setAttribute("aria-pressed", String(saved));
}

function persistPlanner(message) {
  try { localStorage.setItem(plannerKey, JSON.stringify(savedItems)); }
  catch { alert("Browser storage is unavailable. These changes will last only until refresh."); }
  document.getElementById("save-status").textContent = message;
  syncSavedControls();
}

function syncSavedControls() {
  updateActivity();
  const count = savedItems.length;
  const returnSaved = document.getElementById("return-saved");
  if (returnSaved) {
    returnSaved.hidden = !count;
    const span = returnSaved.querySelector("span");
    if (span) span.textContent = "Open saved opportunities (" + count + ")";
  }
  const savedLink = document.getElementById("saved-link");
  if (savedLink) savedLink.textContent = "Saved opportunities (" + count + ")";

  const navSaved = document.getElementById("nav-saved");
  const navSavedCount = document.getElementById("nav-saved-count");
  if (navSaved && navSavedCount) {
    navSaved.hidden = count === 0;
    navSavedCount.textContent = String(count);
  }

  for (const button of document.querySelectorAll("[data-save-id]")) {
    const saved = savedItems.some(entry => entry.id === button.dataset.saveId);
    setSaveButtonContent(button, saved);
  }
}

let shownCount = 0;
function updateActivity(count) {
  if (typeof count === "number") shownCount = count;
  const completedSteps = savedItems.reduce(
    (sum, item) => sum + (item.steps || []).filter(step => step.included && step.done).length,
    0
  );
  const includedSteps = savedItems.reduce(
    (sum, item) => sum + (item.steps || []).filter(step => step.included).length,
    0
  );
  for (const node of document.querySelectorAll("[data-activity]")) {
    const values = { shown: shownCount, saved: savedItems.length, completed: completedSteps };
    node.textContent = values[node.dataset.activity];
  }
  const meterWrap = document.getElementById("planner-meter-wrap");
  const meterText = document.getElementById("planner-meter-text");
  const meterFill = document.getElementById("planner-meter-fill");
  if (meterWrap && meterText && meterFill) {
    meterWrap.hidden = savedItems.length === 0;
    const pct = includedSteps ? Math.round((completedSteps / includedSteps) * 100) : 0;
    meterText.textContent = pct + "% of included steps complete";
    meterFill.style.width = pct + "%";
  }
}

function removeEntry(entry) {
  if (entry.steps && !confirm("Remove this opportunity and delete its checklist?")) return false;
  savedItems = savedItems.filter(other => other !== entry);
  persistPlanner("Opportunity removed.");
  return true;
}

function saveButton(item) {
  const id = item.url || item.type + ":" + item.title;
  const exists = savedItems.some(entry => entry.id === id);
  const button = action("", () => {
    const entry = savedItems.find(other => other.id === id);
    if (entry) removeEntry(entry);
    else {
      savedItems.push({ id, title: item.title, type: item.type, label: item.label, deadline: item.deadline, steps: stepsFor(item) });
      persistPlanner("Opportunity saved.");
    }
  });
  button.dataset.saveId = id;
  setSaveButtonContent(button, exists);
  return button;
}

function renderPlanner() {
  const list = document.getElementById("saved-list");
  const dates = document.getElementById("deadline-list");
  list.replaceChildren();
  dates.replaceChildren();

  if (!savedItems.length) {
    const emptyCard = element("div", null, "planner-empty-card");
    emptyCard.append(element("p", "Save an opportunity while browsing to start a practice checklist here."));
    const browseLink = element("a", "Browse opportunities →", "button");
    browseLink.href = "#dashboard";
    emptyCard.append(browseLink);
    list.append(emptyCard);
    dates.append(element("p", "Your saved deadlines will appear here."));
    syncSavedControls();
    return;
  }

  for (const entry of savedItems) {
    const card = element("article");
    card.dataset.type = entry.type;

    const header = element("div", null, "saved-card-top");
    const info = element("div");
    const category = element("p", entry.type + " · " + entry.label, "category");
    const title = element("h2", entry.title);
    info.append(category, title);
    if (entry.deadline) {
      const meta = element("div", null, "listing-meta");
      meta.append(element("span", "Deadline " + entry.deadline, "meta-pill"));
      info.append(meta);
    }

    const actions = element("div", null, "saved-actions");
    actions.append(
      action("Reset checklist", () => {
        if (confirm("Reset all checklist steps?")) {
          entry.steps = stepsFor(entry);
          persistPlanner("Checklist reset.");
          renderPlanner();
        }
      }),
      action("Remove", () => {
        if (removeEntry(entry)) {
          renderPlanner();
          document.querySelector("#planner h1").focus();
        }
      }, "btn-danger")
    );

    header.append(info, actions);
    card.append(header);

    const steps = element("div");
    function drawSteps() {
      steps.replaceChildren();
      if (!entry.steps) entry.steps = stepsFor(entry);

      const progressWrap = element("div", null, "plan-progress-bar");
      const progress = element("p");
      const track = element("div", null, "progress-track");
      track.setAttribute("aria-hidden", "true");
      const fill = element("div", null, "progress-fill");
      track.append(fill);
      progressWrap.append(progress, track);

      function updateProgress() {
        const included = entry.steps.filter(step => step.included);
        const done = included.filter(step => step.done).length;
        progress.textContent = done + " of " + included.length + " steps complete";
        fill.style.width = (included.length ? Math.round((done / included.length) * 100) : 0) + "%";
      }
      updateProgress();
      steps.append(progressWrap);

      for (const step of entry.steps) {
        const row = element("div", null, "plan-step");
        row.classList.toggle("is-done", Boolean(step.done && step.included));
        row.classList.toggle("is-skipped", !step.included);

        const label = element("label");
        const check = document.createElement("input");
        check.type = "checkbox";
        check.checked = step.done;
        check.disabled = !step.included;
        check.onchange = () => {
          step.done = check.checked;
          row.classList.toggle("is-done", Boolean(step.done && step.included));
          updateProgress();
          persistPlanner(progress.textContent);
        };
        label.append(check, element("span", step.label));

        const edit = action(step.included ? "Skip step" : "Restore step", () => {
          step.included = !step.included;
          check.disabled = !step.included;
          row.classList.toggle("is-done", Boolean(step.done && step.included));
          row.classList.toggle("is-skipped", !step.included);
          edit.textContent = step.included ? "Skip step" : "Restore step";
          updateProgress();
          persistPlanner(progress.textContent);
        });

        row.append(label, edit);
        steps.append(row);
      }
    }
    drawSteps();
    card.append(steps);
    list.append(card);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const groups = new Map([["Upcoming", []], ["Past deadline", []], ["Date not listed", []]]);
  for (const entry of savedItems) {
    const date = Date.parse(entry.deadline);
    groups.get(!Number.isFinite(date) ? "Date not listed" : date < today ? "Past deadline" : "Upcoming").push(entry);
  }
  for (const [title, entries] of groups) {
    if (!entries.length) continue;
    dates.append(element("h3", title));
    const items = element("ul");
    for (const entry of entries.sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline))) {
      items.append(element("li", [entry.deadline, entry.title, entry.label].filter(Boolean).join(" · ")));
    }
    dates.append(items);
  }
  syncSavedControls();
}

syncSavedControls();
