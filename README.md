<div align="center">

# THAW

**Give an impulse purchase time to cool down.**

[Try the mobile demo](https://thaw-dene-7k4p.victoriousbloom1024.chatgpt.site/) · [Türkçe rehber](README.tr.md) · [Model notebook](ml/THAW.ipynb)

[![Checks](https://github.com/meryemsule/thaw-smart-spending/actions/workflows/tests.yml/badge.svg)](https://github.com/meryemsule/thaw-smart-spending/actions/workflows/tests.yml)
![Expo](https://img.shields.io/badge/Expo-React_Native-182838)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28)
![FastAPI](https://img.shields.io/badge/FastAPI-009688)
![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E)

<img src="docs/entry.png" width="29%" alt="Enter headphones and their price">
<img src="docs/ice.png" width="29%" alt="Headphones frozen in a translucent cube">
<img src="docs/decision.png" width="29%" alt="Review the work hours saved after passing on a purchase">

</div>

A pair of headphones costs ₺4,200. At ₺350 per hour, that represents 12 hours of work. THAW shows that trade-off before checkout. Freeze the item, come back when the timer ends and record your decision.

## Try it in a minute

<table>
<tr><td width="40%" align="center"><img src="docs/tour.gif" alt="Time-compressed walkthrough from entry to a decision" width="250"></td>
<td>

**1.** [Open THAW](https://thaw-dene-7k4p.victoriousbloom1024.chatgpt.site/) or scan the code. Choose **Atla** to enter as a guest.

**2.** For English, open **Profil → Ayarlar → English**. Return home and select **Enter manually**.

**3.** Enter a price. Open **Duration & note → Reason and estimate** and choose **1 minute · quick test**.

**4.** Lock the item, then tap it. Drag the ice sideways. When the minute ends, choose **I’ll pass** to link the amount to a savings goal.

<img src="docs/demo-qr.png" width="135" alt="QR code for the public THAW demo">

</td></tr>
</table>

The public demo uses browser storage. It supports offline reopening after the first successful download. It runs a separate store lookup endpoint. Cloud accounts and the Python model service require a configured deployment.

## Product design

- **Quick capture.** Paste a supported product URL, scan a code, read a screenshot or enter just the price. Edit imported data before saving. Duplicate detection checks barcodes, store identifiers and normalized titles.
- **Cooling-off period.** Choose 7, 14 or 30 days. The cube melts against an absolute deadline, including time spent outside the app. The one-minute option is for demonstrations.
- **Dream jar.** Passing on a purchase creates potential savings. Goal progress changes when you confirm you actually set the money aside. You can reverse the entry. THAW never moves money.
- **Reflection.** Explore decisions by time, category, mood and waiting period. Share a monthly card with aggregate totals, or export a detailed PDF for yourself.
- **Personalization.** Choose Turkish or English, light or dark mode, four color palettes and three home layouts. Pick an avatar or a profile photo.

## Architecture

```mermaid
flowchart TD
    UI[Expo · Android / iOS / Web] --> State[Zustand and application services]
    State --> Domain[TypeScript domain logic]
    State --> Local[Encrypted local records]
    State -->|optional sync| Cloud[Firebase Auth and Firestore]
    State --> Query[TanStack Query and Zod]
    Query -->|configured API| API[FastAPI]
    Query -->|public demo| Shop[Store lookup worker]
    API --> Reports[Period comparisons]
    API --> Models[scikit-learn model comparison]
    API --> Stores[Supported store pages]
    Shop --> Stores
```

| Area | Start here |
| --- | --- |
| Product lifecycle and state | [Domain](src/domain.ts) · [Store](src/store.ts) |
| Price checks and imports | [Monitor](src/application/monitor.ts) · [Store parser](api/main.py) |
| Behavioral insights | [Weekly coach](src/domain/coach.ts) · [Python reports](api/insights.py) |
| Authentication and isolation | [Firebase client](src/firebase.ts) · [Firestore rules](firestore.rules) · [API access](api/access.py) |
| Mobile UI | [Ice](src/Ice.tsx) · [Components](src/presentation) · [Stories](stories) |

## Run locally

Use Node.js 22 and npm. The guest experience starts without cloud credentials.

```sh
git clone https://github.com/meryemsule/thaw-smart-spending.git
cd thaw-smart-spending
npm ci
npm run web
```

Open [localhost:8081](http://localhost:8081). For a native development build, run `npm run android` with the Android SDK and JDK 17, or `npm run ios` on macOS with Xcode. Native OCR, biometrics and notifications depend on device support.

### Optional API

```sh
docker compose up --build --wait api
npm run test:integration
```

Open [API docs](http://127.0.0.1:8001/docs). To connect the web app, put `EXPO_PUBLIC_API_URL=http://127.0.0.1:8001` in a local `.env` and restart Expo. Stop the service with `docker compose down`. The default container listens on loopback and accepts anonymous local requests. Configure Firebase token verification before exposing it.

### Optional Firebase emulators

Copy the emulator settings from [.env.example](.env.example) to your local `.env`. Set the API URL separately if using Docker. With Java 21 available, start the emulators and restart Expo in a second terminal.

```sh
npx --yes firebase-tools@14.17.0 emulators:start --only auth,firestore --project demo-thaw-mobile
```

Use synthetic accounts. Keep service account files, private keys and real environment files out of Git. Values prefixed with `EXPO_PUBLIC_` are bundled into the client.

## How recommendations work

The [on-device coach](src/domain/coach.ts) uses up to 15 similar decisions, comparing category, relative price and the stated reason. It needs five comparable outcomes and at least three examples for a suggested duration. One-minute trials are excluded. Weekly summaries need five decisions in the last seven days.

The [optional Python service](api/prediction.py) compares logistic regression with a random forest. It reserves the newest quarter of the history for evaluation, checks both outcome classes and compares errors against a baseline. It withholds a prediction when the sample is too small or performance is unreliable. The minimum is 40 decisions. [Synthetic data](api/synthetic.py) makes experiments reproducible. Results on synthetic data do not establish performance with real users.

## Verification

| Command | Coverage |
| --- | --- |
| `npm run check` | TypeScript, ESLint, Prettier, unit tests and React Native components |
| `npm run build-storybook` | Component documentation |
| `npm run test:integration` | Live HTTP contract against local Compose |
| `python -m unittest discover -s api -v` | Python service, store fixtures and model evaluation |

Use Python 3.12 in a virtual environment and install `python -m pip install -r api/requirements.txt` for the Python suite. Run `npm ci` first because one parity test executes the TypeScript implementation.

[GitHub Actions](.github/workflows/tests.yml) also checks emulator isolation, Expo exports and browser journeys. The separate [Android workflow](.github/workflows/apk.yml) builds a demo APK on manual dispatch or a matching demo tag.

## Known limitations

- Some stores block automated requests or omit structured TRY pricing. THAW labels earlier observations with a date and allows corrections. Product photos may need manual selection.
- Price checks run hourly while the app is active. They require connectivity and a responding store.
- Guest data belongs to the current browser or installation. Clearing site storage may erase it. Offline access excludes live lookups and cloud sync.
- Spending patterns describe recorded behavior. The app cannot determine whether a purchase was necessary or whether a waiting period caused a decision.
- Browser tests simulate phone layouts. Physical device coverage remains incomplete.

## Ownership

© 2026 meryemsule. [All rights reserved](LICENSE). Third-party dependencies retain their own licenses.
