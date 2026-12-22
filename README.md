# Future UI

Twelve full-screen science fiction interfaces that run in the browser. Each one is driven by a real simulation or real data, so every panel on a screen reacts to the same underlying state.

Live at https://kyleinspires.github.io/futureui

| Station | What is actually running |
| --- | --- |
| Helm | JPL orbital elements, a Lambert solver and a launch window chart for any pair of planets |
| Core | Coupled equations for a matter and antimatter reactor that can breach |
| Tremor | Today's earthquakes from the USGS, with wave travel times to real stations |
| Astro | A few thousand real stars in 3D, route finding, and a colour and brightness filter |
| Aegis | Tactical combat with intercept solutions and a fixed power budget |
| Vitals | A layered body scan tied to one physiology model |
| Cortex | A neural network training live, with its loss landscape |
| Psi | The time-dependent Schrödinger equation, with measurement and walls you can draw |
| Grid | A 3D city with routed traffic and a power grid whose frequency responds to load |
| Vortex | Atmospheric jets and storms from the vorticity equation |
| Babel | Spectrum tuning and a cipher solver that really breaks each message |
| Hyper | The six regular four-dimensional solids, rotated and sliced |

## Controls

`F` full screen, `←` `→` change station, `M` sound, `A` autopilot, `H` index, `?` guide.

Every small panel is a control. Point at one and the bar at the bottom says what it does, then click it or drag inside it: drag Mars round its orbit, turn a heart by hand, close a road, squeeze a particle. On a phone, tap it, drag sideways, or press for a moment and then drag any way. A quick swipe still scrolls the page.

Leave a station alone for twelve seconds and the autopilot takes over, which makes any of them suitable for a wall display. Add `?embed=1` to a station's address to hide the navigation bar.

## On a phone

Every station has its own upright layout, chosen when the page opens. The main view stays pinned at the top, tabs jump between the panels below it, and the arrow beside the tabs gives the main view the whole screen. Turning the phone sideways puts the two side by side. Add `?view=phone` or `?view=desk` to a station's address to force either layout.

## Running it

There is no build step and there are no dependencies. Open `index.html`, or serve the folder with any static server. A current version of Chrome, Edge, Firefox or Safari with WebGL 2 is needed for Core, Vitals, Psi and Grid.

## Adding a station

1. Copy a file in `screens/` and give it a new name.
2. Add an entry to `core/catalog.js`. The index and the navigation pick it up from there.
3. Add a 16:9 picture named after the station in `assets/posters/`, and an upright one (390:560) in `assets/posters/phone/`.

`core/ui.js` provides the shared pieces: canvases, the animation loop, a 3D orbit camera, WebGL helpers, strip charts, sound, sliders and the autopilot.

`core/deck.js` provides the walls of small instruments. A deck is a grid of cells that share one canvas:

```js
FX.deck('#panel',{frame:'corner',cols:[1,1],rows:[1,2]},[
  {t:'Speed',v:()=>ship.speed.toFixed(1),at:[0,0],d(g,w,h){FX.V.line(g,0,0,w,h,history)},
   ax:'y',h:'drag to set the throttle',p(x,y,w,h){ship.throttle=1-FX.V.u(y,h)},gy:()=>ship.throttle},
]);
```

`t` is the title, `v` the value beside it, `at` is `[column, row, column span, row span]`, and `d` draws the cell. `p` runs when the cell is pressed, dragged and released, with the same coordinates as `d`, then a phase (0 down, 1 move, 2 up) and whether the pointer has travelled. `ax` is `'x'`, `'y'` or `'xy'` for a drag and is left out for a click, `h` says what it does, and `gx` or `gy` draw a small slider when the drawing itself does not show the setting. Give every cell something real to change. Add `n` to redraw only every nth frame. `FX.V` holds the drawing parts: bars, gauges, dials, tapes, strips, scrolling images and polar plots. Each cell should read the station's own state, never invented numbers.

The phone layout is set up in `FX.mount`, where `m` lists the main view and the tabs:

```js
FX.mount({id:'helm',m:{hero:['#sky'],size:'46%',tabs:[['Route','.pick'],['Ship','#dkL']]}});
```

## Data and credits

- Earthquakes: US Geological Survey, fetched live when Tremor opens. A recorded sample is used if that fails.
- Coastlines: Natural Earth, public domain.
- Plate boundaries: Bird (2003), via fraxen/tectonicplates, ODC-BY.
- Stars: HYG Database v4.1 by astronexus, CC BY-SA 4.0. `assets/data/stars.js` is a reduced copy and keeps that licence.
- Constellation figures: d3-celestial by Olaf Frohn, BSD-3.
- Orbital elements: E. M. Standish, JPL.
- Typefaces: Saira, Oxanium, Martian Mono, Big Shoulders, Jura, Chakra Petch, Antonio, Tektur, Sometype Mono, Rajdhani, Barlow Condensed, Kode Mono and Michroma, all under the SIL Open Font License.
