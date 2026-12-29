# Morning Brief

Data for the Morning Brief Android app.

- `brief.json`: the newest brief
- `past/`: earlier briefs, by date
- `check.mjs`: checks a brief before it is published
- `voice/make.mjs`: makes the spoken version. GitHub Actions runs it for every new brief and keeps the file in the `voice` release
- `version.json` and `MorningBrief-*.apk`: the newest app
