![State of Consumer Apps in India](media/opening.gif)

# State of Consumer India

**A report you fly through.** India is a real 3D map, and every number is an object standing in a city.

### [Open the map](https://state-of-consumer-india-saitec.sai.simple-host.app/)

**Hosted version:** https://saitec.github.io/state-of-consumer-india/ · **Cloud artifact version:** https://claude.ai/artifact/9gHeCjVQMAzCpqm4Mu5uTq

```text

                 ......:
                 :.......::::..:
                  :............:
                  ...........:
                  :..........:
                    ::......::
                    :........
                   :...........:
                  :.............:
                :...............                            :::.:
               ..........o Gurugram                      :.......::
          :..........................::::       .:     :........::
          :....Jaipur o....................::::::..:..........:
           :.........................o Varanasi.:  :.........:
             ...................................        :....
       :.........................................     :....:
      Ahmedabad o................................:      :.:
         :.......................................:       :
           :..: :............o Nagpur........:
                :...........................:
          Mumbai o.......................:
                 ......................:
                 :..........o Hyderabad
                  .................:
                  :.............:
                   :...........:
                    :...........
                Bengaluru o....o Chennai                 :
                      .........                          :
                       ........
                       :o Kochi
                        :...:
                         ::

        10 cities. 1 report. Scroll to fly between them.
```

![Flying from India into Jaipur, Gurugram and Varanasi](media/flight.gif)

```text
======================================================================
  01   WHY PUT A REPORT ON A MAP
======================================================================
```

Reports are full of good numbers that nobody remembers.

"UPI handled 24.7 billion payments in November" is a huge deal. In a PDF, it's a line on page 14. You nod, you scroll, it's gone.

So we tried something else. What if the number was a thing? What if you could fly to Mumbai and stand in front of thirteen stacks of coins, one for each month, and just see them grow?

```text
  UPI payments, in billions. In Mumbai, these are real stacks.

  Nov 25 ooooooooooooooooooooooooooooooooooooooooo 20.5
  Dec    ooooooooooooooooooooooooooooooooooooooooooo 21.6
  Jan 26 ooooooooooooooooooooooooooooooooooooooooooo 21.7
  Feb    ooooooooooooooooooooooooooooooooooooooooo 20.4
  Mar    ooooooooooooooooooooooooooooooooooooooooooooo 22.6
  Apr    ooooooooooooooooooooooooooooooooooooooooooooo 22.4
  May    oooooooooooooooooooooooooooooooooooooooooooooo 23.2
  Jun    ooooooooooooooooooooooooooooooooooooooooooooo 22.7
  Jul    ooooooooooooooooooooooooooooooooooooooooooooooo 23.7
  Aug    ooooooooooooooooooooooooooooooooooooooooooooooooo 24.5
  Sep    oooooooooooooooooooooooooooooooooooooooooooooooo 24.1
  Oct    ooooooooooooooooooooooooooooooooooooooooooooooooooo 25.5
  Nov    ooooooooooooooooooooooooooooooooooooooooooooooooo 24.7
```

The spark was [a demo by Daniel Vogel](https://x.com/EpicVogel/status/2135074158677557334) that built a whole place out of code. We had a great 2D report open in the other tab. Putting the two together felt obvious.

```text
======================================================================
  02   THE FIRST VERSION WAS SLOPPY
======================================================================
```

It worked. It also looked like a school project.

The light was flat. The numbers sat in little white boxes floating over the map. You could read them, but you didn't want to be there.

So we stopped looking at maps and started looking at photos. A noodle stall in a wet alley. A snow hut with one warm window. A rally car in heavy rain. Very different pictures, same trick: cold air, a few warm lamps, and wet ground that doubles every light.

That became the rule for everything:

```text
   cold air  +  warm lamps  +  wet ground  +  a bit of dust
   --------------------------------------------------------
              = you want to stay and look around
```

The white boxes went. Now each number is a lit sign on a steel post, standing in the scene like everything else. Fog rolls in front of it. Rain runs down the lens over it.

```text
======================================================================
  03   THE LAND IS REAL
======================================================================
```

The hills come from real elevation data. The daytime colour is a NASA satellite picture. The lights at night are the actual lights of India, also seen from space.

We cheat in one place. India is about 3,000 km tall and its hills are tiny next to that, so we lift them. Otherwise the Western Ghats would look like a wrinkle.

Everything else is built by code when the page opens. The coins, the crates, the sundial, the autorickshaws, the street lamps, the skylines. There isn't a single 3D model file in here. The whole thing, pictures included, is about 12 MB.

| | |
|---|---|
| ![Jaipur](media/jaipur.jpg) | ![Varanasi](media/varanasi.jpg) |
| **Jaipur.** The phone takes 5.8 hours of every day. | **Varanasi.** Astrology has overtaken dating. |
| ![Mumbai](media/mumbai.jpg) | ![Bengaluru](media/bengaluru.jpg) |
| **Mumbai.** UPI now handles 824 million payments a day. | **Bengaluru.** Good-morning messages built a ₹386 crore company. |
| ![Hyderabad](media/hyderabad.jpg) | ![Kochi](media/kochi.jpg) |
| **Hyderabad.** Micro dramas now outnumber OTT apps. | **Kochi.** Most AI apps on the charts make pictures. |

```text
======================================================================
  04   IT KNOWS WHAT TIME IT IS
======================================================================
```

This is our favourite part.

Open the map at noon and India is in sunlight. Open it at 3 am and you get city lights and a dark sea. We work out where the sun and moon really are, for each city, at that minute. Even the shape of the moon is right.

![One day over India](media/day.gif)

Then there's weather. The map carries a forecast for every city it visits, and checks for a fresher one when it opens. If it's raining in Kochi, it rains in Kochi. The ground gets wet, lamps start to reflect, drops land on the lens.

The newest layer is everything small that moves. A spark flies ahead of you to the next city. Coins throw gold when they land. Raindrops splash where they hit. Petals float on the river in Varanasi, and the last stop sets off fireworks over the cities you just visited. Drag your cursor across a big number and it melts a little. The ideas come from Ethan Chiu's write-up of The Spark on Codrops, rebuilt for this map.

Don't like today's sky? Click the clock in the corner and pick your own. Here's Mumbai at 4 pm going through all six.

![Mumbai in six kinds of weather](media/weather.gif)

```text
======================================================================
  05   THE LOADING SCREEN IS THE OPENING SHOT
======================================================================
```

A map like this takes a few seconds to build. Normally you'd get a spinner.

We wanted the wait to be the best bit. So you start above the clouds, at night. A hole burns open over the middle of India. The title lights up letter by letter and throws rays into the haze. By the time you've read it, the map is ready, and the clouds pull apart to let you in.

The catch is that building the map keeps the browser busy, and a busy browser drops frames. So the opening runs in its own lane:

```text
   lane 1   [ load land ][ build cities ][ warm up ]----> map
   lane 2   [ clouds ~~~~~ title ~~~~~ rays ~~~~~~~ ]---> hand over
            0 s                                      about 7 s
```

Lane 1 can sweat as much as it likes. The clouds in lane 2 never notice.

```text
======================================================================
  06   YOUR SCROLL IS THE CAMERA
======================================================================
```

At first, a button moved you from city to city. It was fine. But it felt like watching a video.

Now your scroll flies the camera. Scroll a little and you lift off. Keep going and you dive through cloud into the next city. Scroll back and you go home the way you came.

```text
      India                                      India at night
        o                                              o
         \          .-.         .-.         .-.        /
          \        /   \       /   \       /   \      /
           '.    .'     '.   .'     '.   .'     '.  .'
             '--'         '-'         '-'         '-'
            Jaipur     Gurugram    Varanasi      . . .
```

Getting this smooth took ages. There was a tiny jerk in the middle of every dive, and nobody could say where it came from. So we wrote a small tool that measures the camera on every single frame.

It found the problem straight away. The camera sways very slightly when it's resting, so the view feels alive. In cities it sways more than it does over the country. And exactly halfway down, the code flipped from one amount to the other. One frame. Your eye catches it even when you can't name it.

Now it blends from one to the other, and the bump is about a fifth of what it was.

```text
======================================================================
  07   MAKING IT READABLE
======================================================================
```

For a while it looked amazing and taught you nothing. People flew around, said wow, and couldn't tell you a single number.

So the bottom of the screen got its own job. Every stop has a headline that says the point, two or three lines of context, and a small key called "What you are looking at". One coin is 25 crore payments. One stack is one month. Now the coins mean something.

While you fly, the text steps out of the way. When you land, it comes back. At the end you get the five numbers worth remembering, and you can tap any of them to fly back.

```text
======================================================================
  08   THINGS THAT BROKE
======================================================================
```

A short list, because this is the part people usually leave out.

- **We drew the country eleven times.** To avoid stutter, the page draws every city once before you see it. It was also drawing all of India each time, and the graphics chip gave up. Now each warm-up is the size of a postage stamp.
- **The signs ate the numbers.** We taught the signs to line up in rows, and stored that in something called `rows`. The report also keeps its numbers in `rows`. Every hover label went blank.
- **The signs swapped places.** Crowded signs used to push each other around until April stood where July should be. Now they always stay in the same order as the things they name.
- **One lost file froze everything.** If the connection blinked while loading, the page waited forever. Now it tries again on its own.

Each of these now has a small check in the `build` folder, so it can't quietly come back.

```text
======================================================================
  09   PUT YOUR OWN REPORT ON THE MAP
======================================================================
```

This is really why it exists. The map doesn't know anything about consumer apps. The whole report is one file, `site/playbook.json`. Each stop is a place, a sentence and some numbers:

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

The numbers for this report are written in `build/build_pb.py`. Copy a stop you like and change it.

```text
======================================================================
  10   RUN IT
======================================================================
```

```bash
python3 build/serve.py
```

Open http://localhost:4796. Nothing to install, nothing to build. To host it, put the `site` folder anywhere that serves files.

The saved forecast lasts 16 days. This gets a new one:

```bash
python3 build/weather.py
```

```text
site/
  index.html      the page and the reading panel
  playbook.json   the report. change this one
  main.js         camera, scroll, signs
  first.js        the opening clouds and title
  world.js        land, sea, cities at night
  sky.js          sun, moon, weather
  kinds.js        coins, crates, towers and friends
  props.js        streets, skylines, signs
  surface.js      wear, wet ground, dust
  post.js         fog, focus, rain on the lens
  spark.js        sparks, smoke, petals, fireworks, splashes, and the cursor's heat
build/            tools that make the data, take the pictures and run the checks
media/            the pictures on this page
```

The tools in `build` that take pictures and run checks need Python, [uv](https://docs.astral.sh/uv/) and ffmpeg.

When the page opens it asks Open-Meteo for current weather, sending only the coordinates of the cities on the map.

```text
======================================================================
  CREDITS
======================================================================
```

- **The report:** "State of consumer apps in India 2026" by Vatsal Sanghvi, 1811 Labs. Every number is for all of India. Each city was picked to suit its story.
- **Weather:** [Open-Meteo](https://open-meteo.com), CC BY 4.0
- **Land:** Terrain Tiles on AWS for height, NASA Blue Marble for colour, NASA Black Marble for night lights
- **Borders, rivers and cities:** DataMeet and Natural Earth
- **3D:** [three.js](https://threejs.org), MIT

More to watch: [the opening](media/opening.mp4) and [the flight](media/flight.mp4) as video.

Made by [Saitec](https://github.com/saitec).

**Guides:** [How to change something](CONTRIBUTING.md) · [notes for agents](AGENTS.md) · [whose work we use](THIRD-PARTY.md)
