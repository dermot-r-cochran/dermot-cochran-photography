// The retired subjects as a list for src/subjects/retired.njk, with the date
// spelled out. The rule and the data are in lib/derivations.js.
const { RETIRED_SUBJECTS } = require("../../lib/derivations.js");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function longDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

module.exports = Object.entries(RETIRED_SUBJECTS).map(([name, r]) => ({
  name,
  slug: r.slug,
  retired: r.retired,
  retiredLong: longDate(r.retired),
  successors: r.successors
}));
