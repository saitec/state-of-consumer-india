# Changing something

## A word or a number

Open [`site/playbook.json`](site/playbook.json), press the pencil and change what's between the quote marks. A number needs its source in the pull request.

## Common jobs

| I want to | Go to |
|---|---|
| Change what a stop says | `site/playbook.json` |
| Change what stands there | `site/kinds.js` |
| Change streets and signs | `site/props.js` |
| Change light and weather | `site/sky.js` |
| Refresh the saved forecast | the command below |

```bash
python3 build/weather.py
```

## Look at it

```bash
python3 build/serve.py
```

Open http://localhost:4796. Go to the stop you changed, then the one before and the one after: things from one can show in the next.

A push to `main` is live on GitHub Pages in a minute or two. The copy at simple-host.app has to be updated separately.

## If a bad version goes live

`git revert <commit>` and push. The old version comes back the same way the bad one arrived.

## You see this, do that

| You see | Do |
|---|---|
| It never opens | A comma or quote is missing in `playbook.json` |
| The weather looks old | Run the forecast command, then commit `site/weather.json` |
| It crawls | Try a real graphics card before changing anything |
