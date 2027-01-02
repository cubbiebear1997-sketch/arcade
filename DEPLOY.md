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

## Traffic counter

The arcade page counts visits and game opens with Abacus (abacus.jasoncameron.dev), a free hit counter that needs no account. Settings are in `CONFIG` in `index.html` (`counter`, `counterNs`, `showVisits`). New games are counted automatically once they are in `GAMES`. To see the totals, open https://cubbiebear1997-sketch.github.io/arcade/#stats. Opening that page also stops counting that browser, so Adam's own visits stay out of the numbers.

The traffic page shows visits today, the last 7 and 14 days, first-time visitors, where visitors came from, how many opened a game or clicked through to Substack, and opens per game. To label where a link was posted, add `?from=<place>` to the arcade address, for example `https://cubbiebear1997-sketch.github.io/arcade/?from=linkedin`. Counting began Dec 30, 2026; daily and source numbers began that evening.

## Email signup

Visitors can join the email list without leaving the arcade. A pop-up shows Substack's own signup form (`CONFIG.embed`). The list is its own Substack publication, Cubbiebear Arcade (cubbiebeararcade.substack.com, `CONFIG.list`), so arcade signups get game news only and not the finance newsletter. Membership and the code stay on Adaptive Asset Analytics (`CONFIG.substack`, `CONFIG.codePost`). It opens from the "New games by email" strip above the lineup, the button in the game player bar, the list section at the bottom, and a "Liking this one?" box that appears once after `CONFIG.nudgeAfter` seconds of play (180 by default; 0 turns it off). The box never shows again in a browser that opened the form or clicked "No thanks". The traffic page counts how often the form was opened from each place.

## Start here row

The Free Play shelf opens with a "Start here" row of three games for first-time visitors. Pick the games and their one-line pitches in `CONFIG.startHere` in `index.html`. The row hides while someone is searching or filtering.

## Result cards and daily challenges

`share/cbshare.js` draws the result card a player can save, copy or post, and gives every game the same daily seed (one day for everyone, Chicago time). Each game that uses it keeps its own copy at `games/<id>/cbshare.js`, loaded with a plain script tag before the game code, so a game folder still works when copied out of the arcade. After changing the master, copy it over each game's copy.

A game opens a card with `CBShare.open({ id, game, headline, sub, big, bigLabel, stats, text, theme, daily })`. The card links to `?from=share#play-<id>`, so visits from shared cards show as their own source on the traffic page, which also counts daily challenges started, cards opened and cards saved or posted.

Games with a card: Conference Wars (end screen; daily challenge), American Real Estate Empire (sidebar, promotions, bankruptcy; five-year daily deal in its own save slot), World Tour Golf (round scorecard; Daily 3). Card only, no daily yet: Saturday Dynasty (retirement, firing and the career wrap-up), The Circuit (Legacy panel), Road to Williamsport (end-of-summer ledger), Peak Season (end screen).
