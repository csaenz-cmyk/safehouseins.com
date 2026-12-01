# El Paso SEO, December 2026 — what needs the owner

Working notes from the El Paso audit (branch `staging/el-paso-seo`). What was
changed is in the commits; this file keeps what still needs a person: facts only
the agency can confirm, profiles outside the site, and the city-page question.

## 1. Licensing statements on the site

Nothing in this repository documents a license. `tools/nap.py` has
`LICENSE_TX = None` and `LICENSE_NM = None`, and no license number appears on any
page. The site nevertheless states, about the **agency**, that it is licensed in
both states. A personal agent license and an agency (entity) license are
different things: states generally license a business entity separately from
the people in it, and New Mexico licenses nonresident producers on its own. Which
licenses Safe House needs and holds is for TDI and New Mexico's OSI to confirm;
this file does not settle it. Until they are confirmed, these statements are
unverified.

| Where (catalog key) | Says | Kind | Risk |
|---|---|---|---|
| `common.footer.disclaimer` (every page) | "Safe House Insurance LLC is an independent insurance agency licensed in Texas and New Mexico." | **Entity**, both states | Highest: names the LLC |
| `home.faq.a1`, `blog.authors.editorial.bio`, `about.meta.desc` | "...independent insurance agency in El Paso, Texas, licensed in Texas and New Mexico" | Entity | High |
| `about.where.p1`, `cities.hub.lede` | "we are licensed in Texas and New Mexico. Those two licenses are the honest boundary of what we can sell" | Entity | High |
| `cities.statePage.lede` | "Safe House Insurance is licensed in {state}" | Entity, per state | High for New Mexico |
| `cards.licensed`, `cards.licensedShort`, `lienholder.facts.agencyNote`, `product.ui.pnote`, `kit.trust`, `kit.proof` ("States licensed"), `investors.built.states`, `investors.market.p2`, `makes.sec.why.p` | "Licensed in Texas and New Mexico" / "Licensed in TX & NM" | Entity (implied) | Medium |
| `product.items.auto-insurance.faq[5]`, `product.items.commercial-insurance.faq[5]`, `guides...new-mexico-car-insurance-requirements` | "Yes — we are licensed in both states." | Entity | Medium |
| `quote.js.err.state` | "Please pick the state — we are licensed in Texas and New Mexico." | Entity | Low (form message) |
| `cities.places.new-mexico-albuquerque.blurb` | "a licensed Safe House agent, licensed in New Mexico and next door in Texas" | **Personal** | Low if any agent holds an NM license |
| `common.footer.tagline`, `home.meta.ogDesc`, `guides.hub.desc` | "Licensed independent agency in El Paso" | Entity, no state | Medium |
| Many pages | "a licensed agent reviews your quote" | Personal | Low: whoever quotes must be licensed |

**Possibly incorrect:** any New Mexico statement about the *agency*, if only
individual agents hold New Mexico licenses, or if the LLC holds a Texas agency
license but no New Mexico nonresident agency license.

**Needed to settle it:** the LLC's Texas agency license number and status
(TDI), the LLC's New Mexico license if any (OSI), and the personal licenses of
the agents who quote. Then either fill `LICENSE_TX` / `LICENSE_NM` in
`tools/nap.py` (which prints the disclosure line) or reword each row above to
what is true. Nothing here was changed: changing a regulatory statement needs
the facts first.

## 2. Products the site names that need confirmation

`about.where.chips` lists **Life** and **Bonds** among what the agency writes.
The Google Business Profile dropped Health and Disability; Life was not
mentioned. If the agency does not sell life insurance or bonds, remove both
chips; if it does, the 1-800-INSURANCE listing below is right about life.

`about.where.p2` says the agency writes policies "in Houston, Austin and
Albuquerque". Keep it only if that is so.

## 3. Directory listing: 1-800-INSURANCE (read 1 December 2026)

<https://www.1800insurance.com/agents/texas/el-paso/safe-house-insurance-4WYPSGR>

Exact text: *"Safe House Insurance is an independent insurance agency serving El
Paso, Texas, and nearby areas in Texas and New Mexico. They offer auto, home,
business, and life insurance through multiple carriers, providing customized
coverage options including for high-risk drivers."* Address 6065 Montana Ave Ste
C8, El Paso, TX 79925. Service area: El Paso, Texas.

- No phone number and no link to safehouseins.com.
- Its "Get a Quote" buttons go to 1-800-INSURANCE's own form, not to the agency.
- "Own this agency? Claim this listing" — claiming it is how to add the phone and
  website and correct the product list (life, depending on section 2).

## 4. Profiles to keep identical

Same legal name, address (6065 Montana Ave Ste C8, El Paso, TX 79925), call line
915-503-1207, text line 915-594-3777, hours (Mon–Fri 11am–5pm Mountain),
website `https://www.safehouseins.com/`, languages (English, Spanish) and the
same list of products everywhere. Not checked from here unless noted: these need
the owner's logins.

| Profile | Status |
|---|---|
| Google Business Profile | Updated by the owner (do not change from here) |
| 1-800-INSURANCE | Read: no phone, no website, lists life — claim it |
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
2. For small places inside El Paso County (Socorro, Horizon City, San Elizario,
   Fabens, Anthony, Canutillo, Vinton, Clint), consider one El Paso County
   section on the El Paso page instead of a page each; redirect only after the
   owner decides.
3. Stop counting on phrase variation to stay under a similarity threshold.
4. A city without an office says so plainly, as the pages already do ("based
   in El Paso"); never an address there.
