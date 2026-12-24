# Tunis 2050: The Day It Rained

An interactive 3D story about floods. Live the same storm twice: in Tunis in 2026, then in the Sponge City of 2050.

![The same storm in 2026 and 2050](docs/compare.jpg)

## What you can do

- Meet four fictional residents: Amira, Khalti Fatma, Hedi and Sami. They tell the story through notifications.
- Watch the 2026 flood rise, with links to the news reports.
- Meet Yasmine, the city AI: a jasmine flower on a machmoum, the Tunisian jasmine bouquet tied with red thread. She speaks from the corner of the screen, and worries when the maintenance stops.
- Look under the street to see how rain reaches the underground tank.
- Follow the prototype through one storm in eight steps: detect, predict, decide, warn, prepare, reroute, absorb, reuse. Each step shows what it receives, what it sends and what happens if it fails.
- Switch off maintenance and see the smart city flood again.
- Drag a line to compare 2026 and 2050 in the same storm.
- Play the mayor and choose what to build first.
- Put on a headset: stand face to face with the residents, or look down on the city like a model.

| 2026 | Under the street |
| --- | --- |
| ![Flooded streets](docs/flood.jpg) | ![Cutaway of the street](docs/inside.jpg) |

| Yasmine, the city AI | The prototype predicts the flood |
| --- | --- |
| ![Yasmine the jasmine mascot](docs/yasmine.jpg) | ![Risk map by district](docs/workflow.jpg) |

![Khalti Fatma in front of her door](docs/street.jpg)

## Run it

Open `index.html` in a recent browser. There is nothing to install. An internet connection is needed to load Three.js and the font.

Keys: `←` `→` change chapter, `Space` pauses the tour, `1` to `8` open the numbered points and steps.

## VR

Open the page from an `https` link in a headset browser, or in Chrome on an Android phone in a cardboard viewer, then choose **VR**. Point at a button and pull the trigger; squeeze the grip to recentre. VR does not work from a local file. It has been tested with a simulated headset only.

## How it is made

Plain HTML, CSS and JavaScript with [Three.js](https://threejs.org) r128. The buildings, vehicles, rain and sounds are generated in code. The wall, paving, road, door and shop surfaces come from one AI-generated image, prepared so they repeat without visible seams. Yasmine and her four expressions also come from one AI-generated image; her mouth and eyes are animated in code. The four characters start from AI-generated images, cut out and wrapped on a 3D relief so they stand, breathe and turn towards you.

| File | Role |
| --- | --- |
| `js/content.js` | All the text and sources |
| `js/world.js` | The 3D city, weather and camera |
| `js/people.js` | The four characters: images, outlines and relief |
| `js/poses.js` | Their other poses: first rain, flood, alert and 2050 |
| `js/yasmine.js` | The four expressions of Yasmine |
| `js/textures.js` | The surface images |
| `js/vr.js` | Headset mode (WebXR) |
| `js/app.js` | Chapters, notifications and controls |

The first version was a class presentation by a team of five. This version was developed with the help of Claude.

## Fact and fiction

The characters, the Yasmine AI and the 2050 city are fiction. The times, tank levels and other figures in the workflow are examples, not measurements. The 2026 floods are real:

- [Euronews, 18 September 2026](https://www.euronews.com/video/2026/09/18/torrential-rain-and-flooding-slam-tunis-forcing-schools-to-close)
- [ReliefWeb / ECHO, 21 January 2026](https://reliefweb.int/report/tunisia/tunisia-floods-catnat-media-gdacs-institut-national-de-la-meteorologie-tunisia-echo-daily-flash-21-january-2026)
- [AFP via Terra Daily, January 2026](https://terradaily.com/tunisia-flood-death-toll-rises-to-five-with-four-missing-999/)
- [Al Jazeera, 20 January 2026](https://www.aljazeera.com/news/2026/1/20/four-killed-by-floods-after-tunisias-worst-rainfall-in-70-years)
