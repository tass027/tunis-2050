# Tunis 2050: The Day It Rained

An interactive 3D story about floods. Live the same storm twice: in Tunis in 2026, then in the Sponge City of 2050.

![The same storm in 2026 and 2050](docs/compare.jpg)

## What you can do

- Meet four fictional residents: Amira, Khalti Fatma, Hedi and Sami. They tell the story through notifications.
- Watch the 2026 flood rise, with links to the news reports.
- Look under the street to see how rain reaches the underground tank.
- Switch off maintenance and see the smart city flood again.
- Drag a line to compare 2026 and 2050 in the same storm.
- Play the mayor and choose what to build first.

| 2026 | Under the street |
| --- | --- |
| ![Flooded streets](docs/flood.jpg) | ![Cutaway of the street](docs/inside.jpg) |

![Amira waiting for the bus](docs/street.jpg)

## Run it

Open `index.html` in a recent browser. There is nothing to install. An internet connection is needed to load Three.js and the font.

Keys: `←` `→` change chapter, `Space` pauses the tour, `1` to `6` open the numbered points.

## How it is made

Plain HTML, CSS and JavaScript with [Three.js](https://threejs.org) r128. The buildings, textures, rain and sounds are generated in code. The four characters start from AI-generated images, cut out and wrapped on a 3D relief so they stand, breathe and turn towards you.

| File | Role |
| --- | --- |
| `js/content.js` | All the text and sources |
| `js/world.js` | The 3D city, weather and camera |
| `js/people.js` | The four characters: images, outlines and relief |
| `js/app.js` | Chapters, notifications and controls |

The first version was a class presentation by a team of five. This version was developed with the help of Claude.

## Fact and fiction

The characters, the Yasmine AI and the 2050 city are fiction. The 2026 floods are real:

- [Euronews, 18 September 2026](https://www.euronews.com/video/2026/09/18/torrential-rain-and-flooding-slam-tunis-forcing-schools-to-close)
- [ReliefWeb / ECHO, 21 January 2026](https://reliefweb.int/report/tunisia/tunisia-floods-catnat-media-gdacs-institut-national-de-la-meteorologie-tunisia-echo-daily-flash-21-january-2026)
- [AFP via Space Daily, January 2026](https://www.spacedaily.com/reports/Tunisia_flood_death_toll_rises_to_five_with_four_missing_999.html)
- [Al Jazeera, 20 January 2026](https://www.aljazeera.com/news/2026/1/20/four-killed-by-floods-after-tunisias-worst-rainfall-in-70-years)
