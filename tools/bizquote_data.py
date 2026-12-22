#!/usr/bin/env python3
"""The business and commercial-vehicle questionnaire on /quote — every question,
in one place.

Who uses this file:
  tools/genbizquote.py  writes assets/quote-biz.<lang>.js (the form in the
                        browser) and server/biz-schema.js (the server's check
                        and the agent's page), both from SCHEMA below.
  locales/<lang>/bizquote.json  every word: q.<id>.label/.hint, o.<group>.<slug>,
                        page.<id>.h/.sub, cov.<code>.name/.desc, ui.*, err.*

How a question is written: Q(id, kind, ...).
  kind     text textarea money int pct year date email phone zip state usstate
           select pills yn ynu checks list
  req      True, False or a condition. "Required" never stops the visitor: a
           blank is asked once more on the "missing" page and then goes to the
           agent in missingAnswers
  show     a condition; a hidden question is never asked, never validated and
           never sent, even if it was answered before it was hidden
  auto     filled in by the form itself, never shown as a question
  opts     the OPTIONS group of a select/pills/checks question. The values are
           what is sent, in English in both languages; only labels translate.
  items    for kind 'list': the questions asked for each item
  min/max  for 'list': how many items; for numbers: the range

Conditions are small JSON objects, evaluated the same way in the browser and
on the server:
  {"cov": ["gl", "bop"]}        any of these coverages was chosen
  {"eq": ["qid", "Yes"]}        an answer equals a value
  {"in": ["qid", ["A", "B"]]}   an answer is one of these
  {"has": ["qid", "A"]}         a checks answer includes A
  {"lt"/"gt": ["qid", n]}       a number answer is below/above n
  {"set": "qid"}                an answer was given
  {"recent": ["qid", n]}        a year answer is within the last n years
  {"mode": "business"}          opened as business, not commercial vehicles
  {"missing": True}             something required is still blank
  {"all": [..]} {"any": [..]} {"not": c}
  In a list item, "@field" names a field of the same item.

Where the questions came from: docs/business-quote.md — what Hiscox, The
Hartford and NEXT publish about their own flows, and the standard commercial
applications (ACORD 125, 126, 130, 140) for everything they do not publish.
None of their wording is used here.

Never asked here, on purpose: Social Security numbers, the FEIN, owners' dates
of birth, bank or card details. Those are collected when a policy is bound,
not in a request.
"""

VERSION = '2026-12-22'

# --------------------------------------------------------------- coverages ---
# code → shown on the coverage screen in this order. 'auto' is commercial
# vehicles (trucking included): the "Commercial vehicle" card on /quote opens
# this same questionnaire with it chosen. 'advice' is "help me choose".
COVERAGES = ['gl', 'bop', 'wc', 'pl', 'property', 'auto', 'cyber', 'umbrella', 'equipment', 'epli']
EXTRA_CHOICES = ['advice']
COV_EN = {
    'gl': 'General liability', 'bop': 'Business owners policy (BOP)', 'wc': "Workers' compensation",
    'pl': 'Professional liability (E&O)', 'property': 'Commercial property', 'auto': 'Commercial vehicles',
    'cyber': 'Cyber liability', 'umbrella': 'Commercial umbrella', 'equipment': 'Tools and equipment (inland marine)',
    'epli': 'Employment practices liability (EPLI)', 'advice': 'Not sure — help me choose',
}

# What businesses in an industry commonly ask about. Shown as "often requested
# by businesses like yours" — a starting point, never advice that a policy is
# required. Keys are INDUSTRY values.
SUGGEST = {
    'Construction or contracting': ['gl', 'wc', 'auto', 'equipment'],
    'Landscaping or lawn care': ['gl', 'wc', 'auto', 'equipment'],
    'Cleaning or janitorial': ['gl', 'wc', 'auto'],
    'Restaurant, bar or food service': ['bop', 'wc', 'umbrella'],
    'Food truck or catering': ['gl', 'auto', 'wc'],
    'Retail store': ['bop', 'wc', 'cyber'],
    'Wholesale or distribution': ['bop', 'auto', 'wc'],
    'Manufacturing': ['gl', 'property', 'wc'],
    'Auto repair or body shop': ['bop', 'wc', 'umbrella'],
    'Auto sales': ['gl', 'property', 'wc'],
    'Beauty salon or barbershop': ['bop', 'pl'],
    'Fitness or personal training': ['gl', 'pl'],
    'Medical or dental office': ['bop', 'cyber', 'wc'],
    'Professional services': ['pl', 'bop', 'cyber'],
    'Real estate or property management': ['pl', 'gl'],
    'Technology or IT services': ['pl', 'cyber', 'gl'],
    'Insurance or financial services': ['pl', 'cyber', 'bop'],
    'Trucking or transportation': ['auto', 'wc'],
    'Moving or delivery': ['auto', 'gl', 'wc'],
    'Education, childcare or tutoring': ['gl', 'pl'],
    'Home health or caregiving': ['gl', 'pl', 'wc', 'auto'],
    'Security services': ['gl', 'wc'],
    'Event planning or entertainment': ['gl'],
    'Photography or media': ['gl', 'pl', 'equipment'],
    'Hotel or lodging': ['bop', 'wc', 'umbrella'],
    'Nonprofit or religious organization': ['gl', 'property'],
    'Other': ['gl'],
}

# Plain facts about the business, for someone who does not know the names of
# the policies. Each one puts coverages on the "to review with your agent"
# list: a starting point for the conversation, never a statement that a policy
# is required or enough. Keys are FACTS values.
FACTS = {
    'We have employees': ['wc'],
    'We use vehicles for work': ['auto'],
    'We work at customers\u2019 homes or businesses': ['gl'],
    'We have a shop, office or warehouse': ['property'],
    'We carry expensive tools or equipment': ['equipment'],
    'We keep customers\u2019 data or card numbers': ['cyber'],
    'We give advice or professional services': ['pl'],
}

# ----------------------------------------------------------------- options ---
OPTIONS = {
    'facts': list(FACTS.keys()),
    'industry': list(SUGGEST.keys()),
    'yn': ['Yes', 'No'],
    'ynu': ['Yes', 'No', 'Not sure'],
    'state2': ['TX', 'NM'],
    'entity': ['Sole proprietor', 'LLC — one member', 'LLC — two or more members', 'Partnership',
               'Corporation', 'S corporation', 'Nonprofit', 'Joint venture', 'Other'],
    'premises': ['We own the building', 'We lease or rent the space', 'Home-based',
                 'No fixed location — mobile or at job sites'],
    'hazards': ['Alcohol sold or served', 'Work more than two stories up', 'Roofing', 'Demolition',
                'Excavation or trenching', 'Welding or open flame', 'Hazardous materials',
                'Work at oil and gas sites', 'Firearms', 'Care or supervision of children',
                'Physical training or instruction', 'Security guards', 'Valet or parking',
                'Health care services', 'Temporary or staffing workers placed with clients',
                'Transporting people', 'Deliveries or rides through an app', 'Private investigation',
                'Pest control', 'Environmental cleanup or remediation', 'None of these'],
    'trade': ['General contractor', 'Remodeling or handyman', 'Electrical', 'Plumbing', 'HVAC', 'Roofing',
              'Painting', 'Drywall', 'Flooring or tile', 'Concrete or masonry', 'Carpentry or framing',
              'Fencing', 'Landscaping', 'Excavation or grading', 'Welding or metal work', 'Other'],
    'workMix': ['Mostly new construction', 'Mostly remodeling and repair', 'Both'],
    'cooking': ['No cooking', 'Cooking without fryers or open flame', 'Fryers, grills or open flame'],
    'shopReason': ['New business', 'Current policy is renewing', 'Looking for a better price',
                   'Need more coverage', 'A contract or landlord requires it', 'Other'],
    'certs': ['Rarely or never', 'A few times a year', 'Every month', 'Every week or more'],
    'freq3': ['Always', 'Sometimes', 'Never'],
    'claimStatus': ['Closed', 'Open'],
    'policyLine': ['General liability', 'Business owners policy', "Workers' compensation",
                   'Professional liability', 'Commercial property', 'Commercial auto', 'Cyber', 'Umbrella',
                   'Other'],
    'visitors': ['Fewer than 25 a week', '25 to 100 a week', '100 to 500 a week', 'More than 500 a week'],
    'glLimit': ['$300,000 / $600,000', '$500,000 / $1,000,000', '$1,000,000 / $2,000,000',
                '$2,000,000 / $4,000,000', 'Not sure — recommend one'],
    'construction': ['Frame (wood)', 'Joisted masonry (brick or block walls, wood roof)', 'Non-combustible (metal)',
                     'Masonry non-combustible', 'Fire resistive (concrete)', 'Not sure'],
    'roofType': ['Shingle', 'Metal', 'Built-up or flat', 'Tile', 'Other', 'Not sure'],
    'sprinklers': ['Whole building', 'Part of the building', 'None', 'Not sure'],
    'alarm': ['Monitored by a central station', 'Local alarm only', 'None', 'Not sure'],
    'hydrant': ['Within 1,000 feet', 'Farther than 1,000 feet', 'Not sure'],
    'deductible': ['$500', '$1,000', '$2,500', '$5,000', '$10,000', 'Not sure — recommend one'],
    'wcTx': ['We carry workers\u2019 comp now', 'We are a non-subscriber', 'No employees yet', 'Not sure'],
    'wcOwners': ['Include the owners', 'Exclude the owners', 'Some included, some excluded', 'Not sure'],
    'states3': ['TX', 'NM', 'Other state'],
    'profession': ['Accountant, bookkeeper or tax preparer', 'Consultant', 'IT or software', 'Architect or engineer',
                   'Real estate agent or property manager', 'Insurance or financial professional',
                   'Marketing or advertising', 'Graphic design or media', 'Notary or document services',
                   'Personal trainer or fitness professional', 'Beauty professional', 'Home inspector',
                   'Staffing or recruiting', 'Education or tutoring', 'Health or wellness (not a physician)', 'Other'],
    'share': ['Less than 10%', '10% to 25%', '25% to 50%', 'More than 50%'],
    'plLimit': ['$250,000', '$500,000', '$1,000,000', '$2,000,000', 'Not sure — recommend one'],
    'records': ['Fewer than 1,000', '1,000 to 10,000', '10,000 to 100,000', 'More than 100,000', 'Not sure'],
    'sensitive': ['Health information', 'Bank or financial account numbers', 'Social Security numbers',
                  'Driver license numbers', 'None of these'],
    'mfa': ['Yes, everywhere', 'Only on some accounts', 'No', 'Not sure'],
    'cyLimit': ['$100,000', '$250,000', '$500,000', '$1,000,000', 'Not sure — recommend one'],
    'autoUse': ['Service or contracting — tools and crew', 'Delivering our own products',
                'Hauling goods for others for pay (for-hire)', 'Carrying passengers', 'Sales or office errands',
                'Other'],
    'vtype': ['Car or SUV', 'Pickup truck', 'Cargo van', 'Box truck', 'Dump truck', 'Tractor (semi)', 'Trailer',
              'Food truck', 'Bus or passenger van', 'Other'],
    'gvw': ['10,000 lbs or less', '10,001 to 26,000 lbs', 'More than 26,000 lbs', 'Not sure'],
    'owned': ['Owned outright', 'Financed', 'Leased'],
    'radius': ['Within 50 miles', '51 to 200 miles', 'More than 200 miles'],
    'physical': ['Liability only', 'Liability plus damage to the vehicle'],
    'licState': ['TX', 'NM', 'Another U.S. state', 'Mexico', 'Another country'],
    'incidents': ['None', '1', '2', '3 or more'],
    'authority': ['Our own authority', 'Leased onto another carrier', 'Applying for authority', 'Not sure'],
    'cargo': ['General freight', 'Building materials', 'Sand, gravel or dirt', 'Vehicles', 'Household goods',
              'Refrigerated food', 'Machinery or equipment', 'Hazardous materials', 'Other'],
    'cargoLimit': ['No cargo coverage', '$50,000', '$100,000', '$250,000', 'Not sure'],
    'filings': ['Federal (FMCSA)', 'Texas (TxDMV)', 'New Mexico', 'Hazmat (MCS-90)', 'None', 'Not sure'],
    'autoStates': ['Texas', 'New Mexico', 'Arizona', 'Other states'],
    'autoLimit': ['State minimum', '$300,000', '$500,000', '$750,000', '$1,000,000', 'Not sure — recommend one'],
    'umbLimit': ['$1,000,000', '$2,000,000', '$3,000,000', '$5,000,000', 'Not sure — recommend one'],
    'overnight': ['Locked building or shop', 'Locked vehicle', 'At the job site', 'At home'],
    'hr': ['The owner handles it', 'Someone in-house', 'An outside HR company or PEO', 'No one in particular'],
}


def Q(id, kind, req=True, show=None, opts=None, items=None, **extra):
    q = {'id': id, 'kind': kind, 'req': req}
    if show is not None:
        q['show'] = show
    if opts:
        assert opts in OPTIONS, opts
        q['opts'] = opts
    if items:
        q['items'] = items
    q.update(extra)
    return q


def cov(*c):
    return {'cov': list(c)}


def eq(q, v):
    return {'eq': [q, v]}


ANY_LIAB = cov('gl', 'bop', 'wc', 'umbrella', 'advice')
NOT_AUTO_ONLY = cov('gl', 'bop', 'wc', 'pl', 'property', 'cyber', 'umbrella', 'equipment', 'epli', 'advice')
CONTRACTOR = {'in': ['industry', ['Construction or contracting', 'Landscaping or lawn care']]}
FOOD = {'in': ['industry', ['Restaurant, bar or food service', 'Food truck or catering']]}
BUILDING = {'in': ['premises', ['We own the building', 'We lease or rent the space']]}
PROP = cov('bop', 'property')
FOR_HIRE = {'any': [eq('autoUse', 'Hauling goods for others for pay (for-hire)'),
                    {'has': ['autoKinds', 'Tractor (semi)']}]}

# Answers worked out from other answers, never asked. The engine
# (tools/bizquote/engine.js, DERIVE) holds the same rules; keep them together.
#   construction: outside walls wood → Frame; else roof framed in wood →
#   Joisted masonry; else solid masonry walls → concrete floors and roof →
#   Fire resistive, otherwise Masonry non-combustible; no masonry →
#   Non-combustible (metal). "Not sure" on the way → Not sure.
DERIVE = {'construction': ('wallsWood', 'roofWood', 'masonryWalls', 'concrete')}


def derive_construction(a):
    w, r, m, c = (a.get(k) for k in DERIVE['construction'])
    if w is None:
        return None
    if w == 'Yes':
        return 'Frame (wood)'
    if w != 'No':
        return 'Not sure'
    if r is None:
        return None
    if r == 'Yes':
        return 'Joisted masonry (brick or block walls, wood roof)'
    if r != 'No':
        return 'Not sure'
    if m is None:
        return None
    if m == 'No':
        return 'Non-combustible (metal)'
    if m != 'Yes':
        return 'Not sure'
    if c is None:
        return None
    return {'Yes': 'Fire resistive (concrete)', 'No': 'Masonry non-combustible'}.get(c, 'Not sure')


# ------------------------------------------------------------------- pages ---
# section: where the answers go in what is sent (form.<section>; a list goes
# to form.<list id>). Pages appear in this order; 'show' skips a whole page.
PAGES = [
    {'id': 'start', 'section': 'business', 'qs': [
        Q('industry', 'select', opts='industry'),
        Q('state', 'pills', opts='state2'),
    ]},
    # What the business does, in plain words: it suggests coverages to review.
    # Not asked of someone who came for a commercial vehicle.
    {'id': 'facts', 'section': 'business', 'show': {'mode': 'business'}, 'qs': [
        Q('facts', 'checks', req=False, opts='facts'),
    ]},
    {'id': 'coverages', 'section': None, 'qs': []},   # drawn by the engine
    # The company's public registration, looked up by its number, so the
    # screens after it come partly filled in (server/usdot.js).
    {'id': 'dot', 'section': 'auto', 'show': cov('auto'), 'qs': [
        Q('usdot', 'text', req=False, max=20),   # digits only, 8 at most, read by the engine
        # Never asked: what the registration said, once the visitor confirmed
        # it is theirs. For the agent.
        Q('dotRecord', 'text', req=False, auto=True),
    ]},
    {'id': 'business', 'section': 'business', 'qs': [
        Q('entity', 'select', opts='entity'),
        # A sole proprietor often has no business name: the label says so.
        Q('legalName', 'text', max=120, alt=[eq('entity', 'Sole proprietor'), 'labelSole']),
        Q('dba', 'text', req=False, max=120),
        Q('yearStarted', 'year', min=1850),
        Q('experience', 'int', req={'recent': ['yearStarted', 3]}, min=0, max=80),
        Q('website', 'text', req=False, max=200),
        Q('bizPhone', 'phone', req=False),
        Q('bizEmail', 'email', req=False),
    ]},
    {'id': 'owners', 'section': 'business', 'qs': [
        Q('owners', 'list', min=1, max=8, items=[
            Q('name', 'text', max=100),
            Q('title', 'text', req=False, max=60),
            Q('ownership', 'pct', req=False),
            Q('phone', 'phone', req=False),
            Q('email', 'email', req=False),
        ]),
    ]},
    {'id': 'operations', 'section': 'operations', 'qs': [
        Q('description', 'textarea', minlen=25, max=1500),
        Q('naics', 'text', req=False, max=12),
        Q('trade', 'select', show=CONTRACTOR, opts='trade'),
        Q('residentialPct', 'pct', show=CONTRACTOR),
        Q('workMix', 'pills', show=CONTRACTOR, opts='workMix'),
        Q('seats', 'int', req=False, show=eq('industry', 'Restaurant, bar or food service'), min=0, max=5000),
        Q('cooking', 'select', show=FOOD, opts='cooking'),
        Q('hood', 'ynu', show={'all': [FOOD, eq('cooking', 'Fryers, grills or open flame')]}),
        Q('alcoholPct', 'pct', show=FOOD),
        Q('lateHours', 'yn', req=False, show=eq('industry', 'Restaurant, bar or food service')),
        Q('hazards', 'checks', req=ANY_LIAB, show=NOT_AUTO_ONLY, opts='hazards', none='None of these'),
    ]},
    {'id': 'location', 'section': 'location', 'qs': [
        Q('street', 'text', max=120),
        Q('unit', 'text', req=False, max=40),
        Q('city', 'text', max=60),
        Q('zip', 'zip'),
        Q('premises', 'select', opts='premises'),
        Q('mailingSame', 'yn'),
        Q('mailStreet', 'text', show=eq('mailingSame', 'No'), max=120),
        Q('mailCity', 'text', show=eq('mailingSame', 'No'), max=60),
        Q('mailState', 'usstate', show=eq('mailingSame', 'No')),
        Q('mailZip', 'zip', show=eq('mailingSame', 'No')),
        Q('otherLocations', 'yn'),
        Q('otherLocationsList', 'textarea', show=eq('otherLocations', 'Yes'), max=1500),
        Q('outOfState', 'yn'),
        Q('outOfStateWhere', 'text', show=eq('outOfState', 'Yes'), max=200),
        Q('outOfStatePct', 'pct', req=False, show=eq('outOfState', 'Yes')),
    ]},
    {'id': 'size', 'section': 'size', 'qs': [
        Q('revenueLast', 'money', req=NOT_AUTO_ONLY),
        Q('revenueNext', 'money', req=NOT_AUTO_ONLY),
        Q('employeesFull', 'int', min=0, max=100000),
        Q('employeesPart', 'int', min=0, max=100000),
        Q('payroll', 'money', req=cov('wc', 'epli')),
        Q('subs', 'yn', req=ANY_LIAB, show=NOT_AUTO_ONLY),
        Q('subsCost', 'money', show=eq('subs', 'Yes')),
        Q('subsCerts', 'pills', show=eq('subs', 'Yes'), opts='freq3'),
    ]},
    # ---- one page per line, only for the lines chosen ----
    {'id': 'gl', 'section': 'gl', 'show': cov('gl', 'bop', 'umbrella'), 'qs': [
        Q('glLimit', 'select', req=cov('gl', 'bop'), show=cov('gl', 'bop'), opts='glLimit'),
        Q('visitors', 'ynu', show={'not': {'in': ['premises', ['No fixed location — mobile or at job sites']]}}),
        Q('visitorsCount', 'select', show=eq('visitors', 'Yes'), opts='visitors'),
        Q('offsite', 'yn'),
        Q('products', 'yn'),
        Q('resellOnly', 'yn', show=eq('products', 'Yes')),
        Q('ownBrand', 'ynu', show=eq('products', 'Yes')),
        Q('productsDesc', 'textarea', show=eq('products', 'Yes'), max=800),
        Q('imported', 'ynu', show=eq('products', 'Yes')),
    ]},
    {'id': 'space', 'section': 'property', 'show': {'all': [PROP, BUILDING]}, 'qs': [
        Q('needBuilding', 'yn'),
        # Plain questions instead of the class names, which few owners know.
        # The class is worked out from them (derive) for the agent.
        Q('wallsWood', 'ynu'),
        Q('roofWood', 'ynu', show=eq('wallsWood', 'No')),
        Q('masonryWalls', 'ynu', show={'all': [eq('wallsWood', 'No'), eq('roofWood', 'No')]}),
        Q('concrete', 'ynu', show={'all': [eq('wallsWood', 'No'), eq('roofWood', 'No'), eq('masonryWalls', 'Yes')]}),
        Q('construction', 'select', req=False, opts='construction', derive='construction'),
        Q('yearBuilt', 'year', min=1800),
        Q('sqftTotal', 'int', min=50, max=10000000),
        Q('sqftUsed', 'int', req=False, show=eq('premises', 'We lease or rent the space'), min=50, max=10000000),
        Q('stories', 'int', min=1, max=150),
        Q('roofYear', 'year', req=eq('needBuilding', 'Yes'), min=1800),
        Q('roofType', 'select', req=False, opts='roofType'),
        Q('updates', 'text', req=False, show={'lt': ['yearBuilt', 2000]}, max=200),
        Q('sprinklers', 'select', opts='sprinklers'),
        Q('fireAlarm', 'select', opts='alarm'),
        Q('burglarAlarm', 'select', opts='alarm'),
        Q('hydrant', 'select', req=False, opts='hydrant'),
        Q('vacant', 'yn'),
        Q('neighbors', 'text', req=False, max=300),
    ]},
    {'id': 'values', 'section': 'property', 'show': PROP, 'qs': [
        Q('buildingValue', 'money', show=eq('needBuilding', 'Yes')),
        Q('bppValue', 'money'),
        Q('improvements', 'money', req=False, show=eq('premises', 'We lease or rent the space')),
        Q('businessIncome', 'ynu'),
        Q('propDeductible', 'select', opts='deductible'),
        Q('equipmentBreakdown', 'ynu', req=False),
        Q('spoilage', 'ynu', req=False, show=FOOD),
        Q('lienholder', 'text', req=False, show=eq('needBuilding', 'Yes'), max=200),
        Q('cash', 'yn', req=False),
    ]},
    {'id': 'wc', 'section': 'wc', 'show': cov('wc'), 'qs': [
        Q('wcTx', 'select', show=eq('state', 'TX'), opts='wcTx'),
        Q('wcNmCid', 'ynu', show=eq('state', 'NM')),
        Q('wcClasses', 'list', min=1, max=12, items=[
            Q('job', 'text', max=120),
            Q('count', 'int', min=0, max=100000),
            Q('payroll', 'money'),
            Q('where', 'select', opts='states3'),
        ]),
        Q('wcOwners', 'select', opts='wcOwners'),
        Q('wcSubCerts', 'pills', show=eq('subs', 'Yes'), opts='freq3'),
        Q('wcMinors', 'yn'),
        Q('wcHeights', 'yn'),
        Q('wcPeo', 'yn', req=False),
        Q('wcSeasonal', 'yn', req=False),
        Q('wcMod', 'text', req=False, max=12),
        Q('wcSafety', 'yn', req=False),
    ]},
    {'id': 'pl', 'section': 'pl', 'show': cov('pl'), 'qs': [
        Q('profession', 'select', opts='profession'),
        Q('services', 'textarea', minlen=20, max=1200),
        Q('licenses', 'text', req=False, max=200),
        Q('contracts', 'pills', opts='freq3'),
        Q('largestClient', 'select', opts='share'),
        Q('largestJob', 'money', req=False),
        Q('plCurrent', 'yn'),
        Q('retroDate', 'date', req=False, show=eq('plCurrent', 'Yes'), past=True),
        Q('circumstances', 'yn'),
        Q('circumstancesDesc', 'textarea', show=eq('circumstances', 'Yes'), max=1200),
        Q('plLimit', 'select', opts='plLimit'),
    ]},
    {'id': 'cyber', 'section': 'cyber', 'show': cov('cyber'), 'qs': [
        Q('records', 'select', opts='records'),
        Q('sensitive', 'checks', opts='sensitive', none='None of these'),
        Q('cards', 'yn'),
        Q('cardsOutside', 'ynu', show=eq('cards', 'Yes')),
        Q('mfa', 'select', opts='mfa'),
        Q('backups', 'ynu'),
        Q('endpoint', 'ynu', req=False),
        Q('training', 'yn', req=False),
        Q('wireCheck', 'ynu'),
        Q('incident', 'yn'),
        Q('incidentDesc', 'textarea', show=eq('incident', 'Yes'), max=1200),
        Q('cyLimit', 'select', opts='cyLimit'),
    ]},
    {'id': 'autoUse', 'section': 'auto', 'show': cov('auto'), 'qs': [
        Q('autoUse', 'select', opts='autoUse'),
        Q('autoKinds', 'checks', opts='vtype'),
        Q('autoStates', 'checks', opts='autoStates'),
        Q('mexico', 'yn'),
        Q('autoLimit', 'select', opts='autoLimit'),
        Q('hiredNonOwned', 'yn', req=False),
    ]},
    {'id': 'trucking', 'section': 'auto', 'show': {'all': [cov('auto'), FOR_HIRE]}, 'qs': [
        Q('authority', 'select', opts='authority'),
        Q('mc', 'text', req=False, max=12),
        Q('cargo', 'checks', opts='cargo'),
        Q('cargoLimit', 'select', opts='cargoLimit'),
        Q('filings', 'checks', req=False, opts='filings', none='None'),
        Q('hazmat', 'yn'),
    ]},
    {'id': 'vehicles', 'section': 'auto', 'show': cov('auto'), 'qs': [
        Q('commercialVehicles', 'list', min=1, max=25, items=[
            Q('year', 'year', min=1950),
            Q('make', 'text', max=40),
            Q('model', 'text', max=40),
            Q('vin', 'text', req=False, max=17),
            Q('type', 'select', opts='vtype'),
            Q('gvw', 'select', show={'not': {'in': ['@type', ['Car or SUV']]}}, opts='gvw'),
            Q('owned', 'select', opts='owned'),
            Q('lienholder', 'text', req=False, show={'in': ['@owned', ['Financed', 'Leased']]}, max=120),
            Q('garageZip', 'zip'),
            Q('radius', 'select', opts='radius'),
            Q('physical', 'select', opts='physical'),
            Q('value', 'money', show=eq('@physical', 'Liability plus damage to the vehicle')),
        ]),
    ]},
    {'id': 'drivers', 'section': 'auto', 'show': cov('auto'), 'qs': [
        Q('commercialDrivers', 'list', min=1, max=25, items=[
            Q('firstName', 'text', max=60),
            Q('lastName', 'text', max=60),
            Q('dob', 'date', past=True, adult=True),
            Q('licState', 'select', opts='licState'),
            Q('licNumber', 'text', req=False, max=25),
            Q('cdl', 'yn'),
            Q('cdlYears', 'int', show=eq('@cdl', 'Yes'), min=0, max=70),
            Q('incidents', 'select', opts='incidents'),
        ]),
    ]},
    {'id': 'umbrella', 'section': 'umbrella', 'show': cov('umbrella'), 'qs': [
        Q('umbLimit', 'select', opts='umbLimit'),
        Q('umbClaims', 'yn'),
    ]},
    {'id': 'equipment', 'section': 'equipment', 'show': cov('equipment'), 'qs': [
        Q('eqTotal', 'money'),
        Q('eqLargest', 'money', req=False),
        Q('eqList', 'textarea', req=False, max=1500),
        Q('eqOvernight', 'checks', opts='overnight'),
        Q('eqTheft', 'yn'),
        Q('eqRented', 'yn', req=False),
    ]},
    {'id': 'epli', 'section': 'epli', 'show': cov('epli'), 'qs': [
        Q('epliLeft', 'int', min=0, max=100000),
        Q('epliHandbook', 'yn'),
        Q('epliHr', 'select', opts='hr'),
        Q('epliClaims', 'yn'),
        Q('epliClaimsDesc', 'textarea', show=eq('epliClaims', 'Yes'), max=1200),
        Q('epliLayoffs', 'yn', req=False),
    ]},
    # ---- shared again: history and start date, once for every line ----
    {'id': 'history', 'section': 'history', 'qs': [
        Q('insuredNow', 'yn'),
        Q('currentPolicies', 'list', show=eq('insuredNow', 'Yes'), min=1, max=10, items=[
            Q('line', 'select', opts='policyLine'),
            Q('carrier', 'text', max=80),
            Q('expires', 'date', req=False),
            Q('premium', 'money', req=False),
        ]),
        Q('cancelled', 'yn'),
        Q('cancelledWhy', 'textarea', show=eq('cancelled', 'Yes'), max=800),
        Q('claims', 'yn'),
        Q('claimList', 'list', show=eq('claims', 'Yes'), min=1, max=10, items=[
            Q('date', 'date', past=True),
            Q('line', 'select', opts='policyLine'),
            Q('what', 'text', max=200),
            Q('paid', 'money', req=False),
            Q('status', 'pills', opts='claimStatus'),
        ]),
        Q('bankruptcy', 'yn'),
        Q('contract', 'yn'),
        Q('contractWhat', 'textarea', show=eq('contract', 'Yes'), max=1200),
        Q('certs', 'select', req=False, opts='certs'),
        Q('effective', 'date', future=True),
        Q('reason', 'select', req=False, opts='shopReason'),
    ]},
    # Whatever was left blank, asked once more. Drawn by the engine, and only
    # when something is missing; it never stops the visitor.
    {'id': 'missing', 'section': None, 'show': {'missing': True}, 'qs': []},
    {'id': 'review', 'section': None, 'qs': []},     # drawn by the engine
]

# The named steps over the form: 0 Coverages, 1 Business, 2 Details (3 is the
# contact step, which belongs to quote.html).
STEP = {'start': 0, 'facts': 0, 'coverages': 0, 'dot': 1, 'business': 1, 'owners': 1, 'operations': 1, 'location': 1, 'size': 1}
for _p in PAGES:
    _p['step'] = STEP.get(_p['id'], 2)

# The answers that hold the visitor's own words (shown to the agent as typed,
# never sent anywhere else). Everything is behind the agent's login anyway;
# this list only decides what the AMS copy truncates.
LONG_TEXT = [q['id'] for p in PAGES for q in p['qs'] if q['kind'] == 'textarea']


def all_questions():
    for p in PAGES:
        for q in p['qs']:
            yield p, q


def check():
    """The build refuses a schema that contradicts itself."""
    seen = set()
    for p, q in all_questions():
        assert q['id'] not in seen, 'duplicate question id ' + q['id']
        seen.add(q['id'])
        if q['kind'] in ('select', 'pills', 'checks'):
            assert q.get('opts'), q['id'] + ' needs opts'
        if q['kind'] == 'list':
            ids = [i['id'] for i in q['items']]
            assert len(ids) == len(set(ids)), q['id']
        if q.get('none'):
            assert q['none'] in OPTIONS[q['opts']], q['id']
    for k in SUGGEST.values():
        assert all(c in COVERAGES for c in k)
    for k in FACTS.values():
        assert all(c in COVERAGES for c in k)
    assert set(COV_EN) == set(COVERAGES + EXTRA_CHOICES)
    # A condition may only name a question that exists (or a coverage).
    def walk(c, item_ids=()):
        if not isinstance(c, dict):
            return
        for k, v in c.items():
            if k in ('all', 'any'):
                for x in v:
                    walk(x, item_ids)
            elif k == 'not':
                walk(v, item_ids)
            elif k == 'cov':
                assert all(x in COV_EN for x in v), v
            elif k == 'set':
                assert v in seen, v
            elif k == 'mode':
                assert v in ('business', 'commercial'), v
            elif k == 'missing':
                assert v is True
            else:
                ref = v[0]
                if ref.startswith('@'):
                    assert ref[1:] in item_ids, ref
                else:
                    assert ref in seen, ref
    for p, q in all_questions():
        walk(p.get('show'))
        walk(q.get('show'))
        if q.get('alt'):
            walk(q['alt'][0])
        if q.get('derive'):
            assert q['derive'] in DERIVE, q['id']
        if isinstance(q['req'], dict):
            walk(q['req'])
        for i in q.get('items') or []:
            ids = [x['id'] for x in q['items']]
            walk(i.get('show'), ids)
            if isinstance(i['req'], dict):
                walk(i['req'], ids)
    return len(seen)


def _selftest():
    d = derive_construction
    assert d({}) is None
    assert d({'wallsWood': 'Yes'}) == 'Frame (wood)'
    assert d({'wallsWood': 'Not sure'}) == 'Not sure'
    assert d({'wallsWood': 'No', 'roofWood': 'Yes'}).startswith('Joisted')
    assert d({'wallsWood': 'No', 'roofWood': 'No', 'masonryWalls': 'No'}) == 'Non-combustible (metal)'
    assert d({'wallsWood': 'No', 'roofWood': 'No', 'masonryWalls': 'Yes', 'concrete': 'Yes'}) == 'Fire resistive (concrete)'
    assert d({'wallsWood': 'No', 'roofWood': 'No', 'masonryWalls': 'Yes', 'concrete': 'No'}) == 'Masonry non-combustible'
    assert d({'wallsWood': 'No', 'roofWood': 'No', 'masonryWalls': 'Yes', 'concrete': 'Not sure'}) == 'Not sure'
    for v in ('Frame (wood)', 'Not sure'):
        assert v in OPTIONS['construction']


if __name__ == '__main__':
    _selftest()
    n = check()
    print('bizquote schema ok:', n, 'questions on', len(PAGES), 'pages')
