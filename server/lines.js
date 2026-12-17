// The lines of insurance a request can be for.
//
// QUOTE_LINES are the five the quote form (quote.html) asks about in full:
// what it sends is the AMS contract, and a copy goes to the AMS Callback Queue.
//
// REQUEST_LINES are the ones with no online questionnaire. /request/ asks a
// few questions and an agent takes it from there. They are saved, announced
// and read exactly like the others. They are copied to the AMS only where
// AMS_REQUEST_LINES=1 (server/quote-ams.js): its /web-quote endpoint has to
// learn these line names first, and until then it answers 400 to each one.
// docs/ams-request-lines.md has the change the AMS needs.
export const QUOTE_LINES = ['car', 'home', 'moto', 'commercial', 'renters'];
export const REQUEST_LINES = ['gl', 'bop', 'wc', 'pl', 'property', 'trucking', 'mexico', 'mobilehome'];
// 'business' is the questionnaire on /quote for every business coverage at
// once (tools/bizquote_data.py): which ones travel in form.coverageCodes. A
// request for commercial vehicles alone keeps the line 'commercial', which the
// AMS already knows; one that adds any other coverage is 'business', which the
// AMS has to learn, so its copy waits for AMS_REQUEST_LINES=1 like the others.
//
// gl, bop, wc, pl, property and trucking are no longer offered on /request —
// they are coverages of 'business' and 'commercial' now — but stay accepted
// and readable: a page cached before the change can still send one, and the
// requests already stored keep their line.
export const BIZ_LINES = ['business'];
export const LINES = [...QUOTE_LINES, ...REQUEST_LINES, ...BIZ_LINES];
// Copied to the AMS only once it has been taught these names.
export const AMS_GATED_LINES = [...REQUEST_LINES, ...BIZ_LINES];

// What the agency reads: the notice's subject and the request page's heading.
export const LINE_EN = {
  car: 'Auto', home: 'Home', moto: 'Motorcycle', commercial: 'Commercial vehicle', renters: 'Renters',
  gl: 'General liability', bop: 'Business owners policy (BOP)', wc: "Workers' compensation",
  pl: 'Professional liability', property: 'Commercial property', trucking: 'Trucking',
  mexico: 'Mexico tourist auto', mobilehome: 'Mobile home',
  business: 'Business insurance',
};
