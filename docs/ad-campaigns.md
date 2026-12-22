# Ad campaigns: who came from an ad, and where they left

Two halves. **This site counts**; the **AMS creates the campaigns and shows the
numbers**. A campaign is only a code in the ad's link — nothing has to be
created on the site for it to start counting.

## The link

```
https://www.safehouseins.com/quote?utm_source=facebook&utm_medium=paid&utm_campaign=ad1&utm_content=english
https://www.safehouseins.com/es/quote?utm_source=facebook&utm_medium=paid&utm_campaign=ad1&utm_content=spanish
```

`utm_campaign` is the campaign's code (lowercase letters, digits, `-`, `_`, up
to 60), `utm_content` the version. `&type=car` (`home`, `renters`, `moto`,
`business`, `commercial`) opens the form with that product already chosen. Any
other page of the site works too: the visit keeps its code while it moves.

## What is counted

One row per visit in D1 `ad_visits` (`server/visits.js`, table made on first
use). A visit is one browser tab: the same person coming back tomorrow is a
second visit.

| Field | Meaning |
|---|---|
| `visits` | arrived from the ad |
| `opened` | saw the form |
| `started` | gave a first answer |
| `submitted` | sent the request (after the server confirmed it) |
| `left` | did not send it, and nothing heard for 30 minutes |
| `active` | not sent, but heard from in the last 30 minutes |
| `called`, `texted` | pressed a call or text link |

`visits = submitted + left + active`. For each screen, `reached` is how many
visits saw it and `left` how many ended there. A screen with an empty name
means the visit never opened the form.

Not counted: a browser with Global Privacy Control or Do Not Track, one that
stores nothing, link-preview robots, and someone who dials the number shown in
the ad without opening the page. So the count is a little under the clicks the
ad platform reports. No name, answer, IP address or browser is stored; rows are
deleted after 400 days. The request carries the same tags separately
(`origin_json`, and the AMS callback's UTM lines).

## The contract with the AMS

`GET https://www.safehouseins.com/api/ad-stats`, header `x-site-secret` with the
value the two already share (`AMS_DOCS_SECRET` here, `WEB_DOCS_SECRET` there).
From the AMS's **server**, never from its page. Optional `from`, `to`
(`YYYY-MM-DD`, El Paso days; the default is the last 30) and `campaign`.

- without `campaign`: `{ v:1, from, to, updatedAt, campaigns:[{ campaign, visits, opened, started, submitted, called, texted, active, left }] }`
- with it: `{ v:1, from, to, updatedAt, campaign, totals, versions:[{ content, lang, source, …counts }], days:[{ day, …counts }],
  screens:[{ step, label, reached, left }], screensByVersion:{ <content>: screens }, products:[{ product, …counts, screens }] }`

401 wrong secret, 503 not configured. Screens come in the order of the form.

## Tests

```
node --test server/test/visits.test.mjs
NODE_PATH=/opt/node22/lib/node_modules node tools/adsbrowser.js
```
