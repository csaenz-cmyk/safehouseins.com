// The lines of insurance a request can be for.
//
// QUOTE_LINES are the five the quote form (quote.html) asks about in full:
// what it sends is the AMS contract, and a copy goes to the AMS Callback Queue.
//
// REQUEST_LINES are the ones with no online questionnaire. /request/ asks a
// few questions and an agent takes it from there. They are saved, announced
// and read exactly like the others, but they are NOT copied to the AMS: its
// /web-quote endpoint knows the five quote lines and nothing else, and sending
// it a general liability request would file a car quote with no car in it.
// Add a line to the AMS first, then move it here out of REQUEST_LINES' guard
// in server/quote-ams.js.
export const QUOTE_LINES = ['car', 'home', 'moto', 'commercial', 'renters'];
export const REQUEST_LINES = ['gl', 'bop', 'wc', 'pl', 'property', 'trucking', 'mexico', 'mobilehome'];
export const LINES = [...QUOTE_LINES, ...REQUEST_LINES];

// What the agency reads: the notice's subject and the request page's heading.
export const LINE_EN = {
  car: 'Auto', home: 'Home', moto: 'Motorcycle', commercial: 'Commercial vehicle', renters: 'Renters',
  gl: 'General liability', bop: 'Business owners policy (BOP)', wc: "Workers' compensation",
  pl: 'Professional liability', property: 'Commercial property', trucking: 'Trucking',
  mexico: 'Mexico tourist auto', mobilehome: 'Mobile home',
};
