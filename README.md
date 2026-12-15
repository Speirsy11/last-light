# Last Light — A WebGPU Space Exploration Game

Six planets orbit Umbra. Each holds a piece of a lost civilisation’s archive. Dive into a flooded city, follow luminous stags through a fungal forest and bring all six cores back to the gate before time runs out.

![The ocean and rocky islands of Thalassa beneath Umbra](docs/shore.jpg)

## About the experiment

Last Light is a **capability experiment with GPT Astra 6.3**. It began with a single question — could a browser render a convincing black hole in real time? The experiment grew into a playable solar system with custom WebGPU shaders, animated wildlife, Blender models and a timed story.

The game runs locally. It needs no AI service, API key or account. Its depiction of black holes and supernovae is science fiction.

## Play

[Download the game](https://raw.githubusercontent.com/Speirsy11/last-light/main/index.html) by saving the linked file as `index.html`, then open it in a WebGPU-capable browser with hardware acceleration enabled. All game assets are embedded in that file.

If your browser restricts local files, clone the repository and run this command from its root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000). If WebGPU is unavailable, the game offers a puzzle edition with still backgrounds.

- **Explore freely** starts on Thalassa without a countdown. Follow the arrow to the shore conch, then head offshore and dive.
- **Story run** gives you 60 minutes to recover every core and return to Umbra.
- **Emergency run** gives you 15 minutes for the same mission.

Progress saves in the current browser when local storage is available. The timed modes use a real deadline, so closing the tab won’t pause the countdown.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Move or run | WASD, hold Shift to run |
| Look around | Drag or use the arrow keys. Double-click to capture the mouse and press Esc to release it |
| Hover or swim up | Space |
| Dive or swim down | C |
| Send sonar or capture a nearby recording | Q |
| Interact | E |
| System map or archive log | M or L |
| Hide the HUD or toggle fullscreen | H or F |

Touch controls include a movement stick, drag to look and contextual action buttons.

## Field guide

| World | What to look for |
| --- | --- |
| Pyre | Watch the pressure cycle on volcanic heat exchangers. |
| Sirocco | Find the sun’s bearing among wind-carved sandstone towers. |
| Thalassa | Follow the lights down to the City of Bells. Lit stations replenish oxygen. |
| Aureon | Ride above the ground to unfurl sails beneath floating islands. |
| Rime | Keep an ice lens in your sights until its beam comes into focus. |
| Vesper | Carry pollen from small green flowers to pink orchids. |

| Thalassa | Aureon | Vesper |
| --- | --- | --- |
| ![The underwater city](docs/fort.jpg) | ![The floating islands](docs/scene4.jpg) | ![Stags in the Violet Wood](docs/scene6.jpg) |

## Build and edit

The checked-in `index.html` is generated. Edit the source files, then run `python3 expedition.py` from the repository root. The build uses only the Python standard library.

- [Base game](last-light-classic.html) contains the orbital renderer, mission state, story, audio and fallback puzzles.
- [Movement](walk.js), [interface](walk.html), [field interactions](worlds.js) and [diving](dive.js) handle exploration.
- [Landscape](landscape.js) and [reef](reef.js) place the terrain and models.
- [WebGPU renderer](gpu-land.js), [surface shader](surface.wgsl) and [ocean shader](ocean.wgsl) handle lighting, reflections, animation and underwater scattering.

### Blender assets

[Last-Light.blend](models/Last-Light.blend) contains 51 editable models. The build reads the packed geometry from [meshes.json](models/meshes.json). Blender is optional unless you change the models.

To export saved Blender edits, use a Python environment with `bpy` installed. The library was generated with Python 3.13 and `bpy==5.3.1`.

```sh
python models/export.py
python models/validate.py
python expedition.py
```

Keep object names and the `Pigment` and `Surface` attributes intact. Running [sculpt.py](models/sculpt.py) regenerates the full library from [marine.py](models/marine.py), [worlds.py](models/worlds.py) and its own geometry definitions. **It overwrites the Blender file and packed meshes**, so save custom edits separately first.

### Browser checks

With Node.js and npm installed, run the following in a WebGPU-capable environment.

```sh
npm ci
npx playwright install chromium
npm test
npm run benchmark
```

The tests simulate a six-world route, check the win and timeout endings, and exercise touch interactions and saved progress. The benchmark samples each world at 1280 × 800. Set `CHROMIUM_PATH` to use a specific Chromium executable.
