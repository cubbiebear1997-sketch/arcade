# Adding a game to the Cubbiebear Arcade

Deploy only when Adam says to.

1. Put the game in `games/<id>/` with an `index.html` (plus any js/css/data files it loads by relative path). A phone build goes in `games/<id>-phone/`.
2. Add one entry to the `GAMES` list near the bottom of `index.html`:
   `{"id":"<id>","t":"Title","c":"college|baseball|golf|sports|tycoon|history|money","s":"f|o","beta":0,"feat":0,"era":"...","b":"One or two sentence blurb","m":0,"ph":0}`
   - `s`: `"f"` Free Play (names any real league, team, school, event or company; nothing sold) or `"o"` Originals.
   - `m`: `1` makes it members-only (needs the Substack code). Originals only.
   - `ph`: `1` if a `-phone` folder exists.
3. Test: load the game, click around, check the browser console for errors. Check it opens from the arcade card.
4. Commit and push to `main`. GitHub Pages republishes in about a minute: https://cubbiebear1997-sketch.github.io/arcade/

The member code is checked as a SHA-256 hash (`CONFIG.passHash` in `index.html` and in `games/expositions/index.html`). To rotate it, hash the new code in uppercase, replace both, and update the "Your Cubbiebear Arcade code" post and the paid welcome email on Substack.
