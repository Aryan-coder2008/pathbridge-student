const byId = id => document.getElementById(id);
const themeToggle = byId("theme-toggle");
const themeLabel = byId("theme-label");
const themeMeta = document.querySelector('meta[name="theme-color"]');
const paletteSelect = byId("palette");
function syncBrowserColor() {
  themeMeta.content = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
}
paletteSelect.value = document.documentElement.dataset.palette || "forest";
paletteSelect.addEventListener("change", () => {
  const palette = paletteSelect.value;
  function applyPalette() {
    if (palette !== paletteSelect.value) return;
    document.documentElement.dataset.palette = palette;
    syncBrowserColor();
    try { localStorage.setItem("pathbridge-palette", palette); } catch {}
  }
  if (document.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.startViewTransition(applyPalette);
  } else {
    applyPalette();
  }
});

function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  syncBrowserColor();
  themeToggle.setAttribute("aria-pressed", String(dark));
  if (themeLabel) themeLabel.textContent = dark ? "Light mode" : "Dark mode";
}

let savedTheme;
try { savedTheme = localStorage.getItem("pathbridge-theme"); } catch {}
setTheme(savedTheme === "dark");
themeToggle.addEventListener("click", () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  setTheme(dark);
  try { localStorage.setItem("pathbridge-theme", dark ? "dark" : "light"); } catch {}
});

const form = document.querySelector("form");
const year = byId("year");
const region = byId("region");
const city = byId("city");
const citiesByRegion = {
  "Andhra Pradesh": ["Visakhapatnam", "Vijayawada", "Tirupati"],
  "Arunachal Pradesh": ["Itanagar", "Naharlagun", "Pasighat"],
  "Assam": ["Guwahati", "Dibrugarh", "Silchar"],
  "Bihar": ["Patna", "Gaya", "Bhagalpur"],
  "Chhattisgarh": ["Raipur", "Bilaspur", "Durg"],
  "Goa": ["Panaji", "Margao", "Vasco da Gama"],
  "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot"],
  "Haryana": ["Faridabad", "Gurugram", "Panipat"],
  "Himachal Pradesh": ["Shimla", "Dharamshala", "Solan"],
  "Jharkhand": ["Ranchi", "Jamshedpur", "Dhanbad"],
  "Karnataka": ["Bengaluru", "Mysuru", "Mangaluru", "Hubballi"],
  "Kerala": ["Thiruvananthapuram", "Kochi", "Kozhikode", "Thrissur"],
  "Madhya Pradesh": ["Bhopal", "Indore", "Jabalpur", "Gwalior"],
  "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Nashik", "Thane", "Chhatrapati Sambhajinagar"],
  "Manipur": ["Imphal", "Thoubal", "Bishnupur"],
  "Meghalaya": ["Shillong", "Tura", "Jowai"],
  "Mizoram": ["Aizawl", "Lunglei", "Champhai"],
  "Nagaland": ["Kohima", "Dimapur", "Mokokchung"],
  "Odisha": ["Bhubaneswar", "Cuttack", "Rourkela", "Puri"],
  "Punjab": ["Amritsar", "Ludhiana", "Jalandhar", "Patiala"],
  "Rajasthan": ["Jaipur", "Jodhpur", "Udaipur", "Kota"],
  "Sikkim": ["Gangtok", "Namchi", "Gyalshing"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem"],
  "Telangana": ["Hyderabad", "Warangal", "Karimnagar"],
  "Tripura": ["Agartala", "Udaipur", "Dharmanagar"],
  "Uttar Pradesh": ["Lucknow", "Kanpur", "Varanasi", "Agra", "Noida", "Prayagraj"],
  "Uttarakhand": ["Dehradun", "Haridwar", "Haldwani"],
  "West Bengal": ["Kolkata", "Howrah", "Siliguri", "Durgapur"],
  "Andaman and Nicobar Islands": ["Sri Vijaya Puram"],
  "Chandigarh": ["Chandigarh"],
  "Dadra and Nagar Haveli and Daman and Diu": ["Silvassa", "Daman", "Diu"],
  "Delhi": ["Delhi", "New Delhi"],
  "Jammu and Kashmir": ["Srinagar", "Jammu", "Anantnag"],
  "Ladakh": ["Leh", "Kargil"],
  "Lakshadweep": ["Kavaratti", "Minicoy"],
  "Puducherry": ["Puducherry", "Karaikal", "Mahe", "Yanam"],
};

region.addEventListener("change", () => {
  const cities = citiesByRegion[region.value];
  city.disabled = !cities;
  const placeholder = cities ? "Choose a city" : region.value === "Outside India"
    ? "Indian cities only" : "Select a state first";
  city.replaceChildren(new Option(placeholder, ""));
  if (cities) {
    for (const name of cities) city.add(new Option(name, name));
    city.add(new Option("Other city", "Other city"));
  }
});

const gradeOptions = {
  "School student": ["Grade 11", "Grade 12"],
  "College student": ["Year 1", "Year 2", "Year 3", "Year 4", "Year 5", "Year 6 or above"]
};
let submittedProfile = null;

const choiceIcons = {
  "School student": ["M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1z", "M12 6v14"],
  "College student": ["m2 9 10-5 10 5-10 5z", "M6 11v5q6 5 12 0v-5", "M22 9v6"],
  Technology: ["m16 18 6-6-6-6", "m8 6-6 6 6 6"],
  Science: ["M9 3h6", "M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 17l-5-9V3"],
  Arts: ["M12 19l7-7 3 3-7 7-3-3z", "M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"],
  Business: ["M3 3v18h18", "m19 9-5 5-4-4-3 3"],
  Sports: ["M7 4h10v5a5 5 0 0 1-10 0z", "M12 14v5", "M8 21h8"],
  "Social impact": ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", "M22 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
  Other: ["M12 3v18", "M3 12h18", "m5.6 5.6 12.8 12.8", "m18.4 5.6-12.8 12.8"]
};

function addChoices(container, type, name, options) {
  for (const value of options) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    Object.assign(input, { type, name, value });
    if (type === "radio") input.required = true;
    if (type === "checkbox") input.setAttribute("aria-describedby", "interest-hint");
    label.append(input);
    const paths = choiceIcons[value];
    if (paths) {
      const icon = makeSvg(paths, 16);
      icon.classList.add("choice-icon");
      label.append(icon);
    }
    label.append(document.createTextNode(value));
    container.append(label);
  }
}

addChoices(byId("levels"), "radio", "level", Object.keys(gradeOptions));
addChoices(byId("interests"), "checkbox", "interest",
  ["Technology", "Science", "Arts", "Business", "Sports", "Social impact", "Other"]);

function updateProfileProgress() {
  const data = new FormData(form);
  const steps = {
    level: Boolean(data.get("level")),
    year: Boolean(year.value),
    interests: data.getAll("interest").length > 0
  };
  for (const [step, done] of Object.entries(steps)) {
    const item = document.querySelector(`#profile-progress [data-step="${step}"]`);
    if (item) item.classList.toggle("is-done", done);
  }
}

function setError(name, invalid) {
  const message = byId(name + "-error");
  message.hidden = !invalid;
  const inputs = name === "year" ? [year] : form.querySelectorAll("input[name=" + name + "]");
  for (const input of inputs) {
    input.setAttribute("aria-invalid", String(invalid));
    if (invalid) input.setAttribute("aria-describedby", message.id);
    else if (name === "interest") input.setAttribute("aria-describedby", "interest-hint");
    else input.removeAttribute("aria-describedby");
  }
}

function updateErrorSummary(items) {
  const summary = byId("error-summary");
  const list = byId("error-summary-list");
  if (!summary || !list) return;
  list.replaceChildren();
  if (!items.length) {
    summary.hidden = true;
    return;
  }
  for (const { targetId, text } of items) {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.href = "#" + targetId;
    link.textContent = text;
    link.addEventListener("click", event => {
      event.preventDefault();
      const target = byId(targetId) || form.querySelector(`[name="${targetId}"]`);
      if (target) {
        const focusable = target.matches("input, select") ? target : target.querySelector("input, select");
        if (focusable) focusable.focus();
      }
    });
    li.append(link);
    list.append(li);
  }
  summary.hidden = false;
}

form.addEventListener("change", event => {
  const input = event.target;
  if (input.name === "level") {
    const isSchool = input.value === "School student";
    byId("year-label").innerHTML = (isSchool ? "Current grade" : "Current year") + ' <span class="req" aria-hidden="true">*</span>';
    year.replaceChildren(new Option(isSchool ? "Choose your grade" : "Choose your year", ""));
    for (const value of gradeOptions[input.value]) year.add(new Option(value, value));
    year.disabled = false;
    setError("level", false);
    setError("year", false);
  }
  if (input === year && year.value) setError("year", false);
  if (input.name === "interest" && input.checked) setError("interest", false);
  updateProfileProgress();
  if (!byId("error-summary").hidden) {
    const data = new FormData(form);
    const remaining = [];
    if (!data.get("level")) remaining.push({ targetId: "levels", text: "Choose your education level." });
    if (data.get("level") && !year.value) remaining.push({ targetId: "year", text: "Choose your current grade or year." });
    if (data.getAll("interest").length === 0) remaining.push({ targetId: "interests", text: "Pick at least one interest." });
    updateErrorSummary(remaining);
  }
});

form.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(form);
  const level = data.get("level");
  const interests = data.getAll("interest");
  setError("level", !level);
  setError("year", Boolean(level) && !year.value);
  setError("interest", interests.length === 0);

  const errors = [];
  if (!level) errors.push({ targetId: "levels", text: "Choose your education level." });
  if (Boolean(level) && !year.value) errors.push({ targetId: "year", text: "Choose your current grade or year." });
  if (interests.length === 0) errors.push({ targetId: "interests", text: "Pick at least one interest." });

  updateErrorSummary(errors);
  if (errors.length) {
    byId("validation-status").textContent = "Please complete the highlighted fields.";
    byId("error-summary").focus();
    return;
  }
  byId("validation-status").textContent = "";
  submittedProfile = { level, year: year.value, region: region.value, city: city.value, interests };
  location.hash = "ready";
});

function showSummary(profile) {
  const summary = byId("summary");
  summary.replaceChildren();
  const rows = [
    ["Education level", profile.level],
    [profile.level === "School student" ? "Current grade" : "Current year", profile.year],
    ["State or union territory", profile.region || "Not specified"],
    ["City", profile.city || "Not specified"],
    ["Interests", profile.interests]
  ];
  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.className = "summary-row";
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = label;
    if (Array.isArray(value)) {
      const chips = document.createElement("div");
      chips.className = "summary-chips";
      for (const item of value) {
        const chip = document.createElement("span");
        chip.className = "summary-chip";
        chip.textContent = item;
        chips.append(chip);
      }
      detail.append(chips);
    } else {
      detail.textContent = value;
    }
    row.append(term, detail);
    summary.append(row);
  }
}

function navigate(moveFocus) {
  const destination = location.hash.slice(1);
  let view = "welcome";
  if (destination === "profile") view = "profile";
  if (destination === "planner") { view = "planner"; renderPlanner(); }
  if (["dashboard", "ready"].includes(destination) && !submittedProfile) {
    location.replace("#profile");
    return;
  }
  if (destination === "ready") view = "ready";
  if (destination === "dashboard") {
    view = "dashboard";
    showOpportunities(submittedProfile);
  }
  if (byId("listing").open) byId("listing").close();

  const navDiscover = byId("nav-discover");
  if (navDiscover) navDiscover.hidden = !submittedProfile;

  byId("submit-label").textContent = submittedProfile ? "Save changes" : "Create my profile";
  byId("profile-verb").textContent = submittedProfile ? "Edit" : "Build";

  for (const link of document.querySelectorAll("nav a")) {
    const currentHash = "#" + (destination || "welcome");
    if (link.hash === currentHash || (view === "ready" && link.hash === "#profile")) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }

  if (view === "ready") showSummary(submittedProfile);
  for (const id of ["welcome", "profile", "ready", "dashboard", "planner"]) byId(id).hidden = id !== view;
  document.title = { welcome: "Welcome", profile: "Student profile", ready: "Profile ready", dashboard: "Opportunities", planner: "Saved opportunities" }[view] + " · PathBridge";

  if (destination === "guide") {
    byId("guide").scrollIntoView();
    byId("guide-title").focus({ preventScroll: true });
  } else {
    window.scrollTo(0, 0);
    if (moveFocus) byId(view).querySelector("h1").focus({ preventScroll: true });
  }
}

document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  byId("main").focus();
});
window.addEventListener("hashchange", () => navigate(true));
updateProfileProgress();
navigate(false);
