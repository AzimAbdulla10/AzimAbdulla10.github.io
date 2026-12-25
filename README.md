# My portfolio, as a quiet coast road

The same idea as my coast road portfolio with the play taken out. A white model stands in the dark under one lamp, and a yellow jeep drives past nine projects as you scroll. Yellow marks what you can move, or the answer.

![My name in white letters under one lamp, and the yellow jeep on the road](preview.jpg)

## Run it

There is nothing to install or build. The page uses JavaScript modules, so it needs a small local server:

```
python3 -m http.server 5176
```

Then open http://localhost:5176.

## What is staged

The scenes show the idea of each project, and that is all they do. They don't run the projects' own code, prices or trained models. The day of water, the bank messages, the companies, the network traffic and the eye scans are made up for the page.

## Where things are

- `index.html` and `style.css`: the page and its words
- `js/main.js`: the trip, the camera and the jeep
- `js/light.js`: the lamp, the shadows and the headlights
- `js/world.js` and `js/kit.js`: the coast, and the parts everything is built from
- `js/stops/`: one file per stop
- `engine/`: the made-up day of water, the sound of the headphones stop and the drawn eye scans
- `media/`: screenshots and launch films
- `lib/`: three.js 0.188, minified, with its MIT licence
- `fonts/`: Overpass, with its open font licence

The typeface is Overpass. It comes from the letters on highway signs. If a browser can't draw 3D, the same page still works as plain text.
