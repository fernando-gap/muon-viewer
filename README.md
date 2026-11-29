# Muon

Muon is a desktop PDF viewer for Windows and Linux. Highlight passages, add comments, and search what you’ve saved across your PDFs.

[Download Muon](https://github.com/fernando-gap/muon-viewer/releases/latest)

<img src="./assets/Muon-Reader.png" alt="Muon reader showing a highlighted passage and its comment">

## Downloads

| Platform | Package | How to run |
| --- | --- | --- |
| Windows (x64) | Portable ZIP | Extract the ZIP and launch Muon from the extracted folder. |
| Linux (x64) | AppImage | From the download folder, run `chmod +x filename.AppImage`, then `./filename.AppImage`, using the actual filename. |

## Find a highlight again

1. Highlight a passage in any PDF. Add a comment if you want to remember why you saved it.
2. Open **Highlights** from the **Home** tab and search for a word or phrase from the passage or comment.
3. Right-click the result and choose **Show in PDF** to jump to the highlighted passage.

![Searching highlights and jumping to a passage in Muon](./assets/Muon-Highlights.gif)

Muon saves highlights and comments in a local SQLite database, separate from the PDF files.

## Reading tools

- **Tabs.** Open several PDFs and drag their tabs to reorder them.
- **Recent PDFs and search.** Reopen a document from its preview in **Recently Opened**, or find it by title in **PDF search**.
- **Custom colors.** Set the page background, text color, and highlight palette in **Preferences → Theme**.

| Shortcut | Action |
| --- | --- |
| `J` or `↓` | Scroll down |
| `K` or `↑` | Scroll up |
| `Shift` + `I` | Switch between custom page colors and the PDF’s original colors |

## Run from source

Use Node.js 24 and GitHub SSH access. Muon includes its PDF.js fork as a Git submodule.

```bash
git clone --recurse-submodules git@github.com:fernando-gap/muon-viewer.git
cd muon-viewer
npm ci
cd src/pdfjs
npm install
npx gulp locale
cd ../..
npm start
```

On Windows, you can run these commands in Git Bash.

Muon runs on Electron and renders PDFs with a customized version of [Mozilla’s PDF.js](https://github.com/mozilla/pdf.js).
