# 💧 Drop the Drop

A friendly little arcade game for kids. Steer a rain cloud over a bamboo forest and drop water on the mosquitoes before the cloud flies too low and crashes.

**[▶ Play it in your browser](https://dropthedrop.pancarneiro.com/)**: works on desktop, tablet and phone.

![Drop the Drop gameplay](docs/screenshot.png)

## How to play

The cloud flies across the sky from left to right. Every time it wraps around, it comes back a little lower.

- **Drop water:** press <kbd>Space</kbd>, or click or tap the cloud.
- **Pause:** press <kbd>P</kbd> or use the pause button.
- Each drop knocks the top off the stalk it lands on. Wash away **every mosquito** to clear the level.
- You only get a few drops per pass, shown at the top right. They refill each time the cloud comes around again.
- If the cloud hits a stalk or the ground, it's game over. Clear a path before it gets too low!

## Levels

Each level is a freshly generated forest, and things get harder as you go:

| | Level 1 | Gets harder until |
|---|---|---|
| Tallest stalks | 3 segments | 5 segments |
| Chance of a mosquito on a stalk | 30% | 60% |
| Drops per pass | 5 | 3 |
| Cloud speed | 100 px/s | 160 px/s |

## Built with

- **React 18** + **TypeScript** for the page, heads-up display and dialogs
- **HTML canvas** with a small hand-written game engine (no game framework)
- **styled-components** for styling
- **Vite** for the dev server and build, **Vitest** for tests

The game logic lives in a plain TypeScript engine that knows nothing about React. Each frame, the React shell calls `step()` to advance the game and `render()` to draw it. That keeps the engine easy to unit test.

```
src/
├── engine/          # Game logic and drawing, no React
│   ├── world.ts     # Cloud, drops, collisions, win/lose
│   ├── level.ts     # Level settings and random forest generation
│   ├── render.ts    # Canvas drawing
│   └── world.test.ts
├── components/      # React shell: game loop, header, dialogs, styles
├── utils/Images.tsx # Preloads the sprites
└── assets/images/   # Sprites
```

## Running it locally

You'll need [Node.js](https://nodejs.org/) 20.19+ or 22.12+ and [Yarn](https://classic.yarnpkg.com/).

```bash
yarn install
yarn start      # dev server at http://localhost:3000
```

Other scripts:

```bash
yarn test       # run the tests (watch mode)
yarn build      # type-check and build to build/
yarn preview    # serve the production build locally
```

## Background

Drop the Drop started as a friendlier version of an earlier game of mine, City-Grame.
