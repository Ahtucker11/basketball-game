# Basketball Fun!

Open `index.html` directly in a browser. Choose a target score and a difficulty, then press **Play** or Enter. You attack the right basket.

- Use the left and right arrows to move and the up arrow to jump.
- Hold Space and release at the white mark on the power meter. Try shooting while airborne or dunking close to the hoop.
- On a phone use the buttons beneath the court. Hold one direction while tapping Jump or Shoot.
- Pause with P, Escape or the Pause button. Press Enter after a game for a rematch.

Points earn coins for the shop. Your outfit, coins and stats stay in this browser when storage is available. The win rate counts finished matches.

## Optional browser check

The game has no build step or runtime dependencies. To run the browser test with Node 22 and Google Chrome installed, use these commands in this folder.

```sh
npm install --no-save --no-package-lock playwright
node --test tests/play.cjs
```

For a manual check, try landscape and portrait, switch tabs during play, resume, then go back to the menu and start again.
