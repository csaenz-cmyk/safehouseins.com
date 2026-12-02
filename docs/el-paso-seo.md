# El Paso SEO, December 2026 — what needs the owner

Working notes from the El Paso audit (branch `staging/el-paso-seo`). What was
changed is in the commits; this file keeps what still needs a person: facts only
the agency can confirm, profiles outside the site, and the city-page question.

## 1. Licensing statements on the site

The owner holds an individual producer license. Safe House Insurance LLC's own
licenses are not documented here, and the LLC's New Mexico authorization needs
current verification (owner, 1 December 2026). An individual producer license
and the LLC's license are different authorizations, so the site no longer says
the **agency** is licensed anywhere. `tools/nap.py` keeps `LICENSE_TX = None`
and `LICENSE_NM = None`; `license_line()` names a state only once its number is
filled in.

**Changed in Staging** (EN and ES, commit "No agency-license claim..."):

| Catalog key | Said | Says now |
|---|---|---|
| `common.footer.disclaimer` (every page) | "...LLC is an independent insurance agency licensed in Texas and New Mexico." | "...LLC is an independent insurance agency based in El Paso, Texas." |
| `common.footer.tagline` | "Licensed independent agency in El Paso, Texas" | "Independent insurance agency in El Paso, Texas" |
| `home.faq.a1`, `blog.authors.editorial.bio`, `about.meta.desc` | "...licensed in Texas and New Mexico" | "...working with clients in Texas and New Mexico" |
| `home.meta.ogDesc`, `guides.hub.desc` | "A licensed independent agency in El Paso" | "An independent insurance agency in El Paso" |
| `about.where.p1`, `cities.hub.lede` | "we are licensed in Texas and New Mexico. Those two licenses are the honest boundary of what we can sell" | "we work with clients in Texas and New Mexico" |
| `about.where.p2` | "We write policies in ... Houston, Austin and Albuquerque" (unconfirmed) | "a phone call, a text and the online form work the same in Houston as on Montana Ave" |
| `cities.statePage.lede` | "Safe House Insurance is licensed in {state}" | "Safe House Insurance works with drivers across {state}" |
| `cities.places.*` (Albuquerque, Santa Fe blurbs; McAllen FAQ) | "a licensed Safe House agent, licensed in/across New Mexico"; "agencia independiente con licencia en Texas y Nuevo México" | "a Safe House agent"; "agencia independiente con oficina en El Paso" |
| `guides...new-mexico-car-insurance-requirements` | "We are licensed in both states" | "We work with drivers in both states" |
| `product...auto-insurance.faq[5]`, `...commercial-insurance.faq[5]` | "Yes — we are licensed in both states." | "Yes — we work with drivers/businesses in both states." |
| `product.ui.pnote` | "· Licensed in Texas and New Mexico" | "· Texas and New Mexico" |
| `kit.trust[3]`, `kit.proof[0]`, `investors.built.states` | "Licensed in both states" / "States licensed" | "Serving both states from our office in El Paso" / "States we serve" / "states served" |
| `lienholder.facts.agencyNote` | "Independent agency licensed in Texas and New Mexico." | "Independent insurance agency in El Paso, Texas." |
| `makes.sec.why.p` | "we are licensed in Texas and New Mexico" | "we work with drivers across Texas and New Mexico" |
| `quote.js.err.state` (form message, words only) | "we are licensed in Texas and New Mexico" | "we quote in Texas and New Mexico" |
| `cards.licensed`, `cards.licensedShort` (each agent's digital card) | "Licensed in Texas and New Mexico" / "Licensed in TX & NM" | "Independent agency · El Paso, TX" / "Independent agency" |

**Not changed, needs a decision:**

- **Privacy policy** (`locales/*/docs/privacy.html`): "Safe House Insurance
  ({{ENTITY}}) is an independent insurance agency licensed in the State of
  Texas." A legal text; change it only with the lawyer, once the LLC's Texas
  license is confirmed or not.
- **"Licensed agents", plural** — e.g. `home.agents.p` ("Licensed agents who
  quote your policy"), `quote.done.p` ("One of our licensed insurance agents"),
  the claims and payment guides ("Escrito por agentes con licencia"). True only
  if more than one person holding a license does that work. Singular "a licensed
  agent reviews your quote" is fine with the owner's license.
- `investors.market.p2` ("It takes ... licenses in two states") describes what
  the market requires, not what Safe House holds; left as is.

**What depends on the New Mexico verification.** Removing the word "licensed"
does not settle the regulatory question. "We work with clients in New Mexico"
still tells a reader the agency sells there, and that is only proper once the
LLC's authorization, the producers' licenses and the carrier appointments for
New Mexico are confirmed. Those sentences were left in place (owner's
instruction: correct once the official information is verified), listed here: These pages exist on
that basis and stand or fall with the LLC's (or its producers') New Mexico
authorization:

- 44 New Mexico city pages, `/car-insurance/new-mexico/*` (and Spanish);
- `/car-insurance/new-mexico/` state page and `/learn/new-mexico-car-insurance-requirements/`;
- 10 New Mexico blog articles (`state: nm`);
- the "Texas and New Mexico" wording in the statements above, the
  quote form's New Mexico option, and the auto and commercial FAQs "Do you
  cover New Mexico?";
- sentences that say "we" serve New Mexico, by catalog key: `about.where.p1`,
  `home.faq.a1`, `blog.authors.editorial.bio`, `blog.index.desc`,
  `about.meta.desc`, `cities.hub.desc`, `cities.hub.lede`,
  `cities.statePage.lede` (New Mexico state page), `cities.places.texas-mcallen`
  (Spanish FAQ), `guides...new-mexico-car-insurance-requirements`,
  `kit.trust[3]`, `kit.proof[0]`, `makes.sec.why.p`,
  `product.items.*.title` (five product titles "... in Texas & New Mexico"),
  `product.items.auto-insurance.faq[5]`, `product.items.commercial-insurance.faq[5]`,
  `product.ui.pnote`, `investors.meta.desc`, `investors.hero.lede`,
  `investors.built.states`, `payguide.meta.title`, `quote.js.err.state`,
  `quote.js.agent.pNM` (form text for New Mexico; also still mentions the
  "online rater"), and the New Mexico blog articles' closing lines ("Request a
  New Mexico auto insurance quote through Safe House Insurance").

Once the authorization is confirmed: fill `LICENSE_NM` (and `LICENSE_TX`) in
`tools/nap.py` and, if wanted, bring back a precise licensing line. If it is
not in force: the New Mexico pages and the form's New Mexico option need a
decision before anything is published.

## 2. Products

The agency does **not** sell life, health or disability insurance (owner,
1 December 2026). **Life** was removed from the About page's product list (EN
"Life", ES "Vida"). No other page offers those lines; the remaining mentions of
health insurance explain how MedPay/PIP sit beside a customer's own health plan.

**Surety bonds: offered** (owner, 2 December 2026). Back on the About list as
"Surety Bonds" / "Fianzas (surety bonds)". The quote form has no bond option
(its product types are car, home, renters, motorcycle and commercial), so any
future "ask about bonds" button goes to the contact page, never to the form.
Nothing on the site may say the agency issues every kind of bond or that a bond
will be approved: availability depends on the bond type and on the surety
companies the agency actually works with.

## 3. Directory listing: 1-800-INSURANCE (read 1 December 2026)

<https://www.1800insurance.com/agents/texas/el-paso/safe-house-insurance-4WYPSGR>

Exact text: *"Safe House Insurance is an independent insurance agency serving El
Paso, Texas, and nearby areas in Texas and New Mexico. They offer auto, home,
business, and life insurance through multiple carriers, providing customized
coverage options including for high-risk drivers."* Address 6065 Montana Ave Ste
C8, El Paso, TX 79925. Service area: El Paso, Texas.

- Says the agency offers **life insurance**: wrong.
- No phone number and no link to safehouseins.com.
- Its "Get a Quote" buttons go to 1-800-INSURANCE's own form, not to the agency.

**Proposed description** (New Mexico left out until it is verified):

> Safe House Insurance is an independent insurance agency based in El Paso,
> Texas. We help customers with car, home, renters, motorcycle and commercial
> vehicle insurance through the insurance companies we represent, in English or
> Spanish. We do not sell life, health or disability insurance.
> Call 915-503-1207 · Text 915-594-3777 · https://www.safehouseins.com/

**How to correct it (the owner does this; nothing was changed from here):**

1. Open the listing URL above.
2. At the bottom of the agency section: "Own this agency? **Claim this
   listing**". Claim it with the agency's email or phone, as the site asks.
3. Once claimed: replace the description with the text above; remove life from
   the products; add the phone (915-503-1207), the text line if the form allows
   one, and the website `https://www.safehouseins.com/`; keep the address exactly
   as on the Google profile.
4. If claiming does not work, write to the address the page gives,
   hello@1800insurance.com, from the agency's address: ask them to remove life
   insurance from the listing for Safe House Insurance (6065 Montana Ave Ste C8,
   El Paso, TX 79925) and to add the phone and website, quoting the URL.

## 4. Profiles to keep identical

Same legal name, address (6065 Montana Ave Ste C8, El Paso, TX 79925), call line
915-503-1207, text line 915-594-3777, hours (Mon–Fri 11am–5pm Mountain),
website `https://www.safehouseins.com/`, languages (English, Spanish) and the
same list of products everywhere. Not checked from here unless noted: these need
the owner's logins.

| Profile | Status |
|---|---|
| Google Business Profile | Updated by the owner (do not change from here) |
| 1-800-INSURANCE | Read: no phone, no website, lists life — claim it (section 3) |
| Bing Places for Business | To check |
| Apple Business Connect (Apple Maps) | To check |
| Yelp | To check |
| BBB (El Paso) | To check |
| Facebook page / Instagram | To check; add to `SAME_AS` in `tools/nap.py` once confirmed |
| Carrier agent locators (Progressive, GEICO, etc.) | To check: each carrier lists appointed agencies |
| TDI license lookup | Must match the licensed name exactly |
| Chamber of commerce / Hispanic chamber, local associations | Opportunity, if a membership exists |

## 5. City pages (not changed, recommendations only)

129 English city pages (and their Spanish twins). Measured on the built pages,
counting sentences of more than six words after replacing the city's name:

- median share of sentences that appear on no more than one other page: **5%**;
- **109 of 129** pages are under 6% (Midland 3%, Odessa 5%, Fabens 2%,
  Horizon City, San Elizario, Socorro and Sunland Park 3%);
- the best are El Paso 34%, Houston 31%, Lubbock 24%, Austin and McAllen 22%;
- `tools/dupcheck.py` keeps every pair under its 70% line (top 67.9%), partly
  because the generator varies phrasing between pages. That keeps the tool
  quiet; it does not make the pages different.

Google treats many near-identical location pages as doorway or scaled content,
and the risk falls on the whole site, El Paso included. Recommendations for when
the expansion starts (nothing deleted or noindexed now):

1. Pick the markets that matter (El Paso, Las Cruces, Midland, Odessa) and give
   each real local substance: the work that is done there, the roads, the
   vehicles, the questions customers from there actually ask, reviews from
   customers there once they exist.
2. Texas towns in El Paso County (Socorro, Horizon City, San Elizario, Fabens,
   Anthony TX) could become an "El Paso area" section of the El Paso page; New
   Mexico towns (Sunland Park, Anthony NM, Chaparral, Hatch) are never folded
   into a Texas page. Nothing is redirected or noindexed until the owner decides
   page by page. Full audit: docs/city-pages-audit.md.
3. Stop counting on phrase variation to stay under a similarity threshold.
4. A city without an office says so plainly, as the pages already do ("based
   in El Paso"); never an address there.

## 6. El Paso photograph — brief (owner chose option A, 2 December 2026)

A real, professional photograph made for Safe House: the city from Scenic Drive,
or the office at 6065 Montana Ave presented as the office. Nothing is added to
the site until the agency owns the image or holds a written commercial license.
No third-party photograph is shown as the agency's own.

**How the existing design uses it** (the Dallas page is the working example):
the photo fills the hero behind the headline; the left side fades to white
under the text, and on a phone only the middle of the frame shows, behind the
text. A composition mock with a labelled placeholder (no third-party image)
was rendered for review at 1440 and 390 px.

**Shot list for the photographer**

- Panorama from Scenic Drive at golden hour or blue hour: downtown and the
  Franklin Mountains, wide.
- Subject in the **right half** of the frame; the left 40–45% calm (sky,
  soft ground) so the headline stays legible over it.
- Deliver the full-resolution original (landscape, at least 3200 px wide).
  The site crops it to 1600×560 (`tools/photos.py`); keep the important part
  inside the middle third vertically.
- A second, quieter frame of the same view for the phone crop: nothing
  essential near the edges.
- No identifiable people, license plates or third-party logos in frame.
- Optional: the office exterior with its sign, captioned as the Safe House
  office, if the building owner allows it.

**Rights checklist before it goes on the page**

1. Written agreement: work made for hire or an assignment of copyright, or at
   least a perpetual, worldwide, commercial license for web, social and print.
2. Model or property releases if any person or private building is
   identifiable (the office building may need the landlord's permission).
3. Keep the original file and the agreement with the agency's records.
4. Credit line, if the agreement requires one, goes in `places.py`
   (`photo_credit`) and prints under the hero.
5. Put the file at `assets/cities/_incoming/texas-el-paso.jpg`, run
   `python3 tools/photos.py`, rebuild, and look at it at 1440, 960 and 390 px.

**Also to confirm:** where the Dallas and Austin hero photos
(`assets/cities/texas-dallas.webp`, `texas-austin.webp`) came from and under
what license. The repository does not record it.

## 7. New Mexico — corrections prepared, not applied

Applied only after the owner decides, once the LLC's New Mexico authorization,
the producers' New Mexico licenses and the carrier appointments are checked.

**If New Mexico is confirmed:** fill `LICENSE_NM` (and `LICENSE_TX`) in
`tools/nap.py`; the agency's licensing line can then return with its numbers.
No other text needs to change.

**If it is not in force, the minimum for the pages that stay public:**

| Where | Now | Prepared replacement |
|---|---|---|
| `home.faq.a1`, `blog.authors.editorial.bio`, `about.meta.desc` | "...working with clients in Texas and New Mexico" | "...working with clients across Texas" |
| `about.where.p1` | "we work with clients in Texas and New Mexico" | "we work with clients across Texas" |
| `cities.hub.lede`, `cities.hub.desc` | "...in Texas and New Mexico" | "...in Texas" |
| `kit.trust[3]` | "Texas & New Mexico — Serving both states from our office in El Paso." | "Texas — Serving Texas from our office in El Paso." |
| `kit.proof[0]` | "States we serve — Texas and New Mexico..." | "Where we work — Texas, with an office on Montana Ave in El Paso..." |
| `makes.sec.why.p` | "we work with drivers across Texas and New Mexico" | "we work with drivers across Texas" |
| `product.items.*.title` (5) | "... in Texas & New Mexico" | "... in Texas" |
| `product.items.auto-insurance.faq[5]`, `commercial...faq[5]` | "Yes — we work with ... New Mexico" | remove the question |
| `product.ui.pnote` | "· Texas and New Mexico" | "· Texas" |
| `quote.js.err.state`, the form's New Mexico option, `quote.js.agent.pNM` | New Mexico is quotable | form change — needs a separate decision (the form is not touched here) |
| `investors.built.states`, `investors.meta.desc`, `investors.hero.lede` | "Texas and New Mexico", "Texas–New Mexico border" | "Texas"; "on the Texas–Mexico border" |
| 44 New Mexico city pages + state page, the New Mexico guide, 10 New Mexico blog articles | public | owner's decision page by page; no automatic removal |

Spanish follows each line word for word. The no-license guide
(`/learn/car-insurance-without-a-license/`, title "...in TX & NM") says "At
Safe House Insurance, no license is required: we insure clients..." without
naming a state; if New Mexico is not confirmed, the prepared change is to say
"In Texas" in those sentences and keep the New Mexico facts (MVD) as
information only.

## 8. staging/el-paso-integracion

`staging/el-paso-seo` + `staging/sin-licencia`, merged 2 December 2026. Both
original branches are unchanged. One deliberate difference from
`sin-licencia`: the New Mexico no-license blog article keeps its Live text,
because `sin-licencia` added a new Safe House claim about New Mexico ("At Safe
House Insurance, no license is required: we insure clients...") that waits for
the New Mexico verification. The Texas article and the guide carry the
`sin-licencia` text.
