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
- **Webpages as PDFs.** In **Recently Opened**, choose **Open URL ...** and enter an address. Muon saves the page as a PDF in its data folder and opens it. Set page size, orientation, margins and layout in **Preferences → Converters**. Deleting a converted document also deletes its saved PDF.

| Shortcut | Action |
| --- | --- |
| `J` or `↓` | Scroll down |
| `K` or `↑` | Scroll up |
| `Shift` + `I` | Invert colors |

## Roadmap

Planned features in the future. As they are implemented the entries will be
removed or added.

### Short-term

- [x] add highlight button to reset theme colors
- [x] add button to enable dark mode (instead defaulting to dark theme)
- [x] add context menu to copy text inside pdf.js
- [x] delete all annotations (in preferences)
- [x] Add tags to PDF.js
- [x] add internationalization (portuguese/english)
- [x] add url convertion to pdf
- [ ] add context menu to paste contents into the URL
- [ ] bug: removing highlight does not update highlight interface
- [ ] bug: removing highlight must redraw show more and show less function

### Mid-term

- [ ] add driver provider synchronization
- [ ] add dynamo db as annotation storage

### Long-term

- [ ] Yomitan integration (with dictionaries of multiple languages)
- [ ] Support other rendering backends (for epub, dejavu, ... etc)
- [ ] add stylus drawing stylus annotation (did not work with a wacom stylus)
- [ ] load annotations dynamically while scrolling 
- [ ] make annotation's search depend on what is in the database instead of what is loaded 


## Run from source

Muon includes its PDF.js fork as a Git submodule.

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

Muon runs on Electron and renders PDFs with a customized version of [Mozilla’s PDF.js](https://github.com/mozilla/pdf.js).
