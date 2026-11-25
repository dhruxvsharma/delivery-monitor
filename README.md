# Delivery Experience Monitor

An interactive, animated dashboard showing how late deliveries relate to customer ratings on the Olist marketplace (Brazil, 2016–2018). Built for the *Beyond the Delivery Date* data-visualization assignment.

## Run it

Open `index.html` in any modern browser. No build step or server is needed, and it works offline (d3 and the data are bundled).

To serve it instead (for example, to share on your network):

```
python3 -m http.server 8000
# then open http://localhost:8000
```

Filters are saved in the URL hash. For example, `index.html#region=Northeast&from=2018-02&to=2018-03` opens that view directly.

## What it does

- **6 headline figures** that count up when they change: orders, on-time rate, late rate vs the Brazil average (with a monthly sparkline), average rating on time vs late, rating lost when late, and the share of 1–2★ reviews that come from late orders.
- **Filters** for region, period, state and product category. They combine freely, and active filters show as removable chips. Clicking a month, a map tile or a category bubble also filters the whole page.
- **Charts:**
  - The rating cliff: a line with a 95% confidence band that draws itself in.
  - Star mix by delay band: stacked bars that grow segment by segment.
  - Monthly waves: two panels on one time axis.
  - A tile map of Brazil that toggles between % late, average rating and late orders.
  - A category bubble quadrant whose bubbles glide to new positions.
- **"Where to investigate next"** cards that rewrite themselves for the current filters.
- **Hover tooltips** on every mark, plus a table view.
- **Reduced motion:** animations turn off when the user has reduced motion set in their system settings.

## Project structure

```
index.html            page markup and styles (the dashboard itself)
tokens.css            colour, type and spacing tokens (light + dark)
js/dash-runtime.js    tiny runtime: datasets, filters, recompute and redraw
js/calcs.js           data loader + every calculation (KPIs, by day, band, month, state, category)
js/core.js            shared helpers: formatting, tooltips, count-up animation
js/kpis.js            headline figures, takeaway sentence, sparkline
js/filters.js         filter controls, chips, reset
js/charts-a.js        the cliff chart and the star-mix chart
js/charts-b.js        monthly trend, tile map, category bubbles, next actions, table
data/cube.js          aggregated data, loaded as a script so it works from file://
data/olist_delivery_cube.json   the same data as plain JSON
vendor/d3.min.js      d3 v7
python/build_cube.py  builds the aggregated cube from the raw Olist CSVs
python/analyze.py     the analysis behind the presentation's charts
artifact-version/     the same dashboard as published on Claude (uses the platform's built-in runtime)
```

## How the data works

The raw dataset has about 100,000 orders. `python/build_cube.py` joins the Olist CSVs (orders, reviews, customers, items, products and category names). It keeps delivered orders that have a review (**95,824**), using the latest review when an order has several. It then counts orders by

`purchase month × customer state × product category (top 15 + other) × days early/late (clipped −14 … +21) × star rating`

which gives 30,100 rows. Every figure on the page is recomputed from these counts in the browser, so all filters combine and stay exact.

**Definitions**
- **Late:** delivered after the estimated delivery date shown at purchase.
- **Delay band:** on time, 1–3, 4–7, 8–14, or 15+ days late.
- **95% CI:** 1.96 × standard deviation ÷ √n.
- **Small groups:** days with fewer than 30 orders, and states or months with fewer than 100, are hidden or flagged.

To rebuild the data, download the dataset from Kaggle (`olistbr/brazilian-ecommerce`) into a folder and run:

```
pip install pandas numpy
python3 python/build_cube.py <folder-with-csvs> data/olist_delivery_cube.json
python3 -c "open('data/cube.js','w').write('window.OLIST_CUBE = '+open('data/olist_delivery_cube.json').read()+';')"
```

## Notes

- Data: Olist Brazilian E-Commerce Public Dataset (Kaggle). The findings show association, not causation.
- Colours: blue means on time or good, red means late or low, and grey is context. Red and blue are never reused for other meanings.
