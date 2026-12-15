#!/usr/bin/env python3
"""The landing pages: which exist, where, and what each one links to.

The words are in locales/<lang>/landings.json under items.<key> — English and
Spanish side by side, same structure. Rendering is tools/genlanding.py.

RULES THIS FILE FOLLOWS, AND WHY

One page per search intent. Before adding a page, look for the page that
already answers the question: 21 guides under /learn/, 110 blog articles, 129
city pages. "Cheap" and "affordable" are one page, not two. "No licence" has a
guide and two articles already and gets no fourth page — the new pages link to
the guide instead. A second page for the same question does not rank twice; it
makes the two compete.

No page made by swapping a place name. A city gets a page for a product only
when there is something true to say about that product in that city that is
not true of the next city: the office is there, the border is there, the post
is there. That is why El Paso has nine and Las Cruces has a hub. A hundred
pages that differ by one noun are doorway pages; search engines treat them as
such and so does the reader.

No prices, no rankings, no promised discounts — the rules of
tools/guides_data.py, for the same reasons. Statutory figures are named and
carry a source: SOURCES below is every official page a figure came from, and
each page lists its own. A figure with no source row does not go on a page.

Only Texas and New Mexico. The agency is licensed in two states; a page for a
third would advertise something it cannot sell.

A PAGE

  path      where it is written, in the English tree. A directory nothing else
            writes: genlanding.check() refuses a clash with a root page.
  key       its copy: landings.items.<key>
  kind      'hub' (card grids), 'local' (a product or need in one city),
            'pillar' (a line of insurance, both states)
  kick      the chip above the headline: landings.kick.<kick>
  quote     the quote form's product ('car', 'home', 'renters', 'moto',
            'commercial'), or None where the form has no such product — then
            the buttons are call and text, not a form that cannot take it
  service   landings.service.<id>, the serviceType in the structured data
  area      (city, state) for a local page; states for a pillar
  crumbs    link references that come before the path's own ancestors
  sections  hubs: one (name, [references]) per grid, the headings being
            items.<key>.sections in the same order
  related   the cards at the foot
  sources   ids in SOURCES

A link reference is L:key (a page here), G:slug (a guide), B:slug (a blog
article) or X:id (anything else: EXTRA below, words in landings.links.<id>).
"""

# Every official page a fact on these pages was read from (December 2026).
SOURCES = {
    'tdi-auto': 'https://www.tdi.texas.gov/pubs/consumer/cb020.html',
    'tdi-save': 'https://www.tdi.texas.gov/tips/how-to-save-money-on-car-insurance.html',
    'tdi-home': 'https://www.tdi.texas.gov/pubs/consumer/cb025.html',
    'tdi-deductibles': 'https://www.tdi.texas.gov/tips/deductibles.html',
    'tdi-renters': 'https://www.tdi.texas.gov/tips/renters-insurance.html',
    'tdi-moto': 'https://www.tdi.texas.gov/tips/motorcycles.html',
    'tdi-mobile': 'https://www.tdi.texas.gov/tips/how-to-get-insurance-for-a-manufactured-home.html',
    'tdi-business': 'https://www.tdi.texas.gov/general/business-insurance.html',
    'tdi-gl': 'https://www.tdi.texas.gov/pubs/pc/pcgenliab.html',
    'tdi-wc': 'https://www.tdi.texas.gov/wc/employer/index.html',
    'tdi-delivery': 'https://www.tdi.texas.gov/tips/delivering-packages-what-to-know-about-auto-insurance.html',
    'dps-sr22': 'https://www.dps.texas.gov/section/driver-license/financial-responsibility-insurance-certificate-sr-22',
    'tx-code-521': 'https://tcss.legis.texas.gov/resources/TN/htm/TN.521.htm',
    'txdmv-new': 'https://www.txdmv.gov/motorists/new-to-texas',
    'txdmv-carrier': 'https://www.txdmv.gov/motor-carriers/txdmv-number',
    'txdmv-texassure': 'https://www.txdmv.gov/motorists/register-your-vehicle/texassure-insurance-verification',
    'nm-mvd-insurance': 'https://www.mvd.newmexico.gov/vehicles/insurance/',
    'nm-mvd-minimum': 'https://www.mvd.newmexico.gov/what-automobile-insurance-am-i-required-to-have-in-new-mexico/',
    'nm-wca': 'https://www.workerscomp.nm.gov/faqs/',
    'fmcsa-387': 'https://www.ecfr.gov/current/title-49/subtitle-B/chapter-III/subchapter-B/part-387',
    'state-mexico': 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Mexico.html',
    'dps-reciprocity': 'https://www.dps.texas.gov/section/driver-license/driving-privilege-reciprocity',
    'dps-lawful': 'https://www.dps.texas.gov/section/driver-license/us-citizenship-or-lawful-presence-requirement',
    'dps-identity': 'https://www.dps.texas.gov/section/driver-license/identification-requirements',
    'dps-odl': 'https://www.dps.texas.gov/section/driver-license/occupational-driver-license',
    'tx-code-601': 'https://tcss.legis.texas.gov/resources/TN/htm/TN.601.htm',
    'tx-code-643': 'https://tcss.legis.texas.gov/resources/TN/htm/TN.643.htm',
    'tx-ins-1952': 'https://tcss.legis.texas.gov/resources/IN/htm/IN.1952.htm',
    'tx-ins-1811': 'https://tcss.legis.texas.gov/resources/IN/htm/IN.1811.htm',
    'tx-labor-406': 'https://tcss.legis.texas.gov/resources/LA/htm/LA.406.htm',
    'tx-occ-1301': 'https://tcss.legis.texas.gov/resources/OC/htm/OC.1301.htm',
    'tx-occ-1302': 'https://tcss.legis.texas.gov/resources/OC/htm/OC.1302.htm',
    'tx-occ-1305': 'https://tcss.legis.texas.gov/resources/OC/htm/OC.1305.htm',
    'tdi-coi-faq': 'https://www.tdi.texas.gov/certificates/faq.html',
    'txdmv-how': 'https://www.txdmv.gov/motor-carriers/how-to-be-a-motor-carrier',
    'txdmv-id-2026': 'https://www.txdmv.gov/sites/default/files/body-files/RTB_001-26_ID_Requirements_for_Vehicle_Registration_Transaction.pdf',
    'nm-mvd-license': 'https://www.mvd.newmexico.gov/nm-drivers-licenses-ids/drivers-license/apply-for-a-new-driving-credential/',
    'nm-mvd-standard-docs': 'https://www.mvd.newmexico.gov/wp-content/uploads/2023/05/RevisedStandardacceptabledocs3.10.23.pdf',
}

# Pages another generator writes. Paths as the site links to them from the root.
EXTRA = {
    'auto': 'auto-insurance.html',
    'home': 'home-insurance.html',
    'renters': 'renters-insurance.html',
    'moto': 'motorcycle-insurance.html',
    'commercial': 'commercial-insurance.html',
    'rideshare': 'rideshare-insurance.html',
    'learn': 'learn/',
    'tx-cities': 'car-insurance/texas/',
    'nm-cities': 'car-insurance/new-mexico/',
    'ep-car': 'car-insurance/texas/el-paso/',
    'lc-car': 'car-insurance/new-mexico/las-cruces/',
    'horizon-car': 'car-insurance/texas/horizon-city/',
    'socorro-car': 'car-insurance/texas/socorro/',
    'sunland-car': 'car-insurance/new-mexico/sunland-park/',
    'anthony-nm-car': 'car-insurance/new-mexico/anthony/',
    'contact': 'contact.html',
}

SITUATIONS_TX = ['G:low-down-payment-car-insurance', 'G:same-day-car-insurance',
                 'G:first-time-car-insurance', 'G:car-insurance-for-international-drivers',
                 'G:car-insurance-without-a-license', 'G:high-risk-car-insurance',
                 'G:car-insurance-after-a-ticket', 'G:car-insurance-after-an-accident',
                 'G:car-insurance-after-a-dwi', 'G:car-insurance-after-a-lapse',
                 'G:car-insurance-for-seniors', 'G:adding-a-teen-driver']

PAGES = [
    # ------------------------------------------------------------- hubs ---
    {'path': 'texas/', 'key': 'tx', 'kind': 'hub', 'kick': 'state', 'quote': 'car',
     'sections': [
         ('lines', ['X:auto', 'X:home', 'X:renters', 'X:moto', 'L:mobile-home', 'X:commercial',
                    'L:biz', 'X:rideshare']),
         ('rules', ['G:texas-car-insurance-requirements', 'G:sr-22-texas-new-mexico',
                    'B:driving-without-car-insurance-texas',
                    'B:moving-to-texas-car-insurance-registration-license',
                    'B:motorcycle-insurance-requirements-texas',
                    'B:is-general-liability-insurance-required-texas']),
         ('needs', SITUATIONS_TX),
         ('places', ['L:ep', 'X:tx-cities']),
     ],
     'sources': ['tdi-auto', 'txdmv-texassure', 'tdi-home', 'tdi-wc', 'txdmv-carrier']},
    {'path': 'new-mexico/', 'key': 'nm', 'kind': 'hub', 'kick': 'state', 'quote': 'car',
     'sections': [
         ('lines', ['X:auto', 'X:home', 'X:renters', 'X:moto', 'L:mobile-home', 'X:commercial',
                    'L:biz']),
         ('rules', ['G:new-mexico-car-insurance-requirements',
                    'B:driving-without-car-insurance-new-mexico',
                    'B:uninsured-motorist-coverage-required-new-mexico',
                    'B:car-insurance-without-drivers-license-new-mexico',
                    'B:moving-to-new-mexico-car-insurance-guide',
                    'B:motorcycle-insurance-requirements-new-mexico']),
         ('needs', ['G:low-down-payment-car-insurance', 'G:first-time-car-insurance',
                    'G:high-risk-car-insurance', 'G:car-insurance-after-a-dwi',
                    'G:adding-a-teen-driver', 'G:car-insurance-for-seniors']),
         ('places', ['L:lc', 'X:nm-cities', 'B:el-paso-work-new-mexico-auto-insurance']),
     ],
     'sources': ['nm-mvd-minimum', 'nm-mvd-insurance', 'nm-wca']},
    {'path': 'texas/el-paso/', 'key': 'ep', 'kind': 'hub', 'kick': 'elpaso', 'quote': 'car',
     'office': True,
     'sections': [
         ('car', ['X:ep-car', 'L:ep-cheap', 'L:ep-sr22', 'L:ep-nonowner-sr22', 'L:ep-mexdocs', 'L:ep-fortbliss', 'L:ep-mexico',
                  'B:compare-car-insurance-quotes-el-paso-texas']),
         ('home', ['L:ep-home', 'L:ep-renters', 'L:ep-moto', 'L:mobile-home']),
         ('business', ['L:ep-commercial', 'L:ep-business', 'L:biz-truck']),
         ('nearby', ['X:horizon-car', 'X:socorro-car', 'X:sunland-car', 'L:lc']),
     ]},
    {'path': 'new-mexico/las-cruces/', 'key': 'lc', 'kind': 'hub', 'kick': 'lascruces',
     'quote': 'car',
     'sections': [
         ('car', ['X:lc-car', 'G:new-mexico-car-insurance-requirements',
                  'B:el-paso-work-new-mexico-auto-insurance',
                  'B:compare-car-insurance-quotes-new-mexico',
                  'B:how-much-does-car-insurance-cost-new-mexico',
                  'B:liability-vs-full-coverage-car-insurance-new-mexico']),
         ('more', ['X:home', 'X:renters', 'L:mobile-home', 'L:biz', 'L:biz-wc', 'X:moto']),
     ],
     'sources': ['nm-mvd-minimum', 'nm-mvd-insurance']},

    # ---------------------------------------------------------- El Paso ---
    {'path': 'texas/el-paso/cheap-car-insurance/', 'key': 'ep-cheap', 'kind': 'local',
     'kick': 'elpaso', 'quote': 'car', 'service': 'car', 'area': ('El Paso', 'tx'),
     'related': ['X:ep-car', 'G:low-down-payment-car-insurance', 'G:how-to-save-on-car-insurance',
                 'G:car-insurance-discounts', 'B:compare-car-insurance-quotes-el-paso-texas',
                 'G:same-day-car-insurance'],
     'sources': ['tdi-auto', 'tdi-save']},
    {'path': 'texas/el-paso/fort-bliss-car-insurance/', 'key': 'ep-fortbliss', 'kind': 'local',
     'kick': 'elpaso', 'quote': 'car', 'service': 'car', 'area': ('El Paso', 'tx'),
     'related': ['X:ep-car', 'L:ep-cheap', 'L:ep-renters', 'L:ep-mexico',
                 'B:moving-to-texas-car-insurance-registration-license',
                 'G:new-driver-car-insurance'],
     'sources': ['tx-code-521', 'txdmv-new', 'tdi-auto']},
    {'path': 'texas/el-paso/sr-22-insurance/', 'key': 'ep-sr22', 'kind': 'local',
     'kick': 'elpaso', 'quote': 'car', 'service': 'sr22', 'area': ('El Paso', 'tx'),
     'related': ['L:ep-nonowner-sr22', 'G:sr-22-texas-new-mexico', 'G:non-owner-car-insurance', 'B:what-is-sr22-texas',
                 'G:car-insurance-after-a-dwi', 'G:high-risk-car-insurance',
                 'B:driving-without-car-insurance-texas'],
     'sources': ['dps-sr22']},
    {'path': 'texas/el-paso/non-owner-sr-22-insurance/',
     'key': 'ep-nonowner-sr22',
     'kind': 'local',
     'kick': 'elpaso',
     'quote': None,
     'service': 'sr22',
     'area': ('El Paso', 'tx'),
     'related': ['L:ep-sr22', 'G:non-owner-car-insurance', 'G:sr-22-texas-new-mexico', 'B:what-is-sr22-texas', 'G:car-insurance-without-a-license', 'G:high-risk-car-insurance'],
     'sources': ['dps-sr22', 'tx-code-601', 'dps-odl', 'tx-ins-1952']},
    {'path': 'texas/el-paso/car-insurance-mexican-license-matricula/',
     'key': 'ep-mexdocs',
     'kind': 'local',
     'kick': 'elpaso',
     'quote': 'car',
     'service': 'car',
     'area': ('El Paso', 'tx'),
     'related': ['G:car-insurance-without-a-license', 'G:car-insurance-for-international-drivers', 'B:drive-texas-mexican-drivers-license', 'L:ep-mexico', 'B:car-insurance-without-drivers-license-texas', 'X:ep-car'],
     'sources': ['dps-reciprocity', 'tx-code-521', 'dps-lawful', 'dps-identity', 'tx-code-601', 'tx-ins-1952', 'txdmv-id-2026', 'nm-mvd-license', 'nm-mvd-standard-docs', 'tdi-auto']},
    {'path': 'texas/el-paso/home-insurance/', 'key': 'ep-home', 'kind': 'local',
     'kick': 'elpaso', 'quote': 'home', 'service': 'home', 'area': ('El Paso', 'tx'),
     'related': ['X:home', 'B:buying-house-texas-homeowners-insurance',
                 'B:how-home-insurance-deductibles-work-texas',
                 'B:does-homeowners-insurance-cover-roof-damage-texas',
                 'B:flood-vs-homeowners-insurance-texas', 'L:mobile-home'],
     'sources': ['tdi-home', 'tdi-deductibles']},
    {'path': 'texas/el-paso/renters-insurance/', 'key': 'ep-renters', 'kind': 'local',
     'kick': 'elpaso', 'quote': 'renters', 'service': 'renters', 'area': ('El Paso', 'tx'),
     'related': ['X:renters', 'B:el-paso-renters-insurance-move-in-checklist',
                 'B:is-renters-insurance-required-texas', 'B:renters-insurance-roommates-texas',
                 'B:college-student-renters-insurance-texas', 'L:ep-fortbliss'],
     'sources': ['tdi-renters']},
    {'path': 'texas/el-paso/commercial-auto-insurance/', 'key': 'ep-commercial', 'kind': 'local',
     'kick': 'elpaso', 'quote': 'commercial', 'service': 'commercial', 'area': ('El Paso', 'tx'),
     'related': ['X:commercial', 'B:el-paso-commercial-auto-coverage-checklist',
                 'B:commercial-auto-insurance-requirements-texas',
                 'B:contractor-service-van-insurance-texas', 'L:biz-truck', 'L:ep-business'],
     'sources': ['tdi-delivery', 'txdmv-carrier']},
    {'path': 'texas/el-paso/motorcycle-insurance/', 'key': 'ep-moto', 'kind': 'local',
     'kick': 'elpaso', 'quote': 'moto', 'service': 'moto', 'area': ('El Paso', 'tx'),
     'related': ['X:moto', 'B:motorcycle-insurance-requirements-texas',
                 'B:motorcycle-insurance-requirements-new-mexico', 'G:uninsured-motorist-coverage',
                 'L:ep-mexico', 'L:ep'],
     'sources': ['tdi-moto']},
    {'path': 'texas/el-paso/mexico-auto-insurance/', 'key': 'ep-mexico', 'kind': 'local',
     'kick': 'elpaso', 'quote': None, 'request': 'mexico', 'service': 'mexico', 'area': ('El Paso', 'tx'),
     'related': ['G:mexico-auto-insurance', 'B:drive-texas-mexican-drivers-license',
                 'G:car-insurance-for-international-drivers', 'X:ep-car', 'L:ep-commercial',
                 'L:ep'],
     'sources': ['tdi-auto', 'state-mexico']},
    {'path': 'texas/el-paso/business-insurance/', 'key': 'ep-business', 'kind': 'local',
     'kick': 'elpaso', 'quote': None, 'request': '', 'service': 'business', 'area': ('El Paso', 'tx'),
     'related': ['L:biz-gl', 'L:biz-bop', 'L:biz-wc', 'L:ep-commercial', 'L:biz-prop',
                 'L:biz-pl'],
     'sources': ['tdi-business', 'tdi-wc']},

    # --------------------------------------------- business, both states ---
    {'path': 'business-insurance/', 'key': 'biz', 'kind': 'hub', 'kick': 'business',
     'quote': None, 'request': '',
     'sections': [
         ('lines', ['L:biz-gl', 'L:biz-contractors', 'L:biz-coi', 'L:biz-bop', 'L:biz-prop',
                    'L:biz-wc', 'L:biz-pl', 'L:biz-truck', 'L:biz-truck-permian', 'X:commercial']),
         ('places', ['L:ep-business', 'L:ep-commercial']),
         ('reading', ['B:general-liability-insurance-texas-contractors',
                      'B:commercial-property-vs-general-liability-texas',
                      'B:commercial-auto-insurance-requirements-texas',
                      'B:small-business-fleet-insurance-texas',
                      'B:food-truck-commercial-auto-insurance-texas',
                      'B:general-liability-insurance-texas-commercial-tenants']),
     ],
     'sources': ['tdi-business']},
    {'path': 'business-insurance/general-liability/', 'key': 'biz-gl', 'kind': 'pillar',
     'kick': 'business', 'quote': None, 'request': 'gl', 'service': 'gl',
     'related': ['B:general-liability-insurance-texas-contractors',
                 'B:general-liability-insurance-cost-factors-texas',
                 'B:customer-injuries-general-liability-texas-business',
                 'L:biz-contractors', 'L:biz-coi',
                 'B:commercial-property-vs-general-liability-texas', 'L:ep-business'],
     'sources': ['tdi-gl', 'tdi-business']},
    {'path': 'business-insurance/contractors/',
     'key': 'biz-contractors',
     'kind': 'pillar',
     'kick': 'business',
     'quote': None,
     'request': 'gl',
     'service': 'gl',
     'related': ['B:general-liability-insurance-texas-contractors', 'L:biz-coi', 'L:biz-gl', 'L:biz-wc', 'B:contractor-service-van-insurance-texas', 'L:ep-commercial'],
     'sources': ['tdi-gl', 'tdi-wc', 'tx-labor-406', 'nm-wca', 'tx-occ-1301', 'tx-occ-1305', 'tx-occ-1302']},
    {'path': 'business-insurance/certificate-of-insurance/',
     'key': 'biz-coi',
     'kind': 'pillar',
     'kick': 'business',
     'quote': None,
     'request': 'gl',
     'service': 'gl',
     'related': ['B:certificates-of-insurance-general-liability-texas', 'B:commercial-auto-certificate-of-insurance-texas', 'L:biz-contractors', 'L:biz-gl', 'L:biz-wc', 'L:ep-business'],
     'sources': ['tx-ins-1811', 'tdi-coi-faq']},
    {'path': 'business-insurance/business-owners-policy/', 'key': 'biz-bop', 'kind': 'pillar',
     'kick': 'business', 'quote': None, 'request': 'bop', 'service': 'bop',
     'related': ['L:biz-gl', 'L:biz-prop', 'B:general-liability-vs-business-owners-policy-texas',
                 'B:commercial-property-insurance-business-tenants-texas', 'L:biz-wc',
                 'L:ep-business'],
     'sources': ['tdi-business']},
    {'path': 'business-insurance/trucking-insurance/', 'key': 'biz-truck', 'kind': 'pillar',
     'kick': 'business', 'quote': None, 'request': 'trucking', 'service': 'trucking',
     'related': ['L:biz-truck-permian', 'B:texas-motor-carrier-form-e-insurance', 'X:commercial', 'L:ep-commercial',
                 'B:commercial-auto-insurance-requirements-texas',
                 'B:work-truck-commercial-auto-insurance-texas', 'L:biz-gl'],
     'sources': ['fmcsa-387', 'txdmv-carrier']},
    {'path': 'business-insurance/trucking-insurance/midland-odessa/',
     'key': 'biz-truck-permian',
     'kind': 'pillar',
     'kick': 'business',
     'quote': None,
     'request': 'trucking',
     'service': 'trucking',
     'states': ('tx',),
     'related': ['L:biz-truck', 'B:texas-motor-carrier-form-e-insurance', 'B:commercial-auto-insurance-requirements-texas', 'L:biz-gl', 'L:biz-wc', 'L:biz-coi'],
     'sources': ['txdmv-carrier', 'txdmv-how', 'tx-code-643', 'fmcsa-387']},
    {'path': 'business-insurance/workers-compensation/', 'key': 'biz-wc', 'kind': 'pillar',
     'kick': 'business', 'quote': None, 'request': 'wc', 'service': 'wc',
     'related': ['L:biz-gl', 'L:biz-bop', 'L:biz-truck', 'L:ep-business',
                 'B:general-liability-insurance-texas-contractors', 'L:biz'],
     'sources': ['tdi-wc', 'nm-wca']},
    {'path': 'business-insurance/professional-liability/', 'key': 'biz-pl', 'kind': 'pillar',
     'kick': 'business', 'quote': None, 'request': 'pl', 'service': 'pl',
     'related': ['B:general-vs-professional-liability-texas', 'L:biz-gl', 'L:biz-bop', 'L:biz',
                 'L:ep-business', 'L:biz-prop'],
     'sources': ['tdi-business']},
    {'path': 'business-insurance/commercial-property/', 'key': 'biz-prop', 'kind': 'pillar',
     'kick': 'business', 'quote': None, 'request': 'property', 'service': 'property',
     'related': ['B:commercial-building-insurance-texas',
                 'B:commercial-property-insurance-cost-texas',
                 'B:commercial-property-fire-smoke-damage-texas',
                 'B:compare-commercial-property-insurance-quotes-texas', 'L:biz-bop', 'L:biz-gl'],
     'sources': ['tdi-business', 'tdi-deductibles']},

    # ------------------------------------------------------ mobile homes ---
    {'path': 'mobile-home-insurance/', 'key': 'mobile-home', 'kind': 'pillar', 'kick': 'home',
     'quote': None, 'request': 'mobilehome', 'service': 'mobile', 'crumbs': ['X:home'],
     'related': ['B:manufactured-home-insurance-quote-checklist-texas',
                 'B:manufactured-home-insurance-cost-factors-texas',
                 'B:manufactured-home-water-flood-coverage-texas',
                 'B:manufactured-home-belongings-liability-texas',
                 'B:manufactured-home-storm-claim-checklist-texas', 'L:ep-home'],
     'sources': ['tdi-mobile', 'tdi-deductibles']},
]
