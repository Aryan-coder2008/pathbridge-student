# PathBridge

PathBridge is a student-focused opportunity discovery prototype. It helps students explore scholarships, internships, competitions, and learning programs that connect with their education stage and interests.

The project is a responsive, browser-based demo with a profile onboarding flow, a personalized sample-opportunity dashboard, saved listings, and simple application practice plans.

## Try the demo

- [Open PathBridge on Vercel](https://pathbridge-student.vercel.app/)
- [Open the GitHub repository](https://github.com/Aryan-coder2008/pathbridge-student/)

## What students can do

1. **Build a profile.** Choose school or college, grade or year, interests, and optional state and city.
2. **Explore opportunities.** Browse sample scholarships, internships, competitions, and learning programs. Search by keyword, filter by type, and open listing details.
3. **Understand matches.** Each listing explains which education stage and interests match. A match is a helpful guide, not a promise of eligibility or selection.
4. **Save and plan.** Save listings, follow a checklist with steps tailored to the opportunity type, and view the example deadlines for saved listings.
5. **Track prototype activity.** See local counts for listings shown, saved opportunities, and completed checklist steps. These are demo activity counts, not real-world outcomes.

The interface also includes light and dark themes, keyboard-accessible controls, responsive layouts, and an optional animated 3D backpack experience. The 3D experience respects the device's reduced-motion setting and falls back to a lightweight graphic when motion or WebGL is unavailable.

## Demo data and privacy

- Listings and deadlines are fictional sample data. They are not verified opportunities.
- Check an official source for current requirements and deadlines before applying to a real opportunity.
- Profiles stay in the current browser tab. Saved listings and checklist progress are kept in browser storage on the device.
- The prototype has no student accounts or hosted database.
- The current demo keeps live web search turned off. The local server contains a Firecrawl proxy for development; if search is enabled in a future version, the selected education level, grade or year, and interests are sent to Firecrawl. Search results are unverified; students should check the original source.

## Run locally

Python 3 is required. From the project directory, start the included local server:

```sh
python server.py
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). The server serves the app and its optional local search endpoint.

The Firecrawl endpoint is limited to the local address `http://127.0.0.1:8000`. The current interface disables its search toggle, and the public static deployments do not provide a hosted search endpoint. If you later re-enable local search for development, set `FIRECRAWL_API_KEY` in your environment before starting the server. Keep the key private; never add it to browser code or commit it to Git.

## Main files

- `index.html` — page structure and profile, discovery, saved-plan, and information screens.
- `app.js` — navigation, profile form, validation, and theme selection.
- `opportunities.js` — sample listings, matching, search, filters, details, and optional live search.
- `planner.js` — saved listings, local checklists, progress, and deadline groups.
- `server.py` — local static server and optional Firecrawl proxy.
- `bag-3d-boot.js`, `bag-3d.js`, `bag-3d-models.js`, `bag-3d.css` — optional 3D experience.
- `styles.css` — responsive visual styles and themes.

## 3D experience

The 3D backpack and opportunity objects are built procedurally with Three.js and animated with GSAP. The modules load after the initial page render. Their libraries are loaded from pinned jsDelivr CDN URLs, so the 3D experience needs an internet connection. To tune or disable it, edit `BAG_3D_CONFIG` near the top of `bag-3d.js`.

## Deployment

The project is hosted as a static website on Vercel and GitHub Pages. Student profiles and saved plans remain in each visitor's browser; deploying the static site does not create a shared student database.
