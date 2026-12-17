# Small-business quote flows: Hiscox, The Hartford, NEXT, and a multi-line question bank

Prepared for Safe House Insurance (El Paso, TX; licensed TX and NM; independent agency).
All sources accessed **2026-12-17**.

## 0. Method and limits — read first

- **Direct page fetching was blocked in this research session** (the session's network allowlist did not include hiscox.com, thehartford.com or nextinsurance.com; WebFetch failed with DNS errors). Nothing was fetched or rendered from the insurers' quote apps.
- Everything attributed to an insurer below comes from **web-search extracts of that insurer's own public pages** (blog, FAQ, help center, landing pages). Where an extract came from a third-party site (reviews, distributor sheets, user-made walkthroughs), it is labeled **third-party** and is *not* attributed to the insurer as fact.
- Some Hartford extracts come from `qawww.thehartford.com` / `es.thehartford.com/sdqawww` (apparently non-production mirrors). They are labeled so; the matching `www.thehartford.com` URL is given where it exists. Treat them as weaker evidence.
- No code, proprietary wording or design was copied. Paraphrases only; quoted fragments are a few words, for attribution.
- The consolidated question bank (section 4) is labeled per item. Most underwriting questions are **Industry standard** (ACORD 125/126/130/140 structure and typical carrier applications), *not* from any of the three insurers, because none of them publishes its full question list.
- **Recommended follow-up:** allow `www.hiscox.com`, `www.thehartford.com`, `www.nextinsurance.com`, `help.next-insurance.com` in the session network and re-verify sections 1–3 by reading the pages directly, and walk each quote flow by hand in a browser (as a human, without submitting) to confirm step order.

---

## 0b. Direct verification, 2026-12-17 (after the hosts were allowed)

The owner allowed `www.hiscox.com`, `www.thehartford.com`,
`www.nextinsurance.com` and `help.next-insurance.com` in the session network.
Result, page by page — nothing was forced past a site that refused:

- **NEXT — read directly.** https://www.nextinsurance.com/blog/business-insurance-quote-online/
  and https://www.nextinsurance.com/help-center/how-do-i-get-a-quote-or-start-coverage.
  The blog now lists all six steps, which section 3 could not see: (1) choose
  your profession, and coverage is recommended from it (GL, workers' comp,
  commercial property, professional liability, cyber); (2) business
  information: name and phone, business name and address, business structure,
  the year the business started, estimated annual payroll and revenue; (3)
  operations: employees, tools and equipment, location, daily operations,
  varying by profession (a contractor is asked about tools, a consultant about
  client services); (4) a few yes/no insurance-history questions (recent
  claims, a cancelled policy) and the date coverage should start; (5) choose
  and customise coverage (limits, endorsements); (6) review and buy. It says
  estimates are enough to start, "about 10 minutes" (the help page: "less than
  10 minutes"), that a quote is saved to return to later, that one quote can
  cover a single policy or several (GL, workers' comp, property), and that
  licensed U.S.-based staff answer questions. Sections 3 rows 1, 3, 4, 5, 7, 9
  and 10 are therefore confirmed at the source; the bundle-discount figure
  (row 2) is on the help center, which refused (below), and stays unverified.
- **NEXT help center** (`help.next-insurance.com`) — answers 403 to automated
  requests. Not read.
- **Hiscox** — answers 403 to automated requests. Not read; section 1 stays as
  search extracts.
- **The Hartford** — refuses this session's plain HTTP client (stream reset)
  and the session's page reader cannot resolve it. Not read; section 2 stays as
  search extracts.

What this changes in the questionnaire: nothing. Its order (business type and
state → coverages → the business → operations → location and size → one
screen per coverage → history and start date → review) matches the order NEXT
publishes; the difference is that Safe House asks for coverages right after
the business type, as Hiscox and The Hartford are reported to, and shows no
price at the end because an agent prices it.

## 0c. Owner's browser walkthrough of Hiscox and The Hartford, 2026-12-17

The owner walked both public quote flows in their own browser (Claude in
Chrome on their computer), with made-up data, stopping before anything was
submitted, bought, or sent as contact details where avoidable. The record is
kept as written in
[`research/hiscox-hartford-walkthrough-2026-12-17.md`](research/hiscox-hartford-walkthrough-2026-12-17.md).
It replaces sections 1 and 2 wherever they disagree, because it was observed
rather than taken from search extracts. Scope: Hiscox in Texas only, with three
professions (consultant, insurance agent, architect); The Hartford in full for
a consultant and an insurance agency, plus the first extra question of a dozen
other trades. Its own "still to test" list stands: nothing below is claimed
for professions, states or answers it did not see.

**Order, observed.**

- Hiscox: ZIP → profession → structure → start date → coverages → name,
  phone and email (this creates the quote and sends an email) → start month,
  DBA, current policy, losses (WC only), FEIN (WC only, optional) → address →
  one block of screens per coverage → price.
- The Hartford: Basics (status, structure, premises type, address, other
  locations, nonprofit, what the business does, extra services, officers,
  employees, owner, then email and phone with a marketing consent for the
  carrier and a lead partner) → Coverages (all combinable, one shared set of
  screens) → Details (business, building or home, professional, WC) → Price.
- Both branch first on the profession: it decides which coverages are offered
  online and which questions appear. Both send some answers to "call us"
  instead of a price (Hiscox WC; The Hartford commercial auto, health-care
  activities, and an unexplained new-carpentry case).

**Compared with Safe House's questionnaire (`tools/bizquote_data.py`).**

| Topic | Observed | Safe House today | Verdict |
| --- | --- | --- | --- |
| First branch | Profession | `industry` + `state`, then coverages; `industry` drives trade, food and hazard questions | Same shape |
| Coverages | Hiscox: GL and BOP exclusive, Cyber offered by a pop-up. Hartford: all combinable | Several at once; BOP shown when GL or property is chosen; `advice` for "not sure" | Keep. An agent decides GL vs BOP |
| Contact | Asked early: Hiscox before the questions, Hartford at the end of Basics with marketing consent | Asked last, on the form's own contact step; no marketing consent | Keep. Asking early creates leads from half-finished forms |
| Business name | Hidden for a sole proprietor (Hiscox); required for LLC, corporation, partnership (Hartford) | `legalName` always required | **Proposal A** |
| DBA | Optional, shown by structure or a tick | `dba` always optional | Same |
| Premises | Home vs building changes the property questions (both) | `premises`: own, lease, home, no fixed location; building questions only for own/lease | Same |
| Construction | Hartford asks plain yes/no questions (wood walls? → wood roof framing? → solid masonry? → fire-resistive?); Hiscox lists six classes | `construction`: a list of classes plus "Not sure" | **Proposal B** |
| Building age | Hartford asks about roof, wiring, HVAC and plumbing updates for an old building and not for a new one | `updates` shown when `yearBuilt` < 2000 | Same |
| Roof | Type; replaced → year | `roofType`, `roofYear` | Same |
| Products | Hiscox: only others' products and under 25% of sales? → if not, a product block | `products` → `productsDesc`, `imported` | **Proposal C** |
| Risky activities | Hartford lists 18; Hiscox a list of 12 services; "none" cannot be combined | `hazards`, 13 items plus an exclusive "None of these" | **Proposal D** |
| Professional | Largest client %, licences current, current policy → retro date, contracts, subcontracting, known claims | `largestClient`, `licenses`, `plCurrent` → `retroDate`, `contracts`, `circumstances`, `subs` | Same. The per-profession lists (25 insurance-agent boxes, 23 architect project types) are carrier underwriting and stay with the agent |
| Cyber | Employees, revenue, privacy training, current cyber policy → retro dates | `records`, `sensitive`, `cards`, `mfa`, `backups`, `training`, `wireCheck`, `incident` | Ours asks more; keep |
| WC | Owner included?, owner role and payroll, payroll per job, FEIN optional, payroll provider | `wcOwners`, `wcClasses`, TX/NM questions; no FEIN | Keep. FEIN is never asked (CLAUDE.md) |
| History | Losses in 3 years → count by line | `claims` → `claimList` | Same |
| Start | Start date | `effective` | Same |
| Can't quote online | Ends in "call us" | Every request ends with an agent | Same; no dead end |

**Not adopted, on purpose:**

- contact details before the questions;
- marketing consent for a third party;
- FEIN;
- a payroll-provider list;
- the carriers' own profession-specific underwriting lists (they are theirs, and an agent asks them for the market chosen).

**Proposals A–D, approved by the owner on 2026-12-17 and applied** (questionnaire version `2026-12-17.2`, on Staging only):

- **A.** For a sole proprietor, label `legalName` "Business name, or your own name if you have none", or prefill it from the first owner.
- **B.** Replace the class list in `construction` with plain yes/no questions ("Are the outside walls wood?", "Is the roof framed in wood?", "Are the walls solid brick, block or concrete?"), and derive the class for the agent. Owners rarely know the class names; "Not sure" is what they pick today.
- **C.** After `products` = Yes, ask "Do you only resell products other companies make?" and "Is your name or logo on any of them?"
- **D.** Add to `hazards` the activities both carriers single out and our list lacks: health-care services, temporary staffing, transporting people, delivery or ride-share apps, private investigation, pest control, environmental remediation.

## 1. Hiscox (US small business)

| # | Topic | Finding | Source |
|---|---|---|---|
| 1 | How it starts | US quote landing pages ask for a **ZIP code** to begin; quoting is by **profession** — Hiscox says it covers "hundreds of professions," with product availability depending on the industry/profession chosen. | Hiscox (https://www.hiscox.com/small-business-insurance/quote); Hiscox (https://www.hiscox.com/partner-agent/appetite-guide) |
| 2 | Multi-coverage | Online, Hiscox sells four products: **General Liability, BOP, Professional Liability, Cyber**. A "choose insurance product" helper asks **yes/no questions about what the business does** ("select all that apply") and recommends products. | Hiscox (https://www.hiscox.com/small-business-insurance/choose-insurance-product); Hiscox (https://www.hiscox.com/blog/what-kind-business-insurance-do-i-need) |
| 3 | Order of steps | Not published as a step list. Inferred from public pages: ZIP + profession → business details → coverage choice → price → buy. **Unverified ordering.** | — |
| 4 | Questions publicly named | Hiscox's "how to apply" blog says to have ready: business **name, address, phone, email, website**; whether you **rent or own**, **square footage**, whether the space is **in your home**; **date the business began**; **number of employees**; **location**. Premium drivers stated on the PL page: **size of business, industry, location, amount of coverage**. | Hiscox (https://www.hiscox.com/blog/how-apply-business-insurance); Hiscox (https://www.hiscox.com/blog/business-insurance-101-everything-you-need-know); Hiscox (https://www.hiscox.com/professional-liability-insurance) |
| 4b | Third-party only | Revenue (anticipated), founding year, employee count, industry — Fit Small Business review; turnover/payroll/trading start date — FreeAgent (UK Hiscox, not US). **Not attributed to Hiscox US.** | third-party (https://fitsmallbusiness.com/hiscox-business-insurance-review/; https://support.freeagent.com/hc/en-gb/articles/4408206494226) |
| 5 | Limits/deductibles | Hiscox's BOP page shows the **property deductible varies by business type** (examples $500 / $1,000). Higher liability limits than offered online are available **by phone** (third-party distributor sheet: GL aggregate $2M online, up to $5M by phone — unverified). | Hiscox (https://www.hiscox.com/small-business-insurance/business-owners-policy); third-party (https://bolttech.io/wp-content/uploads/2024/09/Hiscox-Small-Business-.pdf) |
| 6 | Conditional logic | Products and limits shown depend on profession (appetite guide is organized industry → profession → available products and revenue/coverage limits). | Hiscox (https://www.hiscox.com/partner-agent/appetite-guide) |
| 7 | Save/resume | **Yes.** Blog: if you don't have the information handy you can "save your quote and come back to it later"; site navigation has a "Retrieve Your Saved Quote" link. | Hiscox (https://www.hiscox.com/blog/how-apply-business-insurance) |
| 8 | Mobile/progress | Not documented publicly. | — |
| 9 | Time | "a few minutes" if information is ready; "quote and purchase online in minutes." The quote page says the price shown is the actual price, not an estimate. | Hiscox (https://www.hiscox.com/blog/how-apply-business-insurance); Hiscox (https://www.hiscox.com/small-business-insurance/quote) |
| 10 | Agents vs online | Phone with a **licensed Hiscox agent** is offered (7 days, hours listed on page; several different phone numbers appear across pages). Separately, **Hiscox NOW** is a portal for appointed partner agents to quote and bind GL/BOP/PL/Cyber and download a quote proposal PDF to send to clients. | Hiscox (https://www.hiscox.com/small-business-insurance/save-on-business-insurance-costs); Hiscox (https://www.hiscox.com/partner-agent/crc/how-the-program-works) |

## 2. The Hartford (small business)

| # | Topic | Finding | Source |
|---|---|---|---|
| 1 | How it starts | Landing page describes **5 steps & 8 minutes**: (1) describe your business, (2) choose the insurance type, (3) give your location, (4) pick a level of protection, (5) receive a customizable quote. So **business type first, then coverage, then location**. | The Hartford (https://www.thehartford.com/business-insurance-landing-page?tcode=SE610003); also qawww mirror (https://qawww.thehartford.com/small-business-insurance/quote) |
| 2 | Multi-coverage | Recommends starting with a **BOP** (GL + commercial property + business income) and **adding** coverage as needed — named add-ons include professional liability and workers' comp. | The Hartford (https://www.thehartford.com/small-business-insurance/coverage); The Hartford (https://www.thehartford.com/business-insurance/faqs) |
| 3 | Order of steps | As in row 1. | same |
| 4 | Questions publicly named | **Location, gross annual sales, owner history, years in business, main business functions, number of employees, total annual payroll**; property: **tools and equipment, furnishings**, and **building's age**. FAQ: sales, payroll size, assets, tools/equipment, employees, location. Cost factors: industry, assets, property owned, employees, payroll, **claims history**. Workers' comp form asks **estimated payroll for the next 12 months**, separating **officers** from **non-officer employees**, with non-officer payroll entered **by job-duty category**. | qawww mirror (https://qawww.thehartford.com/business-insurance/how-to-get-business-insurance); The Hartford (https://www.thehartford.com/business-insurance/faqs); The Hartford (https://www.thehartford.com/small-business-insurance/faq) |
| 5 | Limits/deductibles | Step 4 "pick a level of protection" then a "customizable quote" — implies tiered choice then edit. Exact UI unverified. | The Hartford (landing page above) |
| 6 | Conditional logic | WC payroll split by officer/non-officer and by job-duty category implies class-driven branching. Otherwise undocumented. | qawww mirror (above) |
| 7 | Save/resume | **Not confirmed** by any public page found. (A "save your work" feature found relates to premium audit, not quoting.) | — |
| 8 | Mobile/progress | "5 steps" framing suggests a stepped progress indicator; not verified. | — |
| 9 | Time | "5 steps & 8 minutes"; another page says about **10 minutes**. | The Hartford (landing page); The Hartford (https://www.thehartford.com/small-business-insurance/quote) |
| 10 | Agents vs online | Quote online or **by phone with specialists**; small commercial is also sold through **independent agents and brokers** using the agent tool **ICON** (quote + proposal; WC quotes can offer group-benefits proposals). Agency appointment page exists. | The Hartford (https://www.thehartford.com/small-business); The Hartford (https://www.thehartford.com/agency-appointments); The Hartford newsroom (https://newsroom.thehartford.com/newsroom-home/news-releases/news-release-details/2015/The-Hartford-Expands-Online-Quoting-Platform-For-Small-Business-Benefits/default.aspx) |

## 3. NEXT Insurance (now branded ERGO NEXT)

| # | Topic | Finding | Source |
|---|---|---|---|
| 1 | How it starts | Blog lists step 1 as **"Choose your profession."** Search extracts also indicate the form asks for **email, business type, and state** up front, then follow-up questions depend on business type (secondary extract; partially third-party). | NEXT (https://www.nextinsurance.com/blog/business-insurance-quote-online/) |
| 2 | Multi-coverage | Selecting **two or more policies at the same time** applies a bundle discount (help center: up to 10%; only within the same business). Policies can be added to an existing account later. After the application you get **quotes for several coverage plans**. | NEXT (https://help.next-insurance.com/hc/en-us/articles/35230915995155-Does-NEXT-offer-any-discounts); NEXT (https://nextinsurance.com/help-center/how-do-i-add-another-policy-to-my-existing-policy) |
| 3 | Order of steps | Step 1 profession … step 6 review quote and buy; **steps 2–5 not visible** in the extracts. The blog says the process varies by business type. | NEXT (blog above) |
| 4 | Questions publicly named | "general business info," **business type, location, whether you have employees**; "estimates are enough to start your quote." Help-center title exists — "What information is required to fill out an application? What do I need to have on hand?" — but its answer was **not accessible**. | NEXT (blog above); NEXT (https://help.next-insurance.com/hc/en-us/sections/4417149024659-Get-a-quote) |
| 5 | Limits/deductibles | You can **adjust policy limits and deductibles**; a review says you can also **add endorsements** after choosing the coverage type. A third-party walkthrough shows **tiered plans (e.g., Basic/Premier)** — unofficial. | NEXT (blog above); third-party (https://www.fool.com/money/insurance/small-business/next-small-business-insurance-review; https://scribehow.com/o/S8u8iUR-Q56vMqm_1r3jhg/viewer/Get_a_Business_Insurance_Quote_on_Next_Insurance__ZAsMpT30T0aZg3c70tHvpQ) |
| 6 | Conditional logic | Follow-up questions depend on profession (blog: process varies by type of business). | NEXT (blog above) |
| 7 | Save/resume | Help center has a **"Retrieve a quote"** section — so quotes are retrievable. Mechanism not visible. | NEXT (https://help.next-insurance.com/hc/en-us/sections/4417156247187-Retrieve-a-quote) |
| 8 | Mobile | Buy and file claims online **or in the mobile app**; certificate of insurance downloadable from phone or computer. | NEXT (blog above); third-party (Motley Fool above) |
| 9 | Time | "less than 10 minutes." | NEXT (https://nextinsurance.com/help-center/how-do-i-get-a-quote-or-start-coverage); NEXT (https://nextinsurance.com/glossary/insurance-quote) |
| 10 | Agents vs online | Online-first; **licensed US-based advisors** available by phone. | NEXT (https://www.nextinsurance.com/lps/choose-next-insurance/) |

## 3b. Patterns worth adopting (synthesis, not copying)

1. **Profession / business type first** (all three). It drives every later branch, product availability, and class code. Use a searchable list, with a plain "other — describe it" fallback that routes to an agent.
2. **Location early** (Hiscox ZIP; Hartford step 3; NEXT state). For Safe House: state (TX/NM) gates WC rules and licensing; refuse other states politely.
3. **Recommend coverages by industry, let the visitor pick several** (Hiscox's yes/no helper, Hartford's "start with a BOP", NEXT's bundle). For an agency: show "commonly needed for your business" pre-checked suggestions with a reason, never mandatory.
4. **Accept estimates** (NEXT explicitly). Label revenue/payroll fields "your best estimate for the next 12 months."
5. **Save and resume** (Hiscox, NEXT). For a request form: a resumable draft link emailed on request, or at least local draft persistence.
6. **Tiered protection levels, then customize** (Hartford, NEXT). For an agency that does not rate online: ask "what limit do you need — e.g., a contract requires $1M/$2M?" and offer "not sure — recommend one".
7. **Time promise of ~10 minutes** is the norm; an agency request form should honestly say how long *the form* takes and that an agent will price it carrier by carrier.
8. **Always offer the human route** (all three have licensed phone agents).

---

## 4. Consolidated question bank

Legend: **R** = required, **C** = conditional (condition stated), **O** = optional. "Why" = what the underwriter uses it for. Source labels: **IS** = Industry standard (ACORD 125 commercial application, 126 GL section, 130 WC application, 140 property section, typical BOP / E&O / cyber carrier applications). Insurer labels only where a public page (section 1–3) names the item.

### 4.1 Shared business questions (ask once; reuse for every line)

| Question | R/C/O | Why | Source |
|---|---|---|---|
| Lines wanted (multi-select: GL, BOP, WC, PL/E&O, Property, Cyber, Auto, Umbrella, Inland marine, Liquor, EPLI, Crime, Bonds) + "recommend for me" | R | Routes the form | Hartford (choose insurance type); Hiscox (choose-insurance-product); NEXT (bundle) |
| Business type / profession, plus free-text description of operations | R | Class code (GL/ISO, NCCI), eligibility, appetite | Hiscox, Hartford ("describe your business", "main business functions"), NEXT ("choose your profession"); IS ACORD 125 "nature of business/description of operations" |
| Legal name of business, DBA | R | Named insured | Hiscox (business name); IS ACORD 125 |
| Entity type (sole prop, partnership, LLC, corporation, nonprofit, JV) | R | Named insured form; WC owner inclusion rules | IS ACORD 125 |
| FEIN (or SSN for sole prop — collect only at binding, not in the request) | C: at bind | Identity, WC bureau, loss runs | IS ACORD 125 |
| Mailing address; primary location address; other locations | R (primary); C (others) | Territory rating, property, WC state | Hiscox (address/location), Hartford (location); IS ACORD 125 premises schedule |
| State(s) of operation (TX, NM, other) | R | Licensing, WC state rules | NEXT (state); IS ACORD 125/130 |
| Contact name, phone, email, preferred language, best time | R | Follow-up | Hiscox (phone, email); IS ACORD 125 contact |
| Website | O | Underwriter reviews operations | Hiscox (website) |
| Date business started / years in business; years of owner's industry experience | R | New ventures rate/appetite differently | Hiscox (date began); Hartford (years in business, owner history) |
| Gross annual revenue — next 12 months (estimate) and prior year | R | GL/PL/cyber exposure base | Hartford (gross annual sales); IS ACORD 125/126 |
| Number of employees — full-time / part-time | R | WC, EPLI, BOP eligibility | Hiscox, Hartford, NEXT (whether you have employees) |
| Total annual payroll (estimate) | C: WC, GL classes rated on payroll, EPLI | Exposure base | Hartford (total annual payroll) |
| Uses subcontractors? Annual cost of subcontracted work | C: contractors / any trade | GL & WC: uninsured subs get charged | IS ACORD 126/130 |
| Premises: own or rent; square footage; home-based? | R | BOP/property eligibility, GL premises exposure | Hiscox (rent or own, square footage, in your home) |
| Desired effective date | R | Policy period | IS ACORD 125 |
| Current insurance: carrier, expiration, premium per line | O (but encouraged) | Continuity, prior acts, competitive context | IS ACORD 125 prior carrier section |
| Losses / claims in past 3–5 years per line (date, type, amount, open/closed) | R (yes/no); C: details if yes | Loss history is a primary rating factor | Hartford (claims history); IS ACORD 125 loss history |
| Any policy cancelled/non-renewed/declined in past 3 years? | R | Eligibility (ACORD 125 general info) | IS ACORD 125 |
| Bankruptcy, judgments or liens in past 5 years | C: commercial lines that ask (most) | Moral hazard | IS ACORD 125 |
| Contract or client requires specific limits / additional insureds / waiver of subrogation? Upload the requirement | O | Sets limits/endorsements correctly | IS (typical COI requirements) |
| Consent to contact (TCPA wording as shown), privacy acknowledgment | R | Compliance | Agency practice |

### 4.2 General Liability (ACORD 126 structure)

| Question | R/C/O | Why | Source |
|---|---|---|---|
| Classification / operations detail (what you do, % by activity) | R | GL class codes and rating basis (sales, payroll, sq ft, units) | IS ACORD 126 |
| Rating base for the class (revenue, payroll, or sq ft) — reuse from 4.1 | R (reused) | Premium base | IS |
| Work done at customers' premises? Residential vs commercial %? | C: trades/services | Products-completed ops, residential construction exclusions | IS ACORD 126 |
| Products sold/manufactured/imported? Your own label? Imported from outside US? | C: retail/manufacturing/distribution | Products liability | IS ACORD 126 |
| Height of work, roofing, excavation, demolition, hazardous materials, welding | C: contractors | Hazard grade, exclusions | IS ACORD 126 hazard questions |
| Customers on premises (foot traffic), events, pools, playgrounds | C: premises-heavy businesses | Premises exposure | IS ACORD 126 |
| Subcontractors: require COIs and additional-insured status from them? | C: uses subs | Risk transfer | IS ACORD 126 |
| Written contracts with hold-harmless/indemnity? | O | Contractual liability | IS |
| Limits wanted (each occurrence / aggregate, e.g., $1M/$2M) or "recommend" | R | Coverage | Hartford "pick a level of protection"; NEXT adjustable limits; IS |
| Additional insureds, waiver of subrogation, primary & non-contributory needed | O | Endorsements | IS |
| Liquor sold or served? | C: food/hospitality | Triggers liquor liability (4.9) | IS ACORD 126 |
| **Overlap note:** If BOP is chosen, GL questions are answered once inside BOP; do not show a separate GL step unless the business is BOP-ineligible. | — | | |

### 4.3 BOP (liability + property package)

BOP = GL (4.2) + Commercial Property (4.6) + business income, for eligible small risks. Ask **only** the eligibility gate here; reuse 4.2 and 4.6 for everything else.

| Question | R/C/O | Why | Source |
|---|---|---|---|
| Eligibility gate: revenue under carrier cap, area occupied under cap (often ~25–35k sq ft; varies), not a high-hazard class | R | BOP eligibility; else route to GL + Property (package/monoline) | Hiscox (BOP availability varies by profession; appetite guide); IS |
| Home-based? | R (reused from 4.1) | Many BOPs exclude home-based or need a home-business endorsement | Hiscox (in your home) |
| Property deductible preference ($500/$1,000/$2,500) | O | Pricing | Hiscox (BOP page shows $500/$1,000 examples); IS |
| Business income: months of income to cover / actual loss sustained acceptable | O | BI limit | Hartford (BOP includes business income); IS |
| Hired & non-owned auto liability wanted? | O | Common BOP endorsement | IS |
| Equipment breakdown, spoilage (food), data compromise endorsements | O | Common BOP endorsements | IS |
| Then: all 4.2 GL questions + all 4.6 property questions (one time) | — | | |

### 4.4 Workers' Compensation (ACORD 130 structure)

| Question | R/C/O | Why | Source |
|---|---|---|---|
| **TX only:** Do you currently carry WC, or are you a non-subscriber? Why consider coverage now (contract requirement, public project, choice)? | C: TX | Texas private employers mostly may choose; non-subscribers lose common-law defenses and have notice/reporting duties; contracts with governmental entities require coverage for building/construction | TDI-DWC (see 4.4a) |
| **NM:** number of employees in NM; is the business CID-licensed construction? | C: NM | NM requires coverage at 3+ employees, or 1+ for CID-licensed construction | NMWCA (see 4.4a) |
| Employees per state where they work (TX, NM, others) | R | WC is state-by-state | IS ACORD 130 state rating |
| Job descriptions / class per employee group | R | NCCI/TX class codes | Hartford (payroll by job-duty category); IS ACORD 130 |
| Estimated payroll **per class, per state**, next 12 months | R | Premium base | Hartford (estimated payroll next 12 months); IS ACORD 130 |
| Owners/officers/partners/members: names, title, ownership %, duties, include or exclude; their payroll | R | Inclusion/exclusion rules differ by state and entity | Hartford (officer vs non-officer payroll); IS ACORD 130 individuals included/excluded |
| Subcontractors: used? annual cost; do you collect certificates of WC from every sub? | C: uses subs | Uninsured subs' payroll is added at audit | IS ACORD 130 |
| Experience modification factor (mod) and rating date, if any | C: has had WC with enough premium | Rating | IS ACORD 130 |
| Prior WC carrier and loss runs (3–5 years) | C: prior coverage | Loss history | IS ACORD 130 |
| Hazard questions: work above 15 ft, aircraft/watercraft, hazardous materials, employees under 16 or over 60, travel out of state, seasonal/volunteer/leased workers, PEO use | R (yes/no) | Eligibility | IS ACORD 130 general information |
| Employee health plan / safety program / drug testing | O | Credits | IS ACORD 130 |

#### 4.4a Official WC requirement sources (accessed 2026-12-17; read via search extracts, not fetched)

- **Texas** — TDI-DWC employer FAQ: in most cases WC insurance is not required in Texas; private employers may choose, and those that don't are "non-subscribers." https://www.tdi.texas.gov/wc/employer/employerfaq.html ; coverage page https://www.tdi.texas.gov/wc/employer/coverage.html ; non-subscriber page https://www.tdi.texas.gov/wc/nonsubscriber.html ; non-covered employer fact sheet https://www.tdi.texas.gov/pubs/factsheets/noncoveremp.pdf ; DWC Form-005 (notice of no coverage; annual filing Feb 1–Apr 30, within 30 days of hiring first employee) https://www.tdi.texas.gov/forms/dwc/dwc005nocov.pdf ; consumer brochure (governmental construction contracts require coverage) https://tdi.texas.gov/pubs/consumer/cb030.html ; 28 TAC §110.110 (building/construction for governmental entities) https://law.cornell.edu/regulations/texas/28-Tex-Admin-Code-SS-110-110 ; Labor Code §406.096 https://texas.public.law/statutes/tex._labor_code_section_406.096 .
  - Note: the claim "Texas is the only state where WC is optional for most private employers" is widely stated but **was not found on a TDI page in this session**; phrase it as "Texas does not require most private employers to carry it" (TDI) unless a TDI page is cited for the comparative claim.
- **New Mexico** — NMWCA: employers with **three or more** workers must carry coverage; employers required to be licensed under the **Construction Industries Licensing Act** must carry it **regardless of the number of employees**. https://workerscomp.nm.gov/node/49 (Determining Insurance Coverage); https://workerscomp.nm.gov/node/55 (Information for Employers); https://workerscomp.nm.gov/node/54 ; https://workerscomp.nm.gov/wp-content/uploads/2025/04/Workcomp101_Web.pdf . Statute: NMSA 52-1-6/52-1-7 (e.g., https://law.justia.com/codes/new-mexico/2019/chapter-52/article-1/section-52-1-7/). Out-of-state employers with 3+ employees and at least one working in NM are covered (NMWCA, per extract).

### 4.5 Professional Liability / E&O

| Question | R/C/O | Why | Source |
|---|---|---|---|
| Profession and licenses/certifications held | R | Form, appetite | Hiscox (profession-based PL); IS typical E&O app |
| Services provided, with **% of revenue by service** | R | Rating; excluded services | IS typical E&O app |
| Revenue: total, and **split by client type/industry** and by geography (any non-US clients?) | R | Exposure base | Hiscox (size of business); IS |
| Largest client as % of revenue; largest single contract value | R | Concentration risk | IS |
| Written contracts with clients? Do contracts limit liability / include indemnity? | R | Contractual risk | IS |
| Prior acts coverage wanted; current claims-made policy and **retroactive date** | C: has/had claims-made PL | Retro date continuity avoids a gap | IS |
| Any claims, or circumstances that could lead to a claim, in past 5 years? | R | Prior knowledge exclusion | IS |
| Limits (per claim / aggregate) and deductible/retention, or "contract requires X" | R | Coverage | Hiscox (amount of coverage drives premium); NEXT (adjust limits/deductibles) |
| Subcontract professional work? | O | Vicarious liability | IS |

### 4.6 Commercial Property (ACORD 140, COPE)

Ask per building/location. If the business only rents, skip building questions and ask BPP + tenant improvements.

| Question | R/C/O | Why | Source |
|---|---|---|---|
| Own building, rent, or both? | R (reused 4.1) | Building vs contents coverage | Hiscox (rent or own) |
| **Construction**: frame, joisted masonry, non-combustible, masonry non-combustible, fire resistive | C: insuring building, or BOP | Fire loss severity class | IS ACORD 140 |
| **Occupancy**: what goes on in the space; other tenants and their businesses | R | Hazard from occupants | IS ACORD 140 |
| **Protection**: distance to fire hydrant and fire station; protection class (agent can look up); sprinklers (% sprinklered); central-station fire and burglar alarm | R | Rating | IS ACORD 140 |
| **Exposure**: adjacent buildings / neighboring hazards; wind/hail exposure | O | Rating | IS |
| Year built; total and occupied square footage; number of stories | R | Replacement cost, eligibility | Hartford (building's age); Hiscox (square footage); IS ACORD 140 |
| Roof: type and year last replaced | R | Wind/hail losses (key in TX/NM) | IS |
| Year of updates: wiring, plumbing, HVAC | C: building >~25 years old | Fire/water risk | IS |
| Building value (replacement cost) | C: insuring building | Limit | IS ACORD 140 |
| Business personal property value (equipment, furniture, inventory) | R | Limit | Hartford (tools, equipment, furnishings); IS |
| Tenant improvements & betterments | C: tenant who built out | Limit | IS |
| Business income & extra expense (annual net income + continuing expenses, or months) | O | BI limit | Hartford (BOP includes business income); IS |
| Deductible; wind/hail deductible | O | Pricing | IS |
| Lienholder / mortgagee / loss payee | C: financed | Policy servicing | IS ACORD 140 |
| Vacant or unoccupied space? | R | Vacancy exclusion | IS |

### 4.7 Cyber liability

| Question | R/C/O | Why | Source |
|---|---|---|---|
| Revenue (reused) | R | Rating | Hiscox sells cyber online (product list); IS |
| Approximate number of personal records held (customers, employees, patients) | R | Breach cost | IS typical cyber app |
| Do you accept payment cards? PCI-compliant? Processed by a third party? | R | PCI exposure | IS |
| Health information (PHI) or financial account data held? | R | Regulatory exposure | IS |
| **MFA** on email, remote access and admin accounts | R | Carriers decline without it | IS (now standard on cyber apps) |
| **Backups**: frequency, offline/immutable, tested restores | R | Ransomware recovery | IS |
| Endpoint protection/EDR; patching; employee phishing training | O | Underwriting credits | IS |
| Funds-transfer verification procedure (call-back to a known number) | R if social-engineering coverage wanted | Social-engineering fraud | IS |
| Prior cyber incidents, breaches or ransom demands | R | Loss history | IS |
| Limit and retention wanted | R | Coverage | IS |

### 4.8 Other lines commonly bundled (3–6 key questions each)

All **Industry standard** unless noted.

- **Commercial umbrella / excess** — underlying policies and limits (GL, auto, employer's liability) [R: carrier needs the schedule]; umbrella limit wanted [R]; vehicles and drivers count [C: has auto]; high-hazard operations (e.g., height, hazardous materials) [R]; prior umbrella claims [R].
- **Commercial auto** — vehicles (year, make, VIN at bind), use, radius [R]; drivers (license state, violations) [R]; owned vs hired/non-owned only [R]; garaging address [R]; cross-border use into Mexico [C: El Paso — Mexican liability policy is separate; refer to Mexico tourist/commercial auto].
- **Inland marine — tools & equipment / contractor's equipment** — list of items over a threshold with values [R]; total value of small tools [R]; where kept overnight (locked vehicle, job site, shop) [R]; theft history [R]; rented/leased equipment [O].
- **Liquor liability** — license type (on-premises, BYOB, caterer) [R]; annual liquor sales vs food sales [R]; hours, latest closing time [R]; server training (TABC certification in TX / NM server permit) [R]; entertainment/dancing/security [C: bar/venue]; prior incidents [R].
- **EPLI** — employees FT/PT and turnover in past year [R]; written employee handbook and anti-harassment policy [R]; HR function (in-house, outsourced, PEO) [R]; prior employment claims/EEOC charges [R]; terminations/layoffs past 12 months [R]; third-party coverage wanted [O].
- **Crime / fidelity** — employees handling money [R]; separation of duties and bank reconciliation by someone who does not deposit [R]; cash on premises overnight [R]; funds-transfer/social-engineering verification [R]; prior losses [R]; limit [R].
- **Surety bonds** (license & permit, contract bid/performance/payment, notary, ERISA) — bond type and obligee [R]; bond amount [R]; owner personal credit consent [R: for underwriting, collected at application]; for contract bonds: financial statements, work-in-progress, largest job completed [C: contract bonds]; indemnity agreement [R at issue].
- **Hired/non-owned auto** — often a BOP or GL endorsement; employees use personal vehicles for errands? [R]; how many [R]; any employee drives daily for work [R].

---

## 5. Design recommendations for Safe House's request form

1. **Step 1: what does the business do + which state(s).** Industry search list → plain-language description; state TX/NM. (Pattern seen in all three.)
2. **Step 2: coverages, multi-select with recommendations.** Pre-suggest by industry (e.g., contractor → GL, WC [TX: explain choice; NM: explain the 3+/construction rule], tools & equipment, commercial auto). Each suggestion shows one line of "why." "I'm not sure — help me choose" is a valid answer.
3. **Step 3: shared business facts** (4.1) — one time.
4. **Steps 4…n: one short section per chosen line**, skipping overlaps (BOP absorbs GL + Property; Umbrella reads the schedule from the other sections).
5. **Limits as plain choices** ("a contract requires a specific amount" / "the usual $1M per occurrence / $2M aggregate" / "recommend for me"), never as a price.
6. **Estimates welcome**; uploads optional (contract insurance requirements, current declarations page, loss runs).
7. **Save & resume** (drafted locally, plus an emailed resume link if implemented server-side) and a visible progress indicator ("Step 3 of 6").
8. **Collect at binding, not in the request:** FEIN/SSN, VINs, owner DOB, credit consent, bank details. This also matches the site's existing rule of keeping sensitive identifiers out of notification emails.
9. **Be honest about timing:** the form takes X minutes; an agent prices it company by company. No "instant quote."
10. **Always show call/text** — all three insurers keep a licensed human route next to the online flow.

## 6. All sources (accessed 2026-12-17)

Insurer pages (read via search-engine extracts; direct fetch blocked):
- https://www.hiscox.com/small-business-insurance/quote
- https://www.hiscox.com/blog/how-apply-business-insurance
- https://www.hiscox.com/blog/business-insurance-101-everything-you-need-know
- https://www.hiscox.com/blog/what-kind-business-insurance-do-i-need
- https://www.hiscox.com/small-business-insurance/choose-insurance-product
- https://www.hiscox.com/small-business-insurance/business-owners-policy
- https://www.hiscox.com/professional-liability-insurance
- https://www.hiscox.com/small-business-insurance/save-on-business-insurance-costs
- https://www.hiscox.com/partner-agent/appetite-guide
- https://www.hiscox.com/partner-agent/crc/how-the-program-works
- https://www.thehartford.com/business-insurance-landing-page?tcode=SE610003
- https://www.thehartford.com/small-business-insurance/quote
- https://www.thehartford.com/small-business-insurance/coverage
- https://www.thehartford.com/business-insurance/faqs
- https://www.thehartford.com/small-business-insurance/faq
- https://www.thehartford.com/small-business
- https://www.thehartford.com/agency-appointments
- https://qawww.thehartford.com/business-insurance/how-to-get-business-insurance (non-production mirror)
- https://qawww.thehartford.com/small-business-insurance/quote (non-production mirror)
- https://newsroom.thehartford.com/newsroom-home/news-releases/news-release-details/2015/The-Hartford-Expands-Online-Quoting-Platform-For-Small-Business-Benefits/default.aspx
- https://www.nextinsurance.com/blog/business-insurance-quote-online/
- https://nextinsurance.com/help-center/how-do-i-get-a-quote-or-start-coverage
- https://nextinsurance.com/glossary/insurance-quote
- https://nextinsurance.com/help-center/how-do-i-add-another-policy-to-my-existing-policy
- https://help.next-insurance.com/hc/en-us/sections/4417149024659-Get-a-quote
- https://help.next-insurance.com/hc/en-us/sections/4417156247187-Retrieve-a-quote
- https://help.next-insurance.com/hc/en-us/articles/35230915995155-Does-NEXT-offer-any-discounts
- https://www.nextinsurance.com/lps/choose-next-insurance/

Third-party (context only; not attributed to insurers):
- https://fitsmallbusiness.com/hiscox-business-insurance-review/
- https://support.freeagent.com/hc/en-gb/articles/4408206494226 (UK Hiscox)
- https://bolttech.io/wp-content/uploads/2024/09/Hiscox-Small-Business-.pdf
- https://www.fool.com/money/insurance/small-business/next-small-business-insurance-review
- https://scribehow.com/o/S8u8iUR-Q56vMqm_1r3jhg/viewer/Get_a_Business_Insurance_Quote_on_Next_Insurance__ZAsMpT30T0aZg3c70tHvpQ

Official regulators / law:
- https://www.tdi.texas.gov/wc/employer/employerfaq.html
- https://www.tdi.texas.gov/wc/employer/coverage.html
- https://www.tdi.texas.gov/wc/nonsubscriber.html
- https://www.tdi.texas.gov/pubs/factsheets/noncoveremp.pdf
- https://www.tdi.texas.gov/forms/dwc/dwc005nocov.pdf
- https://tdi.texas.gov/pubs/consumer/cb030.html
- https://law.cornell.edu/regulations/texas/28-Tex-Admin-Code-SS-110-110
- https://texas.public.law/statutes/tex._labor_code_section_406.096
- https://workerscomp.nm.gov/node/49
- https://workerscomp.nm.gov/node/54
- https://workerscomp.nm.gov/node/55
- https://workerscomp.nm.gov/wp-content/uploads/2025/04/Workcomp101_Web.pdf
- https://law.justia.com/codes/new-mexico/2019/chapter-52/article-1/section-52-1-7/

Industry standard forms referenced by name (structure only, no text copied): ACORD 125 (Commercial Insurance Application), ACORD 126 (Commercial General Liability Section), ACORD 130 (Workers Compensation Application), ACORD 140 (Property Section); typical carrier BOP, professional liability/E&O, cyber, EPLI, crime and surety applications.
