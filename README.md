# Isometric West Metro

A pannable, zoomable isometric pixel-art map of the Twin Cities, from Maple Plain to St. Paul: https://goodmanship.github.io/isometric-west-metro/

Inspired by [Isometric NYC](https://isometric.nyc/). This one is drawn by code from map data instead of by an image model.

- `docs/` is the site. It is static files with no build step. `iso.js` is the renderer, and `worker.js` runs it in the browser for the closest zoom levels.
- `pipeline/` holds the scripts that download the source data and bake `docs/data` and `docs/tiles`, run from inside `pipeline/`: `dl.py`, `prep.py`, `img.py`, `bake.py`, `places.py`, `pyr.js`, `pack.py`, `pack2.py`.

Footprints, roads, water, roof colors and tree positions come from data. Siding, windows, cars and boats are invented, and missing building heights are estimated.

## Data credits

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL) and Microsoft buildings, through [Overture Maps Foundation](https://overturemaps.org/)
- Aerial imagery: USDA NAIP, 2025
- Tree canopy height: Meta and World Resources Institute, CC BY 4.0
