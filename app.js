const byId = id => document.getElementById(id);
const themeToggle = byId("theme-toggle");
const heroArtwork = document.querySelector(".scene img");
function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  if (heroArtwork) heroArtwork.src = dark ? heroArtwork.dataset.darkSrc : "assets/student-pack.webp";
  themeToggle.setAttribute("aria-pressed", String(dark));
  themeToggle.textContent = dark ? "Light mode" : "Dark mode";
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

function addChoices(container, type, name, options) {
  for (const value of options) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    Object.assign(input, { type, name, value });
    if (type === "radio") input.required = true;
    if (type === "checkbox") input.setAttribute("aria-describedby", "interest-hint");
    label.append(input, value);
    container.append(label);
  }
}
addChoices(byId("levels"), "radio", "level", Object.keys(gradeOptions));
addChoices(byId("interests"), "checkbox", "interest",
  ["Technology", "Science", "Arts", "Business", "Sports", "Social impact", "Other"]);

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

form.addEventListener("change", event => {
  const input = event.target;
  if (input.name === "level") {
    const isSchool = input.value === "School student";
    byId("year-label").textContent = isSchool ? "Current grade" : "Current year";
    year.replaceChildren(new Option(isSchool ? "Choose your grade" : "Choose your year", ""));
    for (const value of gradeOptions[input.value]) year.add(new Option(value, value));
    year.disabled = false;
    setError("level", false);
    setError("year", false);
  }
  if (input === year && year.value) setError("year", false);
  if (input.name === "interest" && input.checked) setError("interest", false);
});

form.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(form);
  const level = data.get("level");
  const interests = data.getAll("interest");
  setError("level", !level);
  setError("year", Boolean(level) && !year.value);
  setError("interest", interests.length === 0);
  const firstError = form.querySelector('[aria-invalid="true"]');
  if (firstError) {
    byId("validation-status").textContent = "Please complete the highlighted fields.";
    firstError.focus();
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
    ["Interests", profile.interests.join(", ")]
  ];
  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.className = "summary-row";
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = label;
    detail.textContent = value;
    row.append(term, detail);
    summary.append(row);
  }
}

function navigate(moveFocus) {
  const destination = location.hash.slice(1);
  let view = "welcome";
  if (destination === "profile") view = "profile";
  if (destination === "planner") { view = "planner"; renderPlanner(); }
  if (["dashboard","ready"].includes(destination) && !submittedProfile) {
    location.replace("#profile");
    return;
  }
  if (destination === "ready") view = "ready";
  if (destination === "dashboard") {
    view = "dashboard";
    showOpportunities(submittedProfile);
  }
  if (byId("listing").open) byId("listing").close();
  byId("submit-label").textContent = submittedProfile ? "Save changes" : "Create my profile";
  byId("profile-verb").textContent = submittedProfile ? "Edit" : "Build";
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === "#" + (destination || "welcome")) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (view === "ready") showSummary(submittedProfile);
  for (const id of ["welcome", "profile", "ready", "dashboard","planner"]) byId(id).hidden = id !== view;
  document.title = {welcome:"Welcome", profile:"Student profile", ready:"Profile ready", dashboard:"Opportunities", planner:"Saved opportunities"}[view] + " · PathBridge";
  if (destination === "guide") {
    byId("guide").scrollIntoView();
    byId("guide-title").focus({preventScroll:true});
  } else {
    window.scrollTo(0,0);
    if (moveFocus) byId(view).querySelector("h1").focus({preventScroll:true});
  }
}
document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  byId("main").focus();
});
window.addEventListener("hashchange", () => navigate(true));
navigate(false);
