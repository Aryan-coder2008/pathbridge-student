const plannerKey = "pathbridge-planner-v1";
const stepsByType = {
  Scholarship: ["Read the sample eligibility criteria", "List the documents a real award might request", "Draft a short goals statement", "Review the sample application for missing answers", "In a real application, submit through the verified official source"],
  Internship: ["Review the sample role and learning goals", "List relevant coursework or project examples", "Draft a short introduction and experience summary", "Check a real role's schedule and requirements", "In a real application, submit through the verified official source"],
  Competition: ["Read the sample challenge prompt and rules", "Choose an idea that answers the prompt", "Create a first draft, prototype, or practice entry", "Check the entry against the sample judging criteria", "In a real competition, submit through the verified official source"],
  "Learning program": ["Review the sample program topics and format", "Choose a skill you want to practise", "Gather materials for a small practice activity", "Reflect on what you learned and what to try next", "For a real program, check dates and register through the verified official source"],
  "Web result": ["Open and verify the source is official", "Check current eligibility and dates on that source", "List the materials the source requests", "Prepare and review your answers", "Submit only through the verified official source"]
};
function stepsFor(entry) {
  return (stepsByType[entry.type] || stepsByType["Web result"]).map(label => ({label, done:false, included:true}));
}
let savedItems = [];
try {
  const stored = JSON.parse(localStorage.getItem(plannerKey));
  if (Array.isArray(stored)) savedItems = stored;
} catch {}

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function action(label, handler) {
  const button = element("button", label);
  button.type = "button";
  button.className = "details-link";
  button.onclick = handler;
  return button;
}
function persistPlanner(message) {
  try { localStorage.setItem(plannerKey, JSON.stringify(savedItems)); }
  catch { alert("Browser storage is unavailable. These changes will last only until refresh."); }
  document.getElementById("save-status").textContent = message;
  syncSavedControls();
}
function syncSavedControls() {
  updateActivity();
  document.getElementById("return-saved").hidden = !savedItems.length;
  document.getElementById("saved-link").textContent = "Saved opportunities (" + savedItems.length + ")";
  for (const button of document.querySelectorAll("[data-save-id]")) {
    const saved = savedItems.some(entry => entry.id === button.dataset.saveId);
    button.textContent = saved ? "Saved · Remove" : "Save opportunity";
    button.setAttribute("aria-pressed", String(saved));
  }
}
let shownCount = 0;
function updateActivity(count) {
  if (typeof count === "number") shownCount = count;
  for (const node of document.querySelectorAll("[data-activity]")) {
    const values = {shown: shownCount, saved: savedItems.length, completed: savedItems.reduce((sum, item) => sum + (item.steps || []).filter(step => step.included && step.done).length, 0)};
    node.textContent = values[node.dataset.activity];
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
  const button = action(exists ? "Saved · Remove" : "Save opportunity", () => {
    const entry = savedItems.find(other => other.id === id);
    if (entry) removeEntry(entry);
    else {
      savedItems.push({id, title:item.title, type:item.type, label:item.label, deadline:item.deadline, steps:stepsFor(item)});
      persistPlanner("Opportunity saved.");
    }
  });
  button.dataset.saveId = id;
  button.setAttribute("aria-pressed", String(exists));
  return button;
}
function renderPlanner() {
  const list = document.getElementById("saved-list");
  const dates = document.getElementById("deadline-list");
  list.replaceChildren();
  dates.replaceChildren();
  if (!savedItems.length) {
    list.append(element("p","Save an opportunity while browsing to start a plan here."));
    dates.append(element("p","Your saved deadlines will appear here."));
    return;
  }
  for (const entry of savedItems) {
    const card = element("article","");
    card.append(element("small",entry.type + " · " + entry.label), element("h2",entry.title));
    const plan = action("", () => {
      if (!entry.steps) entry.steps = stepsFor(entry);
      else if (!confirm("Reset this plan and uncheck its steps? The opportunity will stay saved.")) return;
      else entry.steps = stepsFor(entry);
      persistPlanner("Checklist reset.");
      drawSteps();
    });
    const steps = element("div","");
    function drawSteps() {
      plan.textContent = entry.steps ? "Stop plan" : "Start plan";
      steps.replaceChildren();
      if (!entry.steps) entry.steps = stepsFor(entry);
      const progress = element("p","");
      function updateProgress() {
        const included = entry.steps.filter(step => step.included);
        progress.textContent = included.filter(step => step.done).length + " of " + included.length + " steps complete";
      }
      updateProgress();
      steps.append(progress);
      for (const step of entry.steps) {
        const row = element("div","");
        const label = element("label","");
        const check = document.createElement("input");
        check.type = "checkbox";
        check.checked = step.done;
        check.disabled = !step.included;
        check.onchange = () => { step.done = check.checked; updateProgress(); persistPlanner(progress.textContent); };
        label.append(check, " " + step.label);
        const edit = action(step.included ? "Skip step" : "Restore step", () => {
          step.included = !step.included;
          check.disabled = !step.included;
          edit.textContent = step.included ? "Skip step" : "Restore step";
          updateProgress();
          persistPlanner(progress.textContent);
        });
        row.className = "plan-step";
        row.append(label, edit);
        steps.append(row);
      }
    }
    drawSteps();
    card.append(action("Reset checklist", () => { if(confirm("Reset all checklist steps?")) { entry.steps=stepsFor(entry); persistPlanner("Checklist reset."); renderPlanner(); } }), action("Remove saved opportunity", () => {
      if (removeEntry(entry)) { renderPlanner(); document.querySelector("#planner h1").focus(); }
    }), steps);
    list.append(card);
  }
  const today = new Date();
  today.setHours(0,0,0,0);
  const groups = new Map([["Upcoming",[]],["Past deadline",[]],["Date not listed",[]]]);
  for (const entry of savedItems) {
    const date = Date.parse(entry.deadline);
    groups.get(!Number.isFinite(date) ? "Date not listed" : date < today ? "Past deadline" : "Upcoming").push(entry);
  }
  for (const [title,entries] of groups) {
    if (!entries.length) continue;
    dates.append(element("h3",title));
    const items = element("ul","");
    for (const entry of entries.sort((a,b) => Date.parse(a.deadline)-Date.parse(b.deadline))) {
      items.append(element("li",[entry.deadline,entry.title,entry.label].filter(Boolean).join(" · ")));
    }
    dates.append(items);
  }
}
syncSavedControls();
