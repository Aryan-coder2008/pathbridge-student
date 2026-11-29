// Year 6 includes the form's “Year 6 or above” category.
const sampleOpportunities = [
  { title: "Curiosity Lab Grant", type: "Scholarship", description: "Plan a small experiment and outline how you would spend a materials grant.",
    level: "School student", first: 11, last: 12, interests: ["Science", "Technology"], deadline: "12 Feb 2027", label: "Demo listing" },
  { title: "Young Illustrators Studio", type: "Learning program", description: "Tell a short story through a sequence of illustrated panels.",
    level: "School student", first: 11, last: 12, interests: ["Arts"], deadline: "18 Feb 2027", label: "Demo listing" },
  { title: "Neighbourhood Nature Journal", type: "Competition", description: "Record observations of plants and wildlife and turn them into a field journal.",
    level: "School student", first: 11, last: 12, interests: ["Science", "Arts", "Social impact"], deadline: "23 Feb 2027", label: "Demo listing" },
  { title: "Play by Numbers", type: "Competition", description: "Use match statistics to explain a pattern in your favourite sport.",
    level: "School student", first: 11, last: 12, interests: ["Sports", "Technology"], deadline: "5 Mar 2027", label: "Demo listing" },
  { title: "First Venture Workshop", type: "Learning program", description: "Sketch a business idea and build a simple budget for it.",
    level: "School student", first: 11, last: 12, interests: ["Business"], deadline: "10 Mar 2027", label: "Demo listing" },
  { title: "Community Design Placement", type: "Internship", description: "Practise interviewing and prototyping by designing a more accessible campus noticeboard.",
    level: "College student", first: 1, last: 3, interests: ["Arts", "Social impact"], deadline: "16 Feb 2027", label: "Demo listing" },
  { title: "Open Bench Bursary", type: "Scholarship", description: "Prepare a proposal for a student-built science or engineering prototype.",
    level: "College student", first: 1, last: 4, interests: ["Science", "Technology"], deadline: "28 Feb 2027", label: "Demo listing" },
  { title: "Campus Enterprise Sprint", type: "Competition", description: "Work through pricing and pitch a student-run service.",
    level: "College student", first: 1, last: 6, interests: ["Business", "Social impact"], deadline: "8 Mar 2027", label: "Demo listing" },
  { title: "Sports Data Studio", type: "Learning program", description: "Explore a sample season of sports data and create a visual report.",
    level: "College student", first: 1, last: 6, interests: ["Sports", "Technology"], deadline: "14 Mar 2027", label: "Demo listing" },
  { title: "Research Communication Placement", type: "Internship", description: "Turn a research abstract into an illustrated guide for new students.",
    level: "College student", first: 2, last: 6, interests: ["Science", "Arts"], deadline: "22 Mar 2027", label: "Demo listing" }
];

// These fictional examples expand the catalogue for browsing and filter demos.
const demoTopics = [
  ["Technology", "app design"], ["Science", "water quality"],
  ["Arts", "visual storytelling"], ["Business", "small business planning"],
  ["Sports", "sports analysis"], ["Social impact", "community accessibility"],
  ["Technology", "robotics"], ["Science", "clean energy"],
  ["Arts", "creative writing"], ["Other", "interdisciplinary projects"]
];
const demoThemes = ["Discovery", "Future", "Community", "Horizon", "Inspiration"];
const demoTypes = [
  ["Scholarship", "Award", "Prepare a short proposal for a fictional education award focused on"],
  ["Internship", "Placement", "Explore a fictional supervised placement with activities focused on"],
  ["Competition", "Challenge", "Develop and present an original idea in a fictional challenge focused on"],
  ["Learning program", "Workshop", "Practise new skills in a fictional workshop focused on"]
];
for (const [type, titleEnding, description] of demoTypes) {
  for (const [topicIndex, [interest, topic]] of demoTopics.entries()) {
    for (const [themeIndex, theme] of demoThemes.entries()) {
      const school = (topicIndex + themeIndex) % 2 === 0;
      sampleOpportunities.push({
        title: theme + " " + topic.replace(/^./, letter => letter.toUpperCase()) + " " + titleEnding,
        type,
        description: description + " " + topic + ".",
        level: school ? "School student" : "College student",
        first: school ? 11 : 1,
        last: school ? 12 : 6,
        interests: [interest],
        deadline: (10 + topicIndex) + " " + ["Apr", "May", "Jun", "Jul", "Aug"][themeIndex] + " 2027",
        label: "Demo listing"
      });
    }
  }
}

// Reserved for verified real information. Demo entries deliberately leave these empty.
for (const item of sampleOpportunities) Object.assign(item, { officialSource: null, lastUpdated: null });

const typeIconPaths = {
  Scholarship: ["m2 9 10-5 10 5-10 5z", "M6 11v5q6 5 12 0v-5", "M22 9v6"],
  Internship: ["M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2", "M5 7h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z", "M3 12q9 5 18 0", "M12 12v4"],
  Competition: ["M7 4h10v5a5 5 0 0 1-10 0z", "M7 6H3v2a4 4 0 0 0 5 4", "M17 6h4v2a4 4 0 0 1-5 4", "M12 14v5", "M8 21h8"],
  "Learning program": ["M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1z", "M12 6v14"],
  "Web result": ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M2 12h20", "M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"]
};

function typeIcon(type, size = 14) {
  return makeSvg(typeIconPaths[type] || typeIconPaths["Learning program"], size);
}

function assessListing(item, profile) {
  const yearNumber = Number(profile.year.match(/\d+/)[0]);
  const inRange = yearNumber >= item.first && yearNumber <= item.last;
  const shared = item.interests.filter(interest => profile.interests.includes(interest));
  const stage = item.level === "School student" ? "Grades" : "College years";
  const last = item.level === "College student" && item.last === 6 ? "6+" : item.last;
  const eligibility = stage + " " + item.first + "–" + last;
  const reason = [
    inRange ? profile.year + " falls within the listed range." : "Your education level fits, but your grade or year is outside the listed range.",
    shared.length ? "Shared interests: " + shared.join(", ") + "." : "The topics differ from your selected interests. Check whether " + item.interests.join(" or ") + " appeals to you."
  ].join(" ");
  return { item, eligibility, reason, score: Number(inRange) * 2 + Number(shared.length > 0), partial: !inRange || !shared.length };
}

function listingContent(match, detailed) {
  const { item, eligibility, reason, partial } = match;
  const container = document.createElement("div");
  container.className = "card-inner";
  container.dataset.type = item.type;

  const badges = document.createElement("div");
  badges.className = "card-badges";

  const category = document.createElement("p");
  category.className = "category";
  category.append(typeIcon(item.type, 14), document.createTextNode(item.type + " · " + item.label));

  const matchBadge = document.createElement("span");
  matchBadge.className = "match-badge" + (partial ? " is-partial" : "");
  matchBadge.textContent = partial ? "Partial match" : "Best match";
  badges.append(category, matchBadge);
  container.append(badges);

  const heading = document.createElement("h2");
  heading.textContent = item.title;
  if (detailed) heading.id = "detail-title";
  container.append(heading);

  const desc = document.createElement("p");
  desc.className = "card-desc";
  desc.textContent = item.description;
  container.append(desc);

  const meta = document.createElement("div");
  meta.className = "listing-meta";
  const eligPill = document.createElement("span");
  eligPill.className = "meta-pill";
  eligPill.textContent = eligibility;
  const datePill = document.createElement("span");
  datePill.className = "meta-pill";
  datePill.append(
    makeSvg(["M8 2v4", "M16 2v4", "M3 10h18", "M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"], 13),
    document.createTextNode("Deadline " + item.deadline)
  );
  meta.append(eligPill, datePill);
  container.append(meta);

  const matchBox = document.createElement("div");
  matchBox.className = "match-box";
  const matchHeading = document.createElement("h3");
  matchHeading.textContent = partial ? "Why this matches in part" : "Why this matches";
  const matchReason = document.createElement("p");
  matchReason.textContent = reason;
  matchBox.append(matchHeading, matchReason);
  container.append(matchBox);

  if (detailed) {
    const notice = document.createElement("p");
    notice.className = "dialog-notice";
    notice.textContent = "This fictional listing has no application process. When real listings are added, check the official source for full eligibility and deadlines.";
    container.append(notice);
    container.append(saveButton(item));
  } else {
    const actions = document.createElement("div");
    actions.className = "card-actions";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "details-link";
    button.setAttribute("aria-label", "View details for " + item.title);
    button.append(document.createTextNode("View details "), makeSvg(["M5 12h14", "m12 5 7 7-7 7"], 14));
    button.onclick = () => {
      document.getElementById("details").replaceChildren(listingContent(match, true));
      document.getElementById("listing").showModal();
    };
    actions.append(button, saveButton(item));
    container.append(actions);
  }

  return container;
}

const queryField = document.getElementById("query");
const typeFilter = document.getElementById("type-filter");
const matchFilter = document.getElementById("match-filter");
const typeChips = document.getElementById("type-chips");
const availableTypes = [...new Set(sampleOpportunities.map(item => item.type))];

for (const type of availableTypes) {
  typeFilter.add(new Option(type, type));
}

function buildTypeChips() {
  if (!typeChips) return;
  const items = ["", ...availableTypes];
  for (const type of items) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip-btn";
    btn.dataset.chipType = type;
    btn.setAttribute("aria-pressed", String(type === ""));
    if (type) btn.append(typeIcon(type, 14), document.createTextNode(type));
    else btn.textContent = "All types";
    btn.addEventListener("click", () => {
      typeFilter.value = type;
      filterListings();
    });
    typeChips.append(btn);
  }
}
buildTypeChips();

function syncTypeChips() {
  if (!typeChips) return;
  for (const btn of typeChips.querySelectorAll("[data-chip-type]")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.chipType === typeFilter.value));
  }
}

let currentMatches = [];

function filterListings() {
  syncTypeChips();
  const query = queryField.value.trim().toLowerCase();
  const onlyBest = matchFilter && matchFilter.value === "best";
  const matches = currentMatches.filter(match => {
    const { item, partial } = match;
    const keywords = [item.title, item.type, item.description, ...item.interests].join(" ").toLowerCase();
    return (!typeFilter.value || item.type === typeFilter.value) &&
           (!onlyBest || !partial) &&
           keywords.includes(query);
  });
  const cards = matches.map(match => {
    const card = document.createElement("article");
    card.dataset.type = match.item.type;
    card.append(listingContent(match, false));
    return card;
  });
  document.getElementById("cards").replaceChildren(...cards);
  updateActivity(matches.length);
  document.getElementById("result-count").textContent = matches.length + (matches.length === 1 ? " sample opportunity" : " sample opportunities");
  document.getElementById("empty").hidden = matches.length > 0;
}

function showOpportunities(profile) {
  activeProfile = profile;
  if (liveRequest) liveRequest.abort();
  liveToggle.checked = false;
  liveSearch.hidden = true;
  document.querySelector(".browse-panel").hidden = false;
  document.querySelector(".browse-tools").hidden = false;
  liveStatus.textContent = "";
  document.getElementById("profile-line").textContent = [profile.level, profile.year, ...profile.interests].join(" · ");
  currentMatches = sampleOpportunities.filter(item => item.level === profile.level)
    .map(item => assessListing(item, profile))
    .filter(match => match.score > 0)
    .sort((a, b) => b.score - a.score);
  filterListings();
}

let activeProfile;
let liveRequest;
const liveToggle = document.getElementById("live-toggle");
const liveSearch = document.getElementById("live-search");
const liveStatus = document.getElementById("live-status");
// Keep the earlier integration available in code, disabled for this local demo.
liveToggle.disabled = true;
liveSearch.disabled = true;
liveToggle.addEventListener("change", () => {
  liveSearch.hidden = !liveToggle.checked;
  document.querySelector(".browse-tools").hidden = liveToggle.checked;
  document.querySelector(".filter-bar").hidden = liveToggle.checked;
  if (liveRequest) liveRequest.abort();
  liveStatus.textContent = liveToggle.checked ? "Select Search the web to find results." : "";
  if (liveToggle.checked) {
    document.getElementById("cards").replaceChildren();
    document.getElementById("result-count").textContent = "";
    document.getElementById("empty").hidden = true;
  } else filterListings();
});
liveSearch.addEventListener("click", async () => {
  if (liveRequest) liveRequest.abort();
  const controller = new AbortController();
  liveRequest = controller;
  liveStatus.textContent = "Searching the web…";
  document.getElementById("cards").replaceChildren();
  try {
    const response = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level: activeProfile.level, year: activeProfile.year, interests: activeProfile.interests }),
      signal: controller.signal
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Search failed.");
    if (!liveToggle.checked || liveRequest !== controller) return;
    const cards = data.results.map(result => {
      const card = document.createElement("article");
      card.dataset.type = "Web result";
      const inner = document.createElement("div");
      inner.className = "card-inner";
      inner.dataset.type = "Web result";
      const category = document.createElement("p");
      category.className = "category";
      category.append(typeIcon("Web result", 14), document.createTextNode("Web search result · Unverified"));
      const heading = document.createElement("h2");
      heading.textContent = result.title;
      const description = document.createElement("p");
      description.className = "card-desc";
      description.textContent = result.description || "Open the source for details.";
      const warning = document.createElement("p");
      warning.className = "dialog-notice";
      warning.textContent = "Found using your education and interests. Check the source for eligibility, dates, and whether it is an official listing.";
      const actions = document.createElement("div");
      actions.className = "card-actions";
      const link = document.createElement("a");
      link.href = result.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "details-link";
      link.textContent = "View source ↗";
      actions.append(link, saveButton({ title: result.title, type: "Web result", label: "Unverified web result", url: result.url, deadline: "" }));
      inner.append(category, heading, description, warning, actions);
      card.append(inner);
      return card;
    });
    document.getElementById("cards").replaceChildren(...cards);
    liveStatus.textContent = cards.length ? cards.length + " web results found." : "No results found. Try again later.";
  } catch (error) {
    if (error.name !== "AbortError") liveStatus.textContent = error instanceof TypeError ? "Start the local server and open http://127.0.0.1:8000 to use live search." : error.message;
  } finally {
    if (liveRequest === controller) liveRequest = null;
  }
});

queryField.addEventListener("input", filterListings);
typeFilter.addEventListener("change", filterListings);
if (matchFilter) matchFilter.addEventListener("change", filterListings);

const listingDialog = document.getElementById("listing");
document.getElementById("close-listing").onclick = () => listingDialog.close();
const closeListingX = document.getElementById("close-listing-x");
if (closeListingX) closeListingX.onclick = () => listingDialog.close();
listingDialog.addEventListener("click", event => {
  if (event.target === listingDialog) listingDialog.close();
});

document.getElementById("clear-filters").onclick = () => {
  queryField.value = "";
  typeFilter.value = "";
  if (matchFilter) matchFilter.value = "all";
  filterListings();
  queryField.focus();
};
