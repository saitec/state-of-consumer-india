# For agents

A report you fly through. three.js, plain modules, **no build step**. `site/` is what visitors get.

```bash
python3 build/serve.py
```

Open http://localhost:4796.

## Where things are

- `site/playbook.json`: **the report.** Stops, words and numbers.
- `site/main.js`: camera, scroll and signs. `world.js` land, `sky.js` light and weather, `kinds.js` the objects, `props.js` streets, `post.js` the lens.
- `site/weather.json`: a saved forecast, good for 16 days.
- `build/`: tools that make the data, take the pictures and run the checks.

## Rules

1. Every number comes from the report. Don't round, update or fill one in. If two disagree, ask.
2. The numbers are for all of India, not for the city they stand in. The words have to say so.
3. An object shows its real number. Thirteen stacks for thirteen months, at the right heights.
4. `serve.py` and the weather script expect to run from the top folder.
5. The page sends Open-Meteo the cities' coordinates and nothing about the visitor. Keep it like that.
6. Credits stay on the page.

## Check it

`build/use.py` takes a part: `hands`, `phone`, `calm` or `broken`. It was written for a Mac with Playwright's Chromium. Anywhere else, go through those four by hand: scroll and drag, a phone, less motion, no graphics.

## Done means

You visited every stop in both directions, by day and at night, with a clean console. A push to `main` publishes `site/`, with no check first. A second copy lives at simple-host.app and **doesn't update by itself**.
