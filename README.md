# My portfolio, along a coast road

My portfolio as a coast road you drive by scrolling. There are nine projects, each with its own stop: fountains that show water pressure, a market that sorts bank messages, a timber mill, a harbour that watches for attacks. Every stop has something you can move.

![My name in big letters on the beach](preview.jpg)

## Run it

There is nothing to install or build. The page uses JavaScript modules, so it needs a small local server:

```
python3 -m http.server 5175
```

Then open http://localhost:5175.

## What is staged

The scenes show the idea of each project, and that is all they do. They don't run the projects' own code, prices or trained models. The day of water, the bank messages, the companies, the network traffic and the eye scans are made up for the page.

## Where things are

- `index.html` and `style.css`: the page and its paper panels
- `js/main.js`: the trip, the camera and the jeep
- `js/world.js`, `js/kit.js` and `js/ink.js`: the coast, the parts it is built from, and the pen that draws it
- `js/stops/`: one file per stop
- `engine/`: the made-up day of water, the sound of the headphones stop and the drawn eye scans
- `media/`: screenshots and launch films
- `lib/`: three.js 0.188, minified, with its MIT licence

The fonts are Shantell Sans and Familjen Grotesk, from Google Fonts. If a browser can't draw 3D, the same page still works as plain panels.
