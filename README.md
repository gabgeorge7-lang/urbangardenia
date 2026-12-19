# UrbanGardenia

Static website for UrbanGardenia.

## Local run

From this folder:

```bat
python serve.py 8002
```

Open `http://127.0.0.1:8002/`.

If `python` is not available, use:

```bat
py serve.py 8002
```

Keep the terminal window open while using the site. Press `Ctrl+C` to stop it.

`serve.py` supports HTTP range requests so the background video can be seeked while scrolling.

## Deploy

This folder is ready to upload as a static site to Netlify (or any static host). There is no build step. Keep `index.html`, `styles.css`, `theme.css`, `app.js`, `motion.js`, `products.js`, `assets/`, and `serve.py` together.

## Notes

The checkout flow is a simulation: it does not process real payments or create real orders. Any order/transaction flow should be confirmed through an explicit operational channel before being treated as real.