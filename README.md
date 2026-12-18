# Year in Color 🎨📓

**A habit tracker that looks and feels like a small paper notebook lying open on your desk.**

Each page tracks one habit for a whole year. Months run across the top and days run down the side. Every day you tap a square and paint it with a soft watercolor blob: green for a good day, yellow for so-so, red for a rough one, or any colors you choose. Paint three days in a row with one color and a little vine grows, with a flower on top.

Built with **React Native + Expo**. Everything is drawn in code with `react-native-svg`: the graph paper, the watercolor blobs and the streak flowers. There are no image assets.

## Screenshots

No Expo Go? Here's what the app looks like.

| A new notebook opens on a welcome page | Your first page, open flat | Pages side by side |
|:---:|:---:|:---:|
| <img src="docs/screenshots/welcome.png" width="240" alt="Welcome page explaining the app with small watercolor drawings"> | <img src="docs/screenshots/first-spread.png" width="240" alt="The notebook open flat: a new-page form on the left and blank graph paper on the right"> | <img src="docs/screenshots/spread.png" width="240" alt="Two habit pages side by side, filled with green, yellow, red and blue watercolor blobs and little flowers"> |

| Tap a page to open it and paint | The kraft-paper cover |
|:---:|:---:|
| <img src="docs/screenshots/page.png" width="240" alt="One habit page zoomed in, with paint pots and an eraser along the bottom"> | <img src="docs/screenshots/cover.png" width="240" alt="A brown kraft cover with a paper label saying Year in color"> |

## Features

- **One page, one habit.** Months across the top, days 1–31 down the side, so a whole year fits on one page.
- **Watercolor paint.** Each blob is a seeded, hand-drawn-looking shape, so the same day always looks the same.
- **Streaks grow flowers.** Three or more days in a row of one color grow a vine with a flower. The longer the streak, the bigger the bloom.
- **Ink dries.** Past days are locked, so each page stays an honest record.
- **A real notebook.** It opens flat with two pages side by side and a 3D page turn as you swipe. Tap a page to zoom in, then tap "both pages" to step back.
- **Up to 5 colors per page**, picked from 12. Undo, rename, recolor or tear out a page.
- **Private.** No account, no network and no tracking. Data is saved on the device with AsyncStorage.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/MehinHuseynova/year-in-color.git
cd year-in-color
npm install
npx expo start
```

Then:

- **On your phone:** scan the QR code with the **Expo Go** app (iOS: Camera app, Android: Expo Go).
- **In a simulator:** press `i` for the iOS Simulator or `a` for an Android emulator.
- **In a browser:** press `w`. The web build runs the same React Native code through `react-native-web`.

## How it's built

| | |
|---|---|
| Framework | Expo SDK 58, React Native 0.88, Expo Router |
| Drawing | `react-native-svg` for the paper, ink and vines |
| Motion | `react-native-reanimated` for the page turn and zoom; `react-native-gesture-handler` for swipes and taps |
| Fonts | Caveat and Patrick Hand via `@expo-google-fonts` |
| Storage | `@react-native-async-storage/async-storage` |

```
src/
  app/                 Expo Router screens (_layout loads the fonts, index shows the notebook)
  components/
    notebook.tsx       the desk: spreads, zooming, page turns, undo, toasts
    page-slot.tsx      places one page and swings it around the spine (Reanimated)
    habit-page.tsx     the year grid, watercolor ink, streak vines and the paint tray
    pages.tsx          cover, welcome page, new-page form, color picker, buttons
    paper.tsx          graph paper, spine shadow and staples
    edit-sheet.tsx     rename / recolor / delete dialog, and the top-bar icons
    ink.tsx            a single watercolor blob
  lib/
    watercolor.ts      seeded random shapes: blobs and vines
    notebook.ts        data model, dates, validation, saving, streak detection
    theme.ts           colors, fonts and page geometry
```

**A few details:**

- **Page geometry.** The whole layout is measured in grid squares. A page is 15–16 squares wide and 37 tall, and the square size is picked so one page fills the phone's height.
- **Page turn.** The turning leaf is the earlier spread's right page, and the next spread's left page is drawn on its back. Both hide their back faces and rotate together around the spine.
- **Tapping squares.** One tap gesture covers the whole grid, and the touch position tells which day was tapped. That keeps the page light: 372 squares but only one touch target.
- **Redrawing.** Each month's column is memoized on its own colors, so painting a day only redraws that month.

## License

MIT
