# Blender pipeline (optional)

The game runs without Blender. It draws the pictures in `js/render/art/`, which were rendered from the models here. If those files are missing, or the player picks "Hand-drawn" in the island menu, the game uses its own drawn artwork instead.

Everything is made by local scripts. No asset service, download or texture is used. Made with Blender 5.2 LTS; set `BLENDER=/path/to/blender` if it is not on your path.

    sh assets/blender/build.sh test      # 11 style-test models: .blend, .glb, views from four sides, contact sheets
    sh assets/blender/build.sh game      # every picture the game uses, packed into js/render/art
    sh assets/blender/build.sh game 20 8 # the same with 20 samples, on 8 processes

One picture or a few: `blender -b --factory-startup -P assets/blender/scripts/build.py -- game --only b/mill`, then the same command with `game --pack`. Packing needs the other pictures, so run a full `game` build once first.

- `scripts/kit.py`: small mesh builder (boxes, walls, roofs, boats) and the palette
- `scripts/models.py`: every model, one function each
- `scripts/build.py`: stage, cameras, export, sprite packing
- `source/`: .blend files of the style test
- `../models/`: .glb files. Scale is applied, one unit is one tile, the front faces -Y in Blender
- `../renders/`: pictures from all sides, contact sheets, and `report.json` with triangle counts and sizes
