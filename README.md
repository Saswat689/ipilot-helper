# iPilot Code to Pseudocode

An open-source Chrome extension (Manifest V3) that reads code from iPilot Monaco editors and converts it into structured, plain-English pseudocode using your own Gemini API key.

<p align="center">
  <a href="https://saswat689.github.io/ipilot-helper/">
    <img src="docs/assets/demo.gif" alt="iPilot Code to Pseudocode extension demo" width="820" />
  </a>
</p>

> **Note:** GitHub's Markdown viewer does not always autoplay `<video>` tags. If it doesn't play inline, [view the live demo on the landing page](https://saswat689.github.io/ipilot-helper/) or open `docs/assets/demo.mp4`.

## Why This Exists

- **Efficiency, not cheating:** You still write, trace, and debug the actual code yourself. The prompt is designed to mirror your exact logic verbatim—it does not fix bugs, optimize code, or solve problems for you.
- **Zero backend middleman:** Everything runs locally in your browser popup and calls Google's Gemini API directly using your own key stored in `chrome.storage.local`.
- **Clean, minimal UI:** Light cream/terracotta popup with an inline Google AI Studio setup guide and CSP-safe external `popup.js`.

## Project Structure

```text
.
├── .github/
│   └── workflows/
│       └── release.yml          # Automatically zips extension/ on v* tag pushes
├── docs/                        # GitHub Pages landing site
│   ├── index.html
│   └── assets/
│       └── demo.mp4
├── extension/                   # Unpacked Chrome extension root
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.js
│   ├── icon.svg
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
├── .gitignore
├── LICENSE
└── README.md
```

## Installation (Local Setup)

1. Download the latest `ipilot-pseudocode-v*.zip` from [GitHub Releases](https://github.com/Saswat689/ipilot-helper/releases/latest) and extract it (or clone the repo and use the `extension/` folder).
2. Open `chrome://extensions` in Chrome.
3. Toggle **Developer mode** ON in the top-right corner.
4. Click **Load unpacked** and select the folder that directly contains `manifest.json`.
5. Open the **iPilot Helper** popup from the toolbar, expand **Settings**, and paste your Gemini API key from Google AI Studio (click the `?` icon in the popup for step-by-step instructions).
6. Select your preferred free-tier model (e.g., `gemma-4-31b-it` or `gemini-3.5-flash-lite`), open your iPilot editor, and click **Generate pseudocode**.

## Usage

- **Copy all code:** Extracts and copies the raw code from all visible Monaco editor buffers.
- **Generate pseudocode:** Sends your code to the Gemini API and displays the formatted pseudocode in the output box.
- **Copy pseudocode:** Copies the generated pseudocode to your clipboard.

> **Always verify before submitting:** Review the generated pseudocode against your actual code to make sure every step matches your logic.

## Contributing

Issues and pull requests are welcome. Keep changes scoped to `extension/` (CSP-safe Manifest V3 code) and `docs/` (static landing page). Never commit API keys or screenshots showing them.

## License

[MIT](LICENSE) · Created by [Saswat689](https://github.com/Saswat689)
