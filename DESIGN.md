# Aurius website

Five plain pages (`index`, `work`, `process`, `about`, `contact`), no build step, no outside services. Shared parts are in `assets/`.

- **Look:** a CAD viewport. Cool light grey, near-black type (Instrument Sans), one green from Fusion 360's axis line. Color comes from the ears and photos. Technical and calm, never medical-gory.
- **The 3D ear:** `assets/ear.js` draws the real print files with WebGL2. `assets/story.js` holds the front page's poses (`keys`) and what happens at each scroll step (`state`). `assets/work.js` runs the turnable models. `assets/process.js` wipes the process page’s pictures as you scroll.
- **Changing a model:** replace the file in `models/`, run `node tools/build-ears.js`, and update its size and triangle count in `work.html`.
- **Without WebGL2** the pictures `assets/ear*-still.png` show instead. With reduced motion the ear only moves when you scroll or drag.
- The header and footer are repeated in each page: change all five together.
- Say only what the guides back up. The cost under $50 is a target. No claims of medical approval.
