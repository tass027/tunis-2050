<div align="center">

<img src="docs/readme/banner.svg" alt="Tunis 2050: The Day It Rained" width="100%">

<br>

![JavaScript](https://img.shields.io/badge/JavaScript-No%20build-7c3aed?style=flat-square&logo=javascript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGL-a855f7?style=flat-square&logo=threedotjs&logoColor=white)
![WebXR](https://img.shields.io/badge/WebXR-VR%20mode-d946ef?style=flat-square)
![GitHub Pages](https://img.shields.io/badge/Deployed%20on-GitHub%20Pages-ec4899?style=flat-square&logo=github&logoColor=white)

**An interactive 3D story about floods: live the same storm twice, in Tunis in 2026 and in the Sponge City of 2050.**

[Overview](#overview) · [Features](#features) · [Screenshots](#screenshots) · [Chapters](#chapters) · [How it works](#how-it-works) · [Getting started](#getting-started) · [Fact and fiction](#fact-and-fiction) · [Roadmap](#roadmap) · [Author](#author)

[Enter the city](https://tass027.github.io/tunis-2050/) · [Report a bug](https://github.com/tass027/tunis-2050/issues)

</div>

---

## Overview

Tunis 2050 is a 3D story that runs in the browser, on computers and phones. The visitor lives one storm twice: first in 2026, when the streets flood and the bus never comes, then in 2050, in a city built to absorb the rain. Four fictional residents tell the story through notifications.

**Problem.** Floods come back every year, but the solutions are often explained with technical words that make them hard to picture.

**Solution.** Let people walk through the flood, look under the street, follow a prototype step by step, and then decide as the mayor.

<div align="center">

<img src="docs/readme/metrics.svg" alt="Project at a glance" width="100%">

<br><br>

<img src="docs/screenshots/compare.jpg" alt="The same storm in 2026 and in 2050" width="100%">

</div>

## Features

<div align="center">

<img src="docs/readme/features.svg" alt="Main features" width="100%">

</div>

| Feature | Description |
|---|---|
| Two storms | The water rises in 2026, and the city drains it in 2050. Drag a line to compare both in the same rain. |
| Residents | Amira, Khalti Fatma, Hedi and Sami change pose and expression with the weather, the flood and the alert. |
| Yasmine | The city AI, a jasmine flower on a machmoum, the Tunisian bouquet tied with red thread. She guides the visitor from the corner of the screen. |
| Under the street | A cutaway shows how rain goes through the paving, the sand and the gravel to the underground tank. |
| Prototype | One storm in eight steps. Each step shows what it receives, what it sends and what happens if it fails. |
| Maintenance switch | Stop the maintenance and the smart city floods again. |
| Mayor | A limited budget and one question: what do you build first? |
| VR mode | Stand face to face with the residents, or look down on the city like a model (experimental). |

## Screenshots

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/flood.jpg" alt="Flooded streets in 2026"><br><sub>2026: the streets fill with water</sub></td>
    <td width="50%" valign="top"><img src="docs/screenshots/bus-stop.jpg" alt="Amira at the flooded bus stop"><br><sub>Amira waits for a bus that never comes</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/yasmine.jpg" alt="Yasmine, the city AI"><br><sub>2050: Yasmine, the AI that watches over the city</sub></td>
    <td width="50%" valign="top"><img src="docs/screenshots/workflow.jpg" alt="Risk map by district"><br><sub>Predict: the risk map, district by district</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/alert.jpg" alt="Amira receives the alert"><br><sub>Warn: the alert arrives six hours early</sub></td>
    <td width="50%" valign="top"><img src="docs/screenshots/inside.jpg" alt="Cutaway of the street"><br><sub>Inside: the tank under the street</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/shop.jpg" alt="Sami in front of his shop"><br><sub>Sami keeps his shop dry</sub></td>
    <td width="50%" valign="top"><img src="docs/screenshots/street.jpg" alt="Khalti Fatma in front of her door"><br><sub>Khalti Fatma in front of her door</sub></td>
  </tr>
</table>

## Chapters

| Chapter | Year | What happens |
|---|---|---|
| Meet | 2026 | Four people, one storm |
| 2026 | 2026 | The day it rained |
| 2050 | 2050 | A city that drinks the rain, and Yasmine |
| Inside | 2050 | Under the street, from the roof to the tank |
| Street | 2050 | One street, five ideas |
| Workflow | 2050 | The prototype, step by step |
| Limits | 2050 | What could go wrong without maintenance |
| Compare | Both | The same storm, twice |
| Decide | 2050 | You are the mayor |

## How it works

<div align="center">

<img src="docs/readme/workflow.svg" alt="The prototype, step by step" width="100%">

</div>

1. **Sensors** under the streets report the water level and the blocked drains.
2. **Yasmine** crosses them with the weather and the height of each street, then proposes a plan.
3. A **person** reads the plan, changes it if needed and approves it.
4. Everyone gets the **alert**, with or without a smartphone, while the teams empty the tanks and move the buses.
5. The **roofs, paving and tanks** absorb the rain, and the water is reused the next day.

The buildings, vehicles, rain and sounds are generated in code. The characters, Yasmine and the surfaces start from AI-generated images. The characters are cut out and wrapped on a 3D relief, so they stand, breathe and turn towards the visitor.

### Tech stack

| Area | Technologies |
|---|---|
| 3D | Three.js r128, WebGL, custom GLSL shaders, bloom |
| Interface | HTML, CSS, JavaScript, without a framework |
| Sound | Web Audio API |
| VR | WebXR |
| Hosting | GitHub Pages |

## Getting started

**Prerequisites**

- A recent browser
- An internet connection, to load Three.js and the font

```bash
# Clone the repository
git clone https://github.com/tass027/tunis-2050.git
cd tunis-2050
```

Then open `index.html`. There is nothing to install or build.

### Controls

| Key | Action |
|---|---|
| `←` `→` | Change chapter |
| `Space` | Pause or resume the tour |
| `1` to `8` | Open the numbered points and steps |

### VR mode

Open the [online version](https://tass027.github.io/tunis-2050/) in a headset browser, or in Chrome on an Android phone in a cardboard viewer, then choose **VR**. Point at a button and pull the trigger; squeeze the grip to recentre. VR needs an `https` link and has only been tested with a simulated headset.

## Project structure

```
tunis-2050/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── content.js             # all the text and sources
│   ├── world.js               # 3D city, weather and camera
│   ├── app.js                 # chapters, notifications and controls
│   ├── vr.js                  # headset mode
│   ├── people.js              # the four residents
│   ├── poses.js               # their poses: first rain, flood, alert, 2050
│   ├── yasmine.js             # the four expressions of Yasmine
│   └── textures.js            # surface images
└── docs/                      # screenshots and README pictures
```

## Fact and fiction

The characters, the Yasmine AI and the 2050 city are fictional. The times, tank levels and other figures in the prototype are examples, not measurements. The 2026 floods are real:

- [Euronews, 18 September 2026](https://www.euronews.com/video/2026/09/18/torrential-rain-and-flooding-slam-tunis-forcing-schools-to-close)
- [ReliefWeb / ECHO, 21 January 2026](https://reliefweb.int/report/tunisia/tunisia-floods-catnat-media-gdacs-institut-national-de-la-meteorologie-tunisia-echo-daily-flash-21-january-2026)
- [AFP via Terra Daily, January 2026](https://terradaily.com/tunisia-flood-death-toll-rises-to-five-with-four-missing-999/)
- [Al Jazeera, 20 January 2026](https://www.aljazeera.com/news/2026/1/20/four-killed-by-floods-after-tunisias-worst-rainfall-in-70-years)

## Roadmap

- [ ] French and Arabic versions
- [ ] A voice for Yasmine
- [ ] A budget game for the mayor
- [ ] Test with a real VR headset

## Contributing

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push the branch: `git push origin feature/your-feature`
5. Open a Pull Request.

## Author

**Tasnim Elmehrabi** · [GitHub](https://github.com/tass027) · [LinkedIn](https://www.linkedin.com/in/tasnim-elmehrabi/)

The first version was a class presentation by a team of five.
