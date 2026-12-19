# A Journey of Wonder — local recreation

A runnable local version of the public Brunello Cucinelli holiday experience at https://d3m0q7z5oju837.cloudfront.net/.

## What this implementation is

This is a **local mirror of the published frontend**, with its original compiled application, styles, typography, scenes, sound, and content. It is not a clean-room rewrite and does not include the original author's uncompiled Vue components or private backend. Reusing the published frontend preserves considerably more fidelity than substituting approximate illustrations and generic animations.

A small dependency-free Node server serves the local frontend and caches missing public assets and read-only content responses. Original shopping links remain external. No checkout is recreated.

## Run

Requirements: Node.js 20 or later, a modern WebGL-capable browser, and internet access for resources not already cached.

```sh
npm start
```

Open http://localhost:3000/ on your computer.

Routes:
- `/#/` — gift-finder journey.
- `/#/gift-card` — greeting-card creator.
- `/health` — local server status.

The server binds to `0.0.0.0`. Set `PORT` to change the default port 3000. Browser requests use relative paths, including API requests, so the application works behind the live-preview proxy.

## Included

- Original desktop/mobile layout logic and font assets.
- Illustrated 3D opening scene, loaders, title vectors, textures, and effects.
- Original four-question gift-finder implementation.
- All 81 answer-to-product matrix entries in the captured English-US content.
- Original product-results implementation and public content integration.
- Audio manager, soundtrack, effects, and mute control.
- Country/language dialog and translation bundles.
- Card theme and message selection, preview, animated envelope, edit/restart, and PNG export.
- Responsive scene selection and reduced-motion behaviour.
- Original landscape rotation prompt on smaller screens.

## Verification

### Confirmed in a real browser
- Desktop opening scene renders with original assets, title, fonts, and controls.
- Start action reaches question one.
- Gift-finder transitions progress through later question components during automated testing.
- Card creator: intro → theme → message → generated card → successful PNG download.
- Country/language dialog opens and presents locale choices.
- No page JavaScript errors were reported in the successful card test.

### Not fully verified
- The final gift-results step did not complete within the browser-test timeout. WebGL/scene transitions were long-running in this software-rendered environment; the cause has not been established conclusively. The original scene code is retained without the experimental timeout modifications.
- Every one of the 81 result paths has not been exercised visually.
- Native mobile sharing, audible playback, all locales, and every device/browser combination have not been tested.
- Offline operation is incomplete: uncached scene variants, media, locale content, and product records require the original public host.

Do not interpret this delivery as an independently audited pixel-perfect or fully offline rewrite.

## Files

- `server.mjs`: local HTTP server, byte-range media serving, asset caching, and read-only content gateway.
- `public/index.html`: original application entry point.
- `public/static/`: compiled frontend, CSS, fonts, audio, scene models, and texture assets.
- `public/media/`: cached CMS media.
- `data/gift-finder.json`: captured gift-finder content and complete result matrix.
- `data/global.json`: captured global content response.
- `data/responses/`: cached content queries and their public responses.
- `scripts/hydrate.py`: optional public dependency prefetcher; requires Python 3.
- `scripts/test-browser.cjs`, `scripts/test-card.cjs`, `scripts/test-flows.cjs`: browser-test scripts. Install Playwright and adjust the local require path to run outside the supplied workspace.
- `preview.png`: desktop opening screenshot from the local application.
- `test-card-export.png`: successfully generated PNG from the local card creator.

## Service boundaries

Only `/static/`, `/media/`, the public optimized-image endpoint, and read-only `/api/content` requests are forwarded. The destination host is fixed; this is not an open proxy. Mutation operations are rejected. No user accounts, payment processing, administration, or private APIs are implemented.

## Rights and deployment

The source website's brand marks, artwork, fonts, audio, and published code remain the property of their respective rights holders. Public availability does not grant redistribution or commercial-use permission. Obtain the necessary rights before public deployment. This project has no affiliation with or endorsement from Brunello Cucinelli.
