# Practice Lab

Seeded practice tasks for online assessments: numerical reasoning, inductive reasoning (odd one out and rule grids) and grid memory. It runs entirely in the browser and is built with React, TypeScript and Vite.

Try it yourself: [https://juliusmiller.github.io/practice-lab/](https://juliusmiller.github.io/practice-lab/)

![The numerical module: data sheets on the left, statement and feedback on the right](docs/screenshots/numerical.png)

## What's inside

| Module | Format | Timed mode | What it trains |
| --- | --- | --- | --- |
| **Numerical** | Six data sheets about one fictional company; 37 statements to mark True, False or Cannot say | 12 min for 37, or 6 min for 18; scored +1 / −0.5 / 0 | Reading tables and charts, percentages, knowing when the data can't decide |
| **Odd one out** | Nine figures; eight follow a rule, find the odd one | 20 tasks in 5 min | Counts, shape properties, rotation, alternation, symmetry |
| **Rule grids** | Two example 3×3 grids follow a hidden rule; pick the two of four grids that follow it too | 6 min, as many tasks as you can | Rules about the number, position and arrangement of shapes |
| **Grid memory** | Dots flash one by one in holes scattered over a wide field, with a shape question after each dot; then recall the holes in order | 3 rounds × 3 tasks, 3–5 dots each | Remembering position and order while distracted |

Numerical, odd one out and rule grids have a practice mode that explains each answer. Every module shows a results review after a timed run.

| | |
| --- | --- |
| ![Odd one out with feedback](docs/screenshots/odd-one-out.png) | ![Rule grids with the matching grids marked](docs/screenshots/rule-grids.png) |
| **Odd one out:** the odd figure in teal, a wrong pick in claret | **Rule grids:** the rule and the two matching grids after submitting |
| ![Grid memory recall: holes scattered over the field, two picked](docs/screenshots/grid-recall.png) | ![Grid memory shape question between two dots](docs/screenshots/grid-question.png) |
| **Grid memory:** recall in order; the layout changes with every task | **Grid memory:** a shape question between two dots |
| ![Rule grids on a phone](docs/screenshots/phone.png) | |
| **On a phone:** every module works on small screens | |

## How to do it

### 1. Run it on your computer

You need [Node.js](https://nodejs.org/) 22.12 or newer (Node 24 LTS works well). npm comes with it.

Clone the repository (or download it as a ZIP from GitHub and unpack it), then run these commands in the project folder:

```bash
npm install
npm run dev
```

Open the address that Vite prints, usually <http://localhost:5173/>. Changes to the code show up in the browser straight away.

### 2. Practise

1. Start each module in **Practice with feedback** (in grid memory, use **Quick try: 1 task**) and read the explanations until the rule types feel familiar.
2. Switch to the **timed** mode, then go through the review at the end.
3. In the numerical test, accuracy beats speed: a wrong answer costs half a point, a blank costs nothing. Before marking True or False, check the data really decides the statement; otherwise it's Cannot say.
4. In grid memory, answer the shape question quickly and keep rehearsing the dot positions in order while you do it.

Keyboard shortcuts:

| Module | Keys |
| --- | --- |
| Numerical | `T` `F` `C` to answer, `←` `→` to move between statements |
| Odd one out | `1`–`9` to pick a figure, `Enter` for the next task |
| Rule grids | `1`–`4` to select grids, `Enter` to submit or continue |
| Grid memory | `Y` or `←` for yes, `N` or `→` for no, `Enter` to submit, `Backspace` to undo |

### 3. Seeds: reproduce and share tasks

The **seed** in the top bar, also in the address bar as `?seed=k3x9q2`, decides every generated task. The same seed always gives the same tasks, on any computer.

- **New seed** draws a fresh one. Type your own and press `Enter` (or **Use seed**) to switch.
- **Copy link** copies the address with the seed, so a friend gets exactly your tasks.
- In odd one out and rule grids, each start draws the next set of tasks for the seed (set or run 1, 2, 3, …, shown above the task). In grid memory, each start is a new attempt (attempt 1, 2, …).
- Grid layouts also depend on the width of the field, so the same seed gives the same layout on the same screen size.
- The numerical case is fixed.

In code, every generator takes an `Rng` instead of calling `Math.random()`. Streams are derived from labels, for example `createRng(seed, 'rule-grids', run, task)`, so each task has its own independent sequence. See [`src/lib/rng.ts`](src/lib/rng.ts): a 32-bit FNV-1a hash of the labels seeds a mulberry32 generator.

### 4. Develop

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves `dist/` at <http://localhost:4173/> |
| `npm run typecheck` | `tsc -b` over the app, the tests and the configs |
| `npm test` | Unit tests (Vitest) |
| `npx playwright install chromium` | One-time browser download for the next two commands |
| `npm run test:e2e` | Browser tests (Playwright) against a production build |
| `npm run screenshots` | Regenerates the images in `docs/screenshots` |

```text
practice-lab/
├── .github/workflows/ci.yml      type-check, tests, build, deploy to GitHub Pages
├── docs/screenshots/             README images (npm run screenshots)
├── index.html                    page shell
├── src/
│   ├── main.tsx                  entry point
│   ├── App.tsx                   header, seed bar, tabs (#numerical, #odd-one-out, #rule-grids, #grid)
│   ├── styles.css                all styles, light and dark
│   ├── components/               Clock, ModeButtons, SeedBar
│   ├── lib/                      rng.ts (seeded generator), seed.ts (URL seed), useCountdown, useKeys, format
│   └── modules/
│       ├── numerical/            data.ts, statements.ts, DataSheet.tsx, Numerical.tsx
│       ├── odd-one-out/          generator.ts, Figure.tsx, OddOneOut.tsx
│       ├── rule-grids/           generator.ts, ShapeGrid.tsx, RuleGrids.tsx
│       └── grid/                 layout.ts, patterns.ts, GridMemory.tsx
├── tests/e2e/                    app.spec.ts (browser tests), screenshots.spec.ts
├── playwright.config.ts
├── vite.config.ts                Vite and Vitest settings
└── tsconfig*.json
```

Generators are plain TypeScript with no React, and their unit tests sit next to them (`*.test.ts`). The React components only draw what the generators return.

#### How the generators keep tasks fair

- **Numerical:** every True/False statement has a `check` that recomputes the answer from `data.ts`, and a unit test runs all of them. Comparisons use a small tolerance, so 125 × 1.08 = 135.00000000000003 doesn't count as "more than 135".
- **Odd one out:** a candidate set is kept only if the rule picks out exactly one figure and no simpler feature (a count, which slots are used, another rotation step, another fill pattern…) would single out a different figure.
- **Rule grids:** a task is kept only if none of 727 simple hypotheses (counts, rows, columns, diagonals, corners, symmetry, cell equalities, adjacency…) fits both examples and picks a different pair of grids.
- **Grid memory:** holes never overlap and stay inside the field. The shape questions' yes/no keys are checked independently in the tests.

#### Adding a rule

- **Rule grids:** add an entry to `FAMILIES` in [`src/modules/rule-grids/generator.ts`](src/modules/rule-grids/generator.ts) with a `test`, a `make` function that builds a grid following the rule, and a `why` text. The unit tests run every family automatically.
- **Odd one out:** add a template to `TEMPLATES` in [`src/modules/odd-one-out/generator.ts`](src/modules/odd-one-out/generator.ts) that returns `{ ok, task }`. If it needs a new kind of figure, draw it in `Figure.tsx`. Then include it in `generateOddOneOutSet` and update that test.
- **Numerical:** edit `data.ts` and `statements.ts`. Give every True/False statement a `check`, and keep the first 18 balanced (6 / 6 / 6) for the compact run.

## Licence

[MIT](LICENSE). Built with React 19, TypeScript 6, Vite 8, Vitest 5 and Playwright.
