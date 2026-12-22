# Business insurance on /quote — one questionnaire for every business coverage

December 2026. Status: **built and tested on Staging (`staging/cotizador-negocios`).
Not on Live.** The AMS side for the new `business` line is a change on a local
AMS branch that has not been pushed or deployed.

## 1. What changed for a visitor

`/quote` (and `/es/quote`) has a sixth card, **Business** (*Negocio*). It and
**Commercial vehicle** open the same questionnaire:

1. what kind of business it is and the state (TX or NM);
2. the coverages, several at once — general liability, BOP, workers' comp,
   professional liability (E&O), commercial property, commercial vehicles,
   cyber, umbrella, tools and equipment (inland marine), employment practices
   (EPLI), or "not sure — help me choose". The ones usually asked for by that
   kind of business are listed first with a note; none is ticked for them;
3. the business, its owners, what it does, where, and its size — **asked once,
   whatever was ticked**;
4. one short screen per coverage ticked, only for those. A BOP brings the
   liability screen and the building and values screens, the same ones general
   liability and property use, so nothing is asked twice;
5. insurance history and start date, then a **review** of every answer with an
   Edit button per screen;
6. the quote form's own contact step, consents and Send — unchanged.

Commercial vehicle opens with *Commercial vehicles* already ticked; more
coverages can be added. **Trucking** is no longer a line of its own: it is
commercial vehicles with "for hire" use or a tractor, which brings the trucking
screen (authority, USDOT/MC, cargo, filings, hazmat).

Every answer is saved on the device as it is typed (localStorage, key
`shq-biz-v1`, 30 days) and offered back on the first screen of `/quote` next
time. Consents are never saved. Sending clears it. There is no price and no
promise of one anywhere: an agent prices these, company by company.

## 1b. Nobody is lost over one answer (22 December 2026)

The owner's rule: in business, commercial vehicles, home and renters a missing
answer never stops the visitor. **Cars and motorcycles keep their required
fields.** A blank is let through; the `missing` screen asks for all of them once
more before the review; the review marks what is still blank with **Add**; and
the request is sent anyway with the list in `form.missingAnswers`. The agent
page and the AMS `layout` open with **"Still to ask the customer"**. A value
that looks wrong (a two-digit year) is pointed out once, and a second Continue
goes on with it. Name, last name, phone and email stay required: without them
nobody can answer the request. A home's disclosure still has to be accepted.

Also added that day:

- **Plain facts** (`facts`, business only): "I have employees", "I use vehicles
  for work"… Each names coverages *to review with the agent* (`FACTS` in
  `tools/bizquote_data.py`). They are suggestions: nothing is ticked until the
  visitor taps "Add the suggested ones".
- **USDOT look-up** (`dot`, vehicles only): `/api/usdot?n=` (`server/usdot.js`)
  reads the FMCSA company census (public data, data.transportation.gov). The
  visitor confirms the company before anything is filled in; `dotRecord` tells
  the agent what was found. If the service does not answer, they continue.
- **Current policy**: a photo or file, on the contact step and on the
  confirmation. It waits in the browser until the request has its number, then
  uses the client-documents upload with the note `Current policy for quote
  request SH-…`, which is how the agent page links it. Optional.
- **Layout**: named steps, "Your request" and a help card beside the form from
  1100 px; on a phone the steps are a row and the summary opens from a button.

An answer counts only while its question is on screen (`val()` in the engine):
change "we own the building" to "no fixed location" and the building's value is
neither asked nor sent. `tools/formcases.js` checks this and the other mistakes
found on 22 December 2026.

## 2. Where it lives

| Piece | File |
| --- | --- |
| The questions, their order and conditions | `tools/bizquote_data.py` (`python3 tools/bizquote_data.py` checks it) |
| Words, both languages | `locales/{en,es}/bizquote.json` |
| The screens (no framework) | `tools/bizquote/engine.js`, `engine.css` |
| Build | `tools/genbizquote.py` → `assets/quote-biz.{en,es}.js` (schema + words + engine, ~26 KB gzipped, loaded only when Business or Commercial vehicle is picked) and `server/biz-schema.js` (English labels for the server and the agent page) |
| `/quote` itself | `quote.html`: the card, the `biz` step, the resume offer, `bizPayload()`; `tools/genlocale.py` block `bizsrc` names the script with its version |
| Server | `server/lines.js` (`business`, `AMS_GATED_LINES`), `server/quote-request.js` (shape check, coverages in the notice), `server/agent.js` (`bizSections`), `server/customer-email.js` |
| Tests | `server/test/business.test.mjs`; `tools/bizbrowser.js` (browser); `tools/amsbridge.mjs` (site + AMS in memory) |

`genbizquote` runs before `genlocale` in the rebuild loop.

## 3. What is sent and where it goes

```
/quote ── Business or Commercial vehicle ──► questionnaire ──► contact + consents
   POST /api/quote-request  line = 'commercial'  (commercial vehicles only)
                                 or 'business'   (anything else)
   form = { firstName, lastName, phone, email, businessName, street, city, state, zip,
            source, preferredLanguage, notes, submittedAt, sms consent fields,
            bizVersion, coverageCodes:[…], coveragesRequested:[English names],
            business:{…}, operations:{…}, location:{…}, size:{…}, gl:{…}, property:{…},
            wc:{…}, pl:{…}, cyber:{…}, auto:{…}, umbrella:{…}, equipment:{…}, epli:{…}, history:{…},
            owners:[…], wcClasses:[…], commercialVehicles:[…], commercialDrivers:[…],
            currentPolicies:[…], claimList:[…] }
```

The AMS copy (`server/quote-ams.js`) also carries `layout`
(`server/biz-layout.js`). It holds the same answers in the questionnaire's
order: one section per screen, each answer under its English question, money
formatted, lists as numbered items, and anything the schema no longer knows under
`other`. The AMS shows it as it comes, so labels and order live only in
`tools/bizquote_data.py`.

Only questions that were shown are sent. Option values are in English in both
languages; only the labels are translated. The lists are not called `drivers`,
`vehicles` or `coverages`, which the AMS reads as a car quote.

The server checks: a known line; `coverageCodes` a non-empty list of known
codes; every value a plain value, a section of plain values, or a list (≤ 30)
of items of plain values; 48 KB at most; the usual name, phone, email,
consent, idempotency, Turnstile and hourly limits.

| Step | Connected? | Tested how |
| --- | --- | --- |
| Saved in D1 with the consent wording | **Yes** | `business.test.mjs`, `bizbrowser.js` against the local server |
| Notice to the agency (number, name, line, **coverage names only**) | **Yes** | `business.test.mjs` checks no business answer, address, phone or email is in it |
| Agent page `/agent/requests/<id>`, laid out by screen with the questions' words | **Yes** | `business.test.mjs` |
| Customer confirmation names "Business insurance" / "Seguro para negocios" | **Yes** (when `CUSTOMER_CONFIRMATION=1`) | `business.test.mjs` |
| Copy to the AMS, line `commercial` | **Yes, as the commercial line always was** — the production AMS shows the answers flattened ("payroll: 310000 · …") | `amsbridge.mjs` against the production AMS code (commit 4179d29), in memory — **not against the live AMS** |
| Copy to the AMS, line `business` | **No — needs the AMS change.** Held back until `AMS_REQUEST_LINES=1` | `amsbridge.mjs`: refused by the production code, accepted by the branch |
| Panel (Solicitudes) | Lists it like any request (it reads `line`) | not separately tested |

### The AMS change (not deployed)

AMS repo, branch `claude/web-request-lines`, commit `1d6f7be` on top of
`9bec062` (the eight request lines): `functions/web-quote.js` learns
`business: 'business insurance'`, puts the coverages asked for in the row's
summary and in a *Coverages requested* detail, and keeps up to 30 list items
(25 vehicles fit). `tests/test_web_quote.mjs`: 76 ok. Then, and only then,
`AMS_REQUEST_LINES=1` on the site. See `docs/ams-request-lines.md`.

Not built: the AMS shows the questionnaire's answers as flattened text under
their field names. Laying them out by screen in the AMS, like the site's agent
page does, is further work there.

## 4. Privacy

- Google Analytics gets `quote_start` and `quote_submit` with `product` =
  `business` or `commercial` and nothing else from the form: no answer, no
  name, no request number (`tools/trackbrowser.js` walks the whole
  questionnaire on the real host name and checks).
- Never asked: SSN, FEIN, owners' dates of birth, bank or card numbers. A
  driver's licence number is optional. Those are collected at binding.
- The copy on the device holds the answers, not the consents, and is removed
  when the request is sent or after 30 days. Its card says so. On a shared
  computer someone else on the same browser could resume it — the same as any
  half-filled form; the offer has a "start over" button that deletes it.

## 5. Old links

`/request?line=gl|bop|wc|pl|property` now opens `/quote?type=business&cov=…`
and `?line=trucking` opens `/quote?type=commercial&cov=trucking`. The landing
pages under `/business-insurance/` and `/texas/el-paso/business-insurance/`
link straight there; their URLs, titles, canonicals, hreflang and content are
unchanged. `/request` keeps Mexico tourist auto and mobile homes. The server
still accepts the six old line names from a page cached before the change.

## 6. Open questions for the owner

- **Markets — confirmed.** The owner confirmed on 2026-12-17 that the agency
  has markets for every coverage offered, including cyber, umbrella, EPLI and
  tools & equipment.
- Liquor liability, crime/fidelity and surety bonds are not in the
  questionnaire (the research lists their questions in section 4.8 of
  `docs/business-quote-research.md`).
- Resuming on **another device** would need drafts kept on the server (a link
  by email). Not built.

## 7. Research

`docs/business-quote-research.md`: what Hiscox, The Hartford and NEXT publish
about their quote flows, with a source per finding and its limits (the insurer
sites could not be fetched directly from the session; findings come from search
extracts of their own pages), the official TX and NM workers' comp sources, and
the full question bank. No insurer's code, wording or design was used, and no
question in the questionnaire is attributed to an insurer.

## 8. The questions

Generated from `tools/bizquote_data.py`. **R** asked again if left blank (1b), **C** conditional
(shown or required only when stated), **O** optional. A screen with a
condition is skipped unless it holds.

#### start — Tell us about your business

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| What kind of business is it? (`industry`) | select | R |  |
| Where is the business based? (`state`) | pills | R |  |

#### facts — What applies to your business? (business only)

| Question | Kind | | When |
| --- | --- | --- | --- |
| Facts about the business (`facts`) | checks | O |  |

#### dot — USDOT look-up (vehicles only)

| Question | Kind | | When |
| --- | --- | --- | --- |
| USDOT number (`usdot`) | text | O | moved here from trucking |
| What the FMCSA record said (`dotRecord`) | filled in by the form | O | only once confirmed |

#### business — The business

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Type of business entity (`entity`) | select | R |  |
| Legal name of the business (`legalName`) | text | R | label changes when entity = Sole proprietor |
| Doing business as (DBA) (`dba`) | text | O |  |
| Year the business started (`yearStarted`) | year | R |  |
| Years of experience the owners have in this industry (`experience`) | int | C | required when yearStarted within 3 years |
| Website or social media page (`website`) | text | O |  |
| Business phone (`bizPhone`) | phone | O |  |
| Business email (`bizEmail`) | email | O |  |

#### owners — Who owns the business?

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Owners, partners and officers (`owners`) | list | R |  |
| &nbsp;&nbsp;↳ Full name (`name`) | text | R |  |
| &nbsp;&nbsp;↳ Title (`title`) | text | O |  |
| &nbsp;&nbsp;↳ Ownership % (`ownership`) | pct | O |  |
| &nbsp;&nbsp;↳ Phone (`phone`) | phone | O |  |
| &nbsp;&nbsp;↳ Email (`email`) | email | O |  |

#### operations — What you do, in detail

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Describe what the business does (`description`) | textarea | R |  |
| Industry code (NAICS) (`naics`) | text | O |  |
| Main trade (`trade`) | select | C | shown when industry in (Construction or contracting, Landscaping or lawn care) |
| Share of work that is residential (%) (`residentialPct`) | pct | C | shown when industry in (Construction or contracting, Landscaping or lawn care) |
| Kind of work (`workMix`) | pills | C | shown when industry in (Construction or contracting, Landscaping or lawn care) |
| Number of seats (`seats`) | int | O | shown when industry = Restaurant, bar or food service |
| Cooking (`cooking`) | select | C | shown when industry in (Restaurant, bar or food service, Food truck or catering) |
| Is there a hood with a fire suppression system over the cooking? (`hood`) | ynu | C | shown when (industry in (Restaurant, bar or food service, Food truck or catering)) and (cooking = Fryers, grills or open flame) |
| Share of sales from alcohol (%) (`alcoholPct`) | pct | C | shown when industry in (Restaurant, bar or food service, Food truck or catering) |
| Open after midnight? (`lateHours`) | yn | O | shown when industry = Restaurant, bar or food service |
| Does any of your work involve these? (`hazards`) | checks | C | shown when coverage: gl or bop or wc or pl or property or cyber or umbrella or equipment or epli or advice; required when coverage: gl or bop or wc or umbrella or advice |

#### location — Where the business is

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Street address (`street`) | text | R |  |
| Suite or unit (`unit`) | text | O |  |
| City (`city`) | text | R |  |
| ZIP code (`zip`) | zip | R |  |
| Your space (`premises`) | select | R |  |
| Is the mailing address the same? (`mailingSame`) | yn | R |  |
| Mailing street address (`mailStreet`) | text | C | shown when mailingSame = No |
| Mailing city (`mailCity`) | text | C | shown when mailingSame = No |
| Mailing state (`mailState`) | usstate | C | shown when mailingSame = No |
| Mailing ZIP code (`mailZip`) | zip | C | shown when mailingSame = No |
| Do you have other locations? (`otherLocations`) | yn | R |  |
| Other locations (`otherLocationsList`) | textarea | C | shown when otherLocations = Yes |
| Do you work or have employees outside Texas and New Mexico? (`outOfState`) | yn | R |  |
| Which states? (`outOfStateWhere`) | text | C | shown when outOfState = Yes |
| Share of revenue from those states (%) (`outOfStatePct`) | pct | O | shown when outOfState = Yes |

#### size — Size of the business

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Revenue in the last 12 months (`revenueLast`) | money | C | required when coverage: gl or bop or wc or pl or property or cyber or umbrella or equipment or epli or advice |
| Expected revenue in the next 12 months (`revenueNext`) | money | C | required when coverage: gl or bop or wc or pl or property or cyber or umbrella or equipment or epli or advice |
| Full-time employees (`employeesFull`) | int | R |  |
| Part-time employees (`employeesPart`) | int | R |  |
| Total yearly payroll (`payroll`) | money | C | required when coverage: wc or epli |
| Do you hire subcontractors? (`subs`) | yn | C | shown when coverage: gl or bop or wc or pl or property or cyber or umbrella or equipment or epli or advice; required when coverage: gl or bop or wc or umbrella or advice |
| What you pay subcontractors in a year (`subsCost`) | money | C | shown when subs = Yes |
| Do subcontractors give you their certificates of insurance? (`subsCerts`) | pills | C | shown when subs = Yes |

#### gl — General liability

Screen shown when: coverage: gl or bop or umbrella

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Liability limits (`glLimit`) | select | C | shown when coverage: gl or bop; required when coverage: gl or bop |
| Do customers or the public come to your location? (`visitors`) | ynu | C | shown when not (premises in (No fixed location — mobile or at job sites)) |
| About how many visitors? (`visitorsCount`) | select | C | shown when visitors = Yes |
| Do you work at customers' homes, businesses or job sites? (`offsite`) | yn | R |  |
| Do you make, sell, install or distribute physical products? (`products`) | yn | R |  |
| Do you only sell products that other companies make? (`resellOnly`) | yn | C | shown when products = Yes |
| Does your business name or logo appear on any product? (`ownBrand`) | ynu | C | shown when products = Yes |
| What products? (`productsDesc`) | textarea | C | shown when products = Yes |
| Are any of them made or bought outside the U.S.? (`imported`) | ynu | C | shown when products = Yes |

#### space — Your building or space

Screen shown when: (coverage: bop or property) and (premises in (We own the building, We lease or rent the space))

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Do you need to insure the building itself? (`needBuilding`) | yn | R |  |
| Are the outside walls made of wood or wood framing? (`wallsWood`) | ynu | R |  |
| Is the roof held up by wood beams or joists? (`roofWood`) | ynu | C | shown when wallsWood = No |
| Are the outside walls solid brick, block or concrete? (`masonryWalls`) | ynu | C | shown when (wallsWood = No) and (roofWood = No) |
| Are the floors and the roof poured or reinforced concrete? (`concrete`) | ynu | C | shown when (wallsWood = No) and (roofWood = No) and (masonryWalls = Yes) |
| Construction class (worked out from your answers) (`construction`) | select | O | never asked: worked out from the answers above |
| Year the building was built (`yearBuilt`) | year | R |  |
| Total square feet of the building (`sqftTotal`) | int | R |  |
| Square feet you occupy (`sqftUsed`) | int | O | shown when premises = We lease or rent the space |
| Number of stories (`stories`) | int | R |  |
| Year the roof was last replaced (`roofYear`) | year | C | required when needBuilding = Yes |
| Roof type (`roofType`) | select | O |  |
| Updates to wiring, plumbing or heating and air (`updates`) | text | O | shown when yearBuilt < 2000 |
| Fire sprinklers (`sprinklers`) | select | R |  |
| Fire alarm (`fireAlarm`) | select | R |  |
| Burglar alarm (`burglarAlarm`) | select | R |  |
| Nearest fire hydrant (`hydrant`) | select | O |  |
| Is any part of the building empty or unused? (`vacant`) | yn | R |  |
| Other businesses in the building (`neighbors`) | text | O |  |

#### values — What you want to insure

Screen shown when: coverage: bop or property

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Cost to rebuild the building (`buildingValue`) | money | C | shown when needBuilding = Yes |
| Value of your business property (`bppValue`) | money | R |  |
| Improvements you paid for in the space (`improvements`) | money | O | shown when premises = We lease or rent the space |
| Coverage for lost income if you have to close after a covered loss? (`businessIncome`) | ynu | R |  |
| Deductible (`propDeductible`) | select | R |  |
| Coverage for equipment breakdown (A/C, coolers, machines)? (`equipmentBreakdown`) | ynu | O |  |
| Coverage for food spoilage? (`spoilage`) | ynu | O | shown when industry in (Restaurant, bar or food service, Food truck or catering) |
| Mortgage company or lender (`lienholder`) | text | O | shown when needBuilding = Yes |
| Do you keep cash or high-value items on site overnight? (`cash`) | yn | O |  |

#### wc — Workers' compensation

Screen shown when: coverage: wc

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Workers' comp today (`wcTx`) | select | C | shown when state = TX |
| Does the business need a Construction Industries Division (CID) license? (`wcNmCid`) | ynu | C | shown when state = NM |
| Employees by kind of work (`wcClasses`) | list | R |  |
| &nbsp;&nbsp;↳ Kind of work (`job`) | text | R |  |
| &nbsp;&nbsp;↳ Employees (`count`) | int | R |  |
| &nbsp;&nbsp;↳ Total yearly payroll (`payroll`) | money | R |  |
| &nbsp;&nbsp;↳ State where they work (`where`) | select | R |  |
| Should the owners be covered? (`wcOwners`) | select | R |  |
| Do subcontractors give you their own workers' comp certificates? (`wcSubCerts`) | pills | C | shown when subs = Yes |
| Any employees under 18? (`wcMinors`) | yn | R |  |
| Does anyone work higher than 15 feet? (`wcHeights`) | yn | R |  |
| Do you use a PEO or leased employees? (`wcPeo`) | yn | O |  |
| Do you hire seasonal or temporary workers? (`wcSeasonal`) | yn | O |  |
| Experience mod, if you know it (`wcMod`) | text | O |  |
| Do you have a written safety program? (`wcSafety`) | yn | O |  |

#### pl — Professional liability (E&O)

Screen shown when: coverage: pl

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Your profession (`profession`) | select | R |  |
| Professional services or advice you provide (`services`) | textarea | R |  |
| Professional licenses or certifications (`licenses`) | text | O |  |
| Do you use written contracts with clients? (`contracts`) | pills | R |  |
| Your largest client's share of revenue (`largestClient`) | select | R |  |
| Largest single project or contract (`largestJob`) | money | O |  |
| Do you have professional liability now? (`plCurrent`) | yn | R |  |
| Retroactive date on your current policy (`retroDate`) | date | O | shown when plCurrent = Yes |
| Do you know of any mistake, complaint or situation that could lead to a claim? (`circumstances`) | yn | R |  |
| Tell us what happened (`circumstancesDesc`) | textarea | C | shown when circumstances = Yes |
| Limit per claim (`plLimit`) | select | R |  |

#### cyber — Cyber liability

Screen shown when: coverage: cyber

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| About how many records with personal information do you keep? (`records`) | select | R |  |
| Do you keep any of these? (`sensitive`) | checks | R |  |
| Do you accept credit or debit cards? (`cards`) | yn | R |  |
| Are payments processed by an outside payment company? (`cardsOutside`) | ynu | C | shown when cards = Yes |
| Multi-factor login on email and remote access? (`mfa`) | select | R |  |
| Are backups made at least weekly and kept separate from your network? (`backups`) | ynu | R |  |
| Antivirus or endpoint protection on every computer? (`endpoint`) | ynu | O |  |
| Do employees get training on phishing and scams? (`training`) | yn | O |  |
| Do you confirm by phone before changing where you send payments? (`wireCheck`) | ynu | R |  |
| Any data breach, ransomware or payment fraud in the last 3 years? (`incident`) | yn | R |  |
| Tell us what happened (`incidentDesc`) | textarea | C | shown when incident = Yes |
| Limit (`cyLimit`) | select | R |  |

#### autoUse — How you use your vehicles

Screen shown when: coverage: auto

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Main use of the vehicles (`autoUse`) | select | R |  |
| What kinds of vehicles? (`autoKinds`) | checks | R |  |
| Where do they go? (`autoStates`) | checks | R |  |
| Do any vehicles cross into Mexico? (`mexico`) | yn | R |  |
| Liability limit (`autoLimit`) | select | R |  |
| Do employees drive their own cars for work errands? (`hiredNonOwned`) | yn | O |  |

#### trucking — Your trucking operation

Screen shown when: (coverage: auto) and ((autoUse = Hauling goods for others for pay (for-hire)) or (autoKinds includes Tractor (semi)))

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Operating authority (`authority`) | select | R |  |
| MC number (`mc`) | text | O |  |
| What do you haul? (`cargo`) | checks | R |  |
| Cargo coverage (`cargoLimit`) | select | R |  |
| Filings you need (`filings`) | checks | O |  |
| Any hazardous materials that need placards? (`hazmat`) | yn | R |  |

#### vehicles — Your vehicles

Screen shown when: coverage: auto

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Vehicles (`commercialVehicles`) | list | R |  |
| &nbsp;&nbsp;↳ Year (`year`) | year | R |  |
| &nbsp;&nbsp;↳ Make (`make`) | text | R |  |
| &nbsp;&nbsp;↳ Model (`model`) | text | R |  |
| &nbsp;&nbsp;↳ VIN (`vin`) | text | O |  |
| &nbsp;&nbsp;↳ Type (`type`) | select | R |  |
| &nbsp;&nbsp;↳ Gross vehicle weight (`gvw`) | select | C | shown when not (@type in (Car or SUV)) |
| &nbsp;&nbsp;↳ Ownership (`owned`) | select | R |  |
| &nbsp;&nbsp;↳ Mortgage company or lender (`lienholder`) | text | O | shown when @owned in (Financed, Leased) |
| &nbsp;&nbsp;↳ ZIP code where it is parked (`garageZip`) | zip | R |  |
| &nbsp;&nbsp;↳ How far it goes from there (`radius`) | select | R |  |
| &nbsp;&nbsp;↳ Coverage (`physical`) | select | R |  |
| &nbsp;&nbsp;↳ What it is worth today (`value`) | money | C | shown when @physical = Liability plus damage to the vehicle |

#### drivers — Who drives them

Screen shown when: coverage: auto

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Drivers (`commercialDrivers`) | list | R |  |
| &nbsp;&nbsp;↳ First name (`firstName`) | text | R |  |
| &nbsp;&nbsp;↳ Last name (`lastName`) | text | R |  |
| &nbsp;&nbsp;↳ Date of birth (`dob`) | date | R |  |
| &nbsp;&nbsp;↳ Where the license was issued (`licState`) | select | R |  |
| &nbsp;&nbsp;↳ License number (`licNumber`) | text | O |  |
| &nbsp;&nbsp;↳ Commercial driver license (CDL)? (`cdl`) | yn | R |  |
| &nbsp;&nbsp;↳ Years driving with a CDL (`cdlYears`) | int | C | shown when @cdl = Yes |
| &nbsp;&nbsp;↳ Accidents or tickets in the last 3 years (`incidents`) | select | R |  |

#### umbrella — Commercial umbrella

Screen shown when: coverage: umbrella

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Umbrella limit (`umbLimit`) | select | R |  |
| Any liability claim over $100,000 in the last 5 years? (`umbClaims`) | yn | R |  |

#### equipment — Tools and equipment

Screen shown when: coverage: equipment

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Total value of tools and equipment (`eqTotal`) | money | R |  |
| Most valuable single item (`eqLargest`) | money | O |  |
| Items worth more than $5,000 (`eqList`) | textarea | O |  |
| Where are they kept overnight? (`eqOvernight`) | checks | R |  |
| Any tools or equipment stolen in the last 3 years? (`eqTheft`) | yn | R |  |
| Do you rent or borrow equipment from others? (`eqRented`) | yn | O |  |

#### epli — Employment practices

Screen shown when: coverage: epli

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Employees who left in the last 12 months (`epliLeft`) | int | R |  |
| Do you have a written employee handbook? (`epliHandbook`) | yn | R |  |
| Who handles hiring and HR? (`epliHr`) | select | R |  |
| Any complaint or claim from an employee in the last 5 years? (`epliClaims`) | yn | R |  |
| Tell us what happened (`epliClaimsDesc`) | textarea | C | shown when epliClaims = Yes |
| Do you expect layoffs in the next 12 months? (`epliLayoffs`) | yn | O |  |

#### history — Insurance history and start date

| Question | Kind | R/C/O | Condition |
|---|---|---|---|
| Does the business have insurance today? (`insuredNow`) | yn | R |  |
| Current policies (`currentPolicies`) | list | C | shown when insuredNow = Yes |
| &nbsp;&nbsp;↳ Coverage (`line`) | select | R |  |
| &nbsp;&nbsp;↳ Insurance company (`carrier`) | text | R |  |
| &nbsp;&nbsp;↳ Renews on (`expires`) | date | O |  |
| &nbsp;&nbsp;↳ Yearly premium (`premium`) | money | O |  |
| Has any business policy been cancelled or not renewed in the last 3 years? (`cancelled`) | yn | R |  |
| What happened? (`cancelledWhy`) | textarea | C | shown when cancelled = Yes |
| Any insurance claims in the last 5 years? (`claims`) | yn | R |  |
| Claims (`claimList`) | list | C | shown when claims = Yes |
| &nbsp;&nbsp;↳ Date (`date`) | date | R |  |
| &nbsp;&nbsp;↳ Coverage (`line`) | select | R |  |
| &nbsp;&nbsp;↳ What happened (`what`) | text | R |  |
| &nbsp;&nbsp;↳ Amount paid (`paid`) | money | O |  |
| &nbsp;&nbsp;↳ Status (`status`) | pills | R |  |
| Any bankruptcy, judgment or tax lien against the business in the last 5 years? (`bankruptcy`) | yn | R |  |
| Does a contract, client or landlord require specific insurance? (`contract`) | yn | R |  |
| What does it require? (`contractWhat`) | textarea | C | shown when contract = Yes |
| How often do you need certificates of insurance? (`certs`) | select | O |  |
| When should coverage start? (`effective`) | date | R |  |
| Why are you looking for insurance now? (`reason`) | select | O |  |
