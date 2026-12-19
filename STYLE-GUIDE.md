# Restyling 5starz safely (for ChatGPT or any designer)

The app is split so the look can change without touching how it works:

| File | What it is | Safe to restyle? |
|---|---|---|
| `site/app.css` | All of the app's styling | **Yes, change anything here** |
| `site/app.html` | The app's layout (markup) | Only careful edits, see the rules below |
| `site/app.js` | All of the app's logic | **No, don't edit** |
| `site/engine.js` | The signal rules (shared with the server) | **No, don't edit** |
| `site/landing.html`, `login.html`, `account.html`, `legal.html` | Website pages; styles are in the `<style>` blocks at the top | Yes, the `<style>` blocks and wording. Keep ids, `data-checkout` buttons and the `<script>` at the bottom |
| `server.js`, `lib/` | The server | **No, don't edit** |

## The rules

1. **Restyle in `app.css`.** Colors, fonts, sizes, spacing, corners, shadows, borders and layout (grid, flex, order) can all change.
2. **Never rename or remove an `id`, a `data-…` attribute, or a class name listed below.** `app.js` finds elements by them. Adding new classes is fine.
3. **Never edit or move the `<script>` tags,** in any file.
4. **Keep the `[hidden]` behavior:** anything with the `hidden` attribute must stay invisible (`[hidden]{display:none!important}`).
5. **The phone layout lives in `@media(max-width:680px)` rules.** Keep a phone layout, and keep `.tabbar` fixed to the bottom on phones.
6. In `app.html` you may wrap elements in extra `<div>`s or reorder whole cards, but keep every element that has an id.

## Ids the app needs (keep all of them)

`status`, `notify`, `settings`, `account`, `home`, `record`, `test`, `modeHome`, `signal`, `agreement`, `contract`, `warn`, `watchlist`, `editWatch`, `chartCard`, `symbol`, `frames`, `stylePick`, `zoomIn`, `zoomOut`, `expand`, `price`, `change`, `day`, `plot`, `priceChart`, `chartTip`, `plotState`, `liveBtn`, `source`, `quoteTime`, `indicators`, `next`, `recent`, `recMode`, `recN`, `recordView`, `modeTest`, `period`, `testN`, `testCost`, `testCostLabel`, `run`, `train`, `tuneBox`, `report`, `dialog`, `modalTitle`, `close`, `modal`, `toast`.

## Class names the app creates or switches (style them, don't rename them)

- Signal colors: `up` (bullish/green), `down` (bearish/red), `flat` (neutral)
- States: `active`, `good` (on `#status` when live), `expand` (on `#chartCard` when the chart is full screen)
- Pieces: `signal`, `pause`, `stars`, `empty`, `sep`, `tag`, `ind`, `spark`, `coin`, `wItem`, `wName`, `wPrice`, `segments`, `modes`, `zoom`, `liveBtn`, `edge`, `val`, `contractInfo`, `metric`, `metrics`, `count`, `card`, `pad`, `notice`, `neutral`, `muted`, `link`, `btn`, `ghost`, `icon`, `row`, `tableBox`, `inline`, `pages`, `recent`, `sectionTop`, `testResult`, `equity`, `historyNotes`, `tune`, `tuneBtns`, `splitRow`, `openList`, `checks`, `check`, `toggle`, `tabbar`, `toast`, `plot`, `tooltip`, `quote`, `symbol`, `chartTop`, `chartBtns`, `chartBottom`, `indBottom`, `indicatorTop`, `titleRow`, `controls`, `recControls`, `watch`, `watchTop`, `watchList`, `hero`, `grid`, `chart`, `indicators`, `top`, `logo`, `tools`, `vline`, `status`, `wrap`, `modalHead`

## Chart colors

The price chart is drawn by code, so `app.css` can't recolor the candles. If you want different candle or grid colors, ask Claude to change them; it's a two-line change in `app.js`.

## Message to paste into ChatGPT

> I'm attaching `app.css` (and `app.html` for reference only) from my app 5starz. Restyle it: [describe the look you want].
> Rules: only change `app.css`. Keep every class name and selector that's already there (you may change what's inside the rules and add new rules). Don't rename or remove any class or id. Keep `[hidden]{display:none!important}`. Keep a phone layout inside `@media(max-width:680px)`, with `.tabbar` fixed to the bottom on phones. The classes `up`, `down` and `flat` mean bullish, bearish and neutral, so keep them clearly different. Give me back the complete `app.css` file.

Then replace `site/app.css` with ChatGPT's version, upload it to GitHub, and Render updates the site. If something looks broken, put the old `app.css` back: nothing else is affected.
