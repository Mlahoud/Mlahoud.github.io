# mlahoud.github.io

Personal website of Marcel Lahoud, robotics researcher at the Istituto Italiano di Tecnologia.
Live at <https://mlahoud.github.io/>.

Plain static HTML, CSS and JavaScript with no build step. The `.nojekyll` file tells GitHub Pages to serve the files as they are.

```
index.html              all page content
assets/css/style.css    colours, type and layout (colours are the variables at the top)
assets/js/main.js       interactive arm, publication filter, nav highlighting
assets/fonts/           Archivo and Source Serif 4, self-hosted (SIL Open Font License)
assets/favicon.svg
```

## Common edits

- **Add a publication:** in `index.html`, copy an `<li>` inside the right year in the Publications section. Add `data-first` to the `<li>` if you are first author, then update the counts on the two filter buttons.
- **Add a profile link** (Google Scholar, ORCID, LinkedIn): uncomment and fill in the example lines under the intro links.
- **Add a job or degree:** copy an `<li>` in the Background timeline. The newest entry goes first.

## Preview locally

```
python3 -m http.server 8000
```

Then open <http://localhost:8000>.
