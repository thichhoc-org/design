/* Every template, by the name a document's front matter uses. */
import { certificate, letterhead, quotation, report } from "./company.js";
import { formulaSheet, handout, worksheet } from "./learning.js";
import { officialLetter } from "./official-letter.js";

export const TEMPLATES = Object.freeze(
  Object.fromEntries([worksheet, handout, formulaSheet, letterhead, officialLetter, quotation, report, certificate].map((t) => [t.name, t])),
);
