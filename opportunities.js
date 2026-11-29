// Year 6 includes the form's “Year 6 or above” category.
const sampleOpportunities = [
  { title: "Curiosity Lab Grant", type: "Scholarship", description: "Plan a small experiment and outline how you would spend a materials grant.",
    level: "School student", first: 11, last: 12, interests: ["Science","Technology"], deadline: "12 Feb 2027", label: "Demo listing" },
  { title: "Young Illustrators Studio", type: "Learning program", description: "Tell a short story through a sequence of illustrated panels.",
    level: "School student", first: 11, last: 12, interests: ["Arts"], deadline: "18 Feb 2027", label: "Demo listing" },
  { title: "Neighbourhood Nature Journal", type: "Competition", description: "Record observations of plants and wildlife and turn them into a field journal.",
    level: "School student", first: 11, last: 12, interests: ["Science","Arts","Social impact"], deadline: "23 Feb 2027", label: "Demo listing" },
  { title: "Play by Numbers", type: "Competition", description: "Use match statistics to explain a pattern in your favourite sport.",
    level: "School student", first: 11, last: 12, interests: ["Sports","Technology"], deadline: "5 Mar 2027", label: "Demo listing" },
  { title: "First Venture Workshop", type: "Learning program", description: "Sketch a business idea and build a simple budget for it.",
    level: "School student", first: 11, last: 12, interests: ["Business"], deadline: "10 Mar 2027", label: "Demo listing" },
  { title: "Community Design Placement", type: "Internship", description: "Practise interviewing and prototyping by designing a more accessible campus noticeboard.",
    level: "College student", first: 1, last: 3, interests: ["Arts","Social impact"], deadline: "16 Feb 2027", label: "Demo listing" },
  { title: "Open Bench Bursary", type: "Scholarship", description: "Prepare a proposal for a student-built science or engineering prototype.",
    level: "College student", first: 1, last: 4, interests: ["Science","Technology"], deadline: "28 Feb 2027", label: "Demo listing" },
  { title: "Campus Enterprise Sprint", type: "Competition", description: "Work through pricing and pitch a student-run service.",
    level: "College student", first: 1, last: 6, interests: ["Business","Social impact"], deadline: "8 Mar 2027", label: "Demo listing" },
  { title: "Sports Data Studio", type: "Learning program", description: "Explore a sample season of sports data and create a visual report.",
    level: "College student", first: 1, last: 6, interests: ["Sports","Technology"], deadline: "14 Mar 2027", label: "Demo listing" },
  { title: "Research Communication Placement", type: "Internship", description: "Turn a research abstract into an illustrated guide for new students.",
    level: "College student", first: 2, last: 6, interests: ["Science","Arts"], deadline: "22 Mar 2027", label: "Demo listing" }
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
  const {item, eligibility, reason, partial} = match;
  const container = document.createElement("div");
  container.dataset.type = item.type;
  function append(tag, value, className) {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    container.append(node);
    return node;
  }
  append("p", item.type + " · " + item.label, "category");
  const heading = append("h2", item.title);
  if (detailed) heading.id = "detail-title";
  if (detailed) append("p", item.description);
  append("p", eligibility + " · Deadline " + item.deadline, "listing-meta");
  append("h3", partial ? "Why this matches in part" : "Why this matches");
  append("p", reason);
  if (detailed) {
    append("p", "This fictional listing has no application process. When real listings are added, check the official source for full eligibility and deadlines.");
  } else {
    const button = append("button", "View details →", "details-link");
    button.setAttribute("aria-label", "View details for " + item.title);
    button.onclick = () => {
      document.getElementById("details").replaceChildren(listingContent(match, true));
      document.getElementById("listing").showModal();
    };
  }
  container.append(saveButton(item));
  return container;
}

const queryField = document.getElementById("query");
const typeFilter = document.getElementById("type-filter");
for (const type of new Set(sampleOpportunities.map(item => item.type))) {
  typeFilter.add(new Option(type, type));
}
let currentMatches = [];

function filterListings() {
  const query = queryField.value.trim().toLowerCase();
  const matches = currentMatches.filter(({item}) => {
    const keywords = [item.title, item.type, item.description, ...item.interests].join(" ").toLowerCase();
    return (!typeFilter.value || item.type === typeFilter.value) && keywords.includes(query);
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
  document.querySelector(".browse-tools").hidden = false;
  liveStatus.textContent = "";
  document.getElementById("profile-line").textContent = [profile.level, profile.year, ...profile.interests].join(" · ");
  currentMatches = sampleOpportunities.filter(item => item.level === profile.level)
    .map(item => assessListing(item, profile))
    .filter(match => match.score > 0)
    .sort((a,b) => b.score - a.score);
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
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({level: activeProfile.level, year: activeProfile.year, interests: activeProfile.interests}),
      signal: controller.signal
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Search failed.");
    if (!liveToggle.checked || liveRequest !== controller) return;
    const cards = data.results.map(result => {
      const card = document.createElement("article");
      const category = document.createElement("p");
      category.className = "category";
      category.textContent = "Web search result · Unverified";
      const heading = document.createElement("h2");
      heading.textContent = result.title;
      const description = document.createElement("p");
      description.textContent = result.description || "Open the source for details.";
      const warning = document.createElement("p");
      warning.textContent = "Found using your education and interests. Check the source for eligibility, dates, and whether it is an official listing.";
      const link = document.createElement("a");
      link.href = result.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "details-link";
      link.textContent = "View source ↗";
      card.append(category, heading, description, warning, link);
      card.append(saveButton({title:result.title, type:"Web result", label:"Unverified web result", url:result.url, deadline:""}));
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
document.getElementById("close-listing").onclick = () => document.getElementById("listing").close();
document.getElementById("clear-filters").onclick = () => {
  queryField.value = "";
  typeFilter.value = "";
  filterListings();
  queryField.focus();
};
