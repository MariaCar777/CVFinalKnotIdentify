# What To Test
Sources: https://playwright.dev/docs/api/class-page · https://playwright.dev/docs/evaluating

- Status reaches "Ready" (OpenCV + model loaded) with no console errors.
- Each sample photo produces a result; the expected knot is in the top-3.
- The page stays responsive while identifying (requestAnimationFrame keeps ticking).
- Worker heap does not grow across 20 identifications.
- Log entries survive a reload; Reset app data empties the log.
