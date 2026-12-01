# GATE Practice Desk

Static GATE 2027 preparation website with a timed mock exam, a CS/DA previous-year question bank, local PDF practice, and a saved dark-mode preference. The repository root is the website root.

## Run locally

From this directory, run `python -m http.server 8000` (or `py -m http.server 8000` on Windows) and open http://localhost:8000. The browser loads the question bank and PDF worker over HTTP.

## Host on GitHub Pages

1. Put the extracted contents in the root of your repository on the main branch. Include the hidden `.nojekyll` file.
2. Under **Settings → Pages**, choose **Deploy from a branch**.
3. Select **main** and **/ (root)**, then select **Save**. GitHub will display the site URL after deployment.

GitHub Free requires a public repository for GitHub Pages. A public repository makes all committed code and assets visible. This project includes copies of past exam PDFs. Check the applicable rights before redistributing them publicly. Individual sources appear in the question bank and in the exam interface.

The site needs no server, API key, or build step. Uploaded PDFs, attempt history, and theme preferences are handled in the visitor's browser.
