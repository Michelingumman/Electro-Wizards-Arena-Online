# Electro Wizards Arena

[Live arena](https://game.adammichelin.dev/) · [Spelguide och förslag på nya kort och spel](project/docs/spelideer.md) · [Gränssnitt och teman](project/docs/design.md)

The arena uses React, TypeScript, Vite, Tailwind, Firebase Anonymous Auth and Firestore. Everyone joins from their own phone. Classic Duel, Afterski Arena and Can Cup support 2–10 players. [Gissa gänget](https://game.adammichelin.dev/?spel=gissa) supports 2–30 players, playing individually or in 2–6 teams.

[Bar mot bar](https://game.adammichelin.dev/?spel=bar) · [Spelregler, test och frågebank](project/docs/bar-mot-bar.md). Four to thirty players in two to six teams compete in eight rounds of drink riddles, bluffs, polls, a timed Swedish tongue twister and a precision finale. Players can write a question in the opening minute, then guess the writer during up to three bonus votes. Rematches rotate captains and favor unseen prompts. Three table toasts have personal confirmations stored in the browser tab. Use nicknames and avoid sensitive text. The room contents are readable under the project's current Firestore rules.

## Mobile controls

The gear in the upper right opens sound, vibration and leave controls in every game. Hosts can also change the game rules in the lobby. Device preferences are local to the browser. Sound starts off and unlocks on interaction. Vibration starts on where supported. Signals are tied to the current player's turn, incoming cards, challenges and results. The screen must be visible. See [the signal rules](project/src/utils/gameSignals.ts) and [the tests](project/tests/feedback.spec.ts).

## Local development

Use Node 22, Java 21 or newer and the Firebase CLI (`npm install --global firebase-tools`). Run these commands from the repository root.

```sh
cd project
npm ci
npm run dev:local
```

Open [the local arena](http://127.0.0.1:5173/). Check for **LOKAL TESTARENA**. This mode connects exclusively to the demonstration project `demo-electro-arena` on loopback. Auth runs on port 9099 and Firestore on 8080. The first run may download an emulator. Stop with Ctrl+C. Rooms are temporary.

For two players, create a room in a normal window and open the invitation in a private window. Use separate browser profiles for additional players. Tabs in the same profile share a player identity. To test simultaneous voting, choose [Gissa gänget](http://127.0.0.1:5173/?spel=gissa) and invite participants using the same two-digit lobby flow. The previous /pubderbyt route redirects to that game. The former single-device score sheet is not imported.

Rooms use two digits including leading zeros (00–99). The last player leaving frees the code. A code can also be reused 24 hours after creation, the latest new player joining or match start. Share the full link to identify the specific room even if its code is reused. Both links and codes are for convenience and do not provide access control. Old five-digit links still work for unexpired rooms with matching IDs.

## Checks

Run commands in `project/`. Install the iPhone test browser with `npx playwright install webkit`. Playwright also uses the standard Windows Chrome installation if available. Otherwise run `npx playwright install chromium` once.

| Command | What it checks |
| --- | --- |
| `npm run test:local` | Runs the suite while the local arena and emulators are running. |
| `npm test` | Starts a fresh emulator session and Vite, runs Playwright and shuts the session down. Stop the local arena first. |
| `npm run typecheck` | TypeScript sources |
| `npm run lint` | ESLint |
| `npm run build` | Production build in `dist/` |

The browser tests capture mobile and desktop views in `project/test-results/`. They use independent player sessions, including a ten-player card room and a three-phone team quiz. For hands-on balance testing, follow [the playtest plan](project/docs/spelideer.md).

## Connected Firebase environment

`npm run dev` and production builds use the deployed services configured in `project/.env`. Use `dev:local` for routine testing. Copy project-specific values into these variables for a connected environment.

```dotenv
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Optional clock synchronization also uses `VITE_ENABLE_RTDB_TIME_SYNC=true` and `VITE_FIREBASE_DATABASE_URL`. Existing Firebase rules are permissive. Review access controls before using the arena with untrusted players.

