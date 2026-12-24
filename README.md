![State of Consumer Apps in India](media/opening.gif)

# State of Consumer India

A report you fly through. India is a real 3D map, and every number is an object standing in a city: coin stacks in Mumbai, lamps on the river in Varanasi, crates in Gurugram.

Scroll to fly in.

![Flying from India into Jaipur, Gurugram and Varanasi](media/flight.gif)

## It knows what time it is

Open it at noon and India is in sunlight. Open it at 3 am and you see the city lights. The sun and moon are where they really are, and each city gets its own weather from the forecast.

![One day over India](media/day.gif)

You can also pick the sky yourself. This is Mumbai at 4 pm, clear, overcast, in rain, in a storm, in fog and in dust.

![Mumbai in six kinds of weather](media/weather.gif)

## The places

| | |
|---|---|
| ![Jaipur](media/jaipur.jpg) | ![Varanasi](media/varanasi.jpg) |
| **Jaipur.** The phone takes 5.8 hours of every day. | **Varanasi.** Astrology has overtaken dating. |
| ![Mumbai](media/mumbai.jpg) | ![Bengaluru](media/bengaluru.jpg) |
| **Mumbai.** UPI now handles 824 million payments a day. | **Bengaluru.** Good-morning messages built a ₹386 crore company. |
| ![Hyderabad](media/hyderabad.jpg) | ![Kochi](media/kochi.jpg) |
| **Hyderabad.** Micro dramas now outnumber OTT apps. | **Kochi.** Most AI apps on the charts make pictures. |

Better in motion: [the opening](media/opening.mp4) and [the flight](media/flight.mp4) as video.

## Run it

```bash
python3 build/serve.py
```

Then open http://localhost:4796. There is nothing to install or build. To host it, upload the `site` folder anywhere that serves files.

## Put another report on the map

The whole report is one file, `site/playbook.json`. Each stop is a place, a sentence and some numbers:

```json
{
  "id": "mumbai", "place": "Mumbai", "names": ["मुंबई", "MUMBAI"],
  "lon": 72.95, "lat": 19.05, "why": "Where UPI is run from",
  "kind": "coins", "big": "824 million a day", "unit": "billion payments",
  "head": "UPI now handles 824 million payments a day",
  "text": "India made 24.7 billion UPI payments in November 2026.",
  "rows": [{ "label": "Oct 2026", "value": 25.5 }, { "label": "Nov 2026", "value": 24.7 }]
}
```

`kind` decides what gets built:

| kind | What stands there | Good for |
|---|---|---|
| `coins` | stacks of coins | money or payments over time |
| `crates` | stacked crates | orders, units sold |
| `steps` | a stepwell that climbs | steady growth |
| `towers` | buildings, with last year's height marked | companies, before and after |
| `dial` | a stone sundial | a share of the day |
| `crowd` | lamps, pawns, screens or easels | counting two or three groups |
| `train` | 100 coaches | a percentage |
| `phones` | phones across the country | a national total |

This report's own numbers are written in `build/build_pb.py`. Copy its stops as a starting point.

## Keep the weather fresh

`site/weather.json` holds 16 days of forecast. This fetches a new one:

```bash
python3 build/weather.py
```

A hosted copy also asks Open-Meteo for the current forecast when it opens, sending only the coordinates of the cities on the map. With no forecast it still follows the real sun and moon.

## How it works

- `first.js` draws the opening clouds and title in a worker, so they keep moving while the map loads.
- `world.js` builds the land from real elevation, satellite colour and night lights.
- `sky.js` works out the sun, moon and weather for each place.
- `kinds.js` and `props.js` build the objects, the streets and the skylines. There are no 3D model files.
- `surface.js` and `post.js` add wet ground, wear, fog, focus and rain on the lens.
- `main.js` ties the camera to your scroll.

The scripts in `build` that take pictures and run checks need Python, [uv](https://docs.astral.sh/uv/) and ffmpeg. `build/fetch.py` downloads the map sources again, and `build/bake.py` turns them into the images in `site`.

## Credits

- Report: "State of consumer apps in India 2026" by Vatsal Sanghvi, 1811 Labs. Every number is for all of India. Each city was picked to suit its story.
- Weather: [Open-Meteo](https://open-meteo.com), CC BY 4.0
- Elevation: Terrain Tiles on AWS
- Satellite colour and night lights: NASA Blue Marble and Black Marble
- State borders: DataMeet. Rivers and cities: Natural Earth.
- 3D: [three.js](https://threejs.org), MIT

Made by [Saitec](https://github.com/saitec).
