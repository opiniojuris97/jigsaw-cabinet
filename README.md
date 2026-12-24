# Jigsaw cabinet

A jigsaw puzzle game that runs in the browser. It has 40 illustrated puzzles, from 12 to 216 pieces, and can cut a new one from your own picture.

- Drag a piece to move it. Click or tap it to turn it 90 degrees clockwise.
- True neighbours join by themselves when they are close and turned the same way.
- Each drag is one move and turning is free. The fewer moves you use, the higher the score.
- Choose a plywood, velvet or metal table.

Scores, unfinished puzzles and your own pictures stay in your browser. Nothing is uploaded.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page and styles |
| `scenes.js` | Paints the 40 pictures |
| `game.js` | Cutting, table, rules and score |
| `fonts/` | Caprasimo and Figtree, under the SIL Open Font License |

There is no build step. To run it locally, open `index.html`.
