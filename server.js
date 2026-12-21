/**
 * @file Optional local preview server.
 *
 * The invitation is a static site (see /public) and can be opened directly from disk
 * or hosted on GitHub Pages. This tiny Express server exists only so you can preview
 * it over http://, which is closer to real hosting (for example, for audio playback).
 *
 * Usage: `npm install` once, then `npm start` and open http://localhost:3000.
 */
const express = require('express');
const path = require('node:path');

const app = express();
// Allow the port to be overridden, e.g. `PORT=8080 npm start`.
const port = process.env.PORT || 3000;

// Don't advertise the server technology in response headers.
app.disable('x-powered-by');
// Serve /public as-is; missing assets return 404 rather than falling back to HTML.
app.use(express.static(path.join(__dirname, 'public')));

app.listen(port, () => {
  console.log(`Wedding invitation live on http://localhost:${port}`);
});
