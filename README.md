# Jameel's Kitchen

Menu website for Jameel's Kitchen, a home kitchen in Mumbra. A plain static
site: no build step, no dependencies. Open the files and edit them.

## Files

| File | What it is |
| --- | --- |
| `menu.js` | **All content**: the 9 categories, every dish and price, contact details, photos and videos |
| `index.html` | Page shell and the badge logo |
| `styles.css` | Look of the page (cream background, green badge, coloured cards) |
| `app.js` | Draws the page from `menu.js` |
| `credits.html` | Photo credits page, filled from `menu.js` |
| `og.png`, `apple-touch-icon.png` | Link-preview image (WhatsApp shares) and home-screen icon |
| `media/` | Photos and videos, one per category |
| `serve.js` | Small local preview server |

## Preview locally

```
node serve.js
```

Then open http://127.0.0.1:8094 (pass another port as an argument if needed).

## Common changes (all in `menu.js`)

- **Veg / non-veg**: each dish has `veg: true` or `veg: false`; it sets the symbol and the filters.
- **Change a price**: edit the `price` number of the dish.
- **Add or remove a dish**: add or delete a `{ name: '...', price: 00 }` line.
- **Add a photo**: save it in `media/`, set the category's `photo` and `alt`.
  If the photo is not your own, fill in `credit`; it is listed on `credits.html`, linked from the footer.
- **Add a video**: save it in `media/`, set the category's `video`. The video
  replaces the photo in that card; the photo is used as its still frame.
- **Contact details / ordering**: fill in the `contact` block at the top. With
  `orderButton: true` customers add dishes to a cart and send the order as a
  WhatsApp message to that number. The cart is kept in the visitor's browser only.

The script font (Kaushan Script) and body font (Nunito) load from Google Fonts.
