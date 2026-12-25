# Canadian Citizenship Test Prep — 2026 Edition

A modern, free, mobile-friendly static website to help prepare for the official Canadian Citizenship Test based on IRCC's ***Discover Canada: The Rights and Responsibilities of Citizenship***, updated with verified **December 2026** leadership, parliamentary, and test-rule updates.

## What's New in the 2026 Edition

- **350 Verified Practice Questions** across all **8 official *Discover Canada* chapters**:
  1. Rights & Responsibilities (`rights-responsibilities.json` — 42)
  2. Who We Are (`who-we-are.json` — 36)
  3. Canada's History (`history.json` — 65)
  4. Government & Elections (`government.json` — 55)
  5. Justice System (`justice-system.json` — 26)
  6. Symbols & Holidays (`symbols.json` — 44)
  7. Canada's Economy (`economy.json` — 24)
  8. Regions & Geography (`regions.json` — 58)
- **Updated 2026 Civic Facts**:
  - King Charles III (Head of State) & updated Oath of Citizenship (EN/FR, including First Nations, Inuit & Métis rights)
  - Governor General **Louise Arbour** (sworn in June 2026)
  - Prime Minister **Mark Carney** & Opposition Leader **Pierre Poilievre**
  - Chief Justice **Richard Wagner** & Speaker **Francis Scarpaleggia**
  - **343 House of Commons seats** (172 majority) & **~41.8M** population
  - All **13 provincial & territorial Premiers** (Dec 2026)
  - **45-minute** official IRCC online test format (20 questions, 15/20 = 75% to pass, ages 18–54)
  - **CUSMA/USMCA** (replacing NAFTA), **G7** (replacing G8), **National Day for Truth and Reconciliation** (Sept 30), and the **2018 *O Canada*** lyric update
- **Major UX Upgrades**:
  - **Readiness Dashboard** with circular mastery gauge, streak counter, chapter progress cards, and "My Province" quick widget
  - **Study Mode**: 3D Flashcards (with self-rating, bookmarks, read-aloud TTS, keyboard shortcuts) + Instant-Feedback **Quick Quiz Mode** + Search & Filters
  - **Practice Test Simulator**: Balanced 20Q/45m Official Simulation, 10Q Quick Sprint, Missed Questions Drill, Custom Test Builder, Flag for Review, Question Navigator Grid, and inline Results with chapter breakdown & review filters
  - **2026 Study Guide**: Tabbed quick reference for Leaders, all 13 Provinces/Capitals, Oath & Anthems, Powers & Bills, Historical Timeline, and Test Day Rules
  - **Mobile Bottom Tab Bar**, Light/Dark Theme, and **Export/Import/Reset** Progress Backup (100% private in `localStorage`)

## Running Locally

Because modern browsers restrict `fetch()` on `file://` URLs, serve the folder locally:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Deploying on GitHub Pages (Free)

1. Push the branch (`upgrade-2026`) to GitHub.
2. Go to **Settings → Pages** in your repository.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select branch **`upgrade-2026`** and folder **`/ (root)`**, then click **Save**.
5. Your site will be live at: `https://selmandemiray.github.io/Aybx_website/`

## Disclaimer

This is an unofficial educational study tool and is not affiliated with the Government of Canada or IRCC. Always confirm the latest requirements directly on [Canada.ca](https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/become-canadian-citizen/citizenship-test.html).
