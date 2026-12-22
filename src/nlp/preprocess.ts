// Text normalisation for SMS and bank transaction descriptions.
//
// SMS alerts are full of noise that has nothing to do with the merchant:
// amounts, dates, times, card numbers, reference numbers and boilerplate
// ("Avl Bal", "Ref", "debited from A/c"). Left in, the model learns from the
// wrong words. Everything here is deterministic and dependency free.

/** Bank shorthand that is expanded before tokens are filtered. */
const EXPANSIONS: Record<string, string> = {
  acct: 'account',
  amt: 'amount',
  avl: 'available',
  bal: 'balance',
  bkg: 'booking',
  cr: 'credit',
  dr: 'debit',
  elec: 'electricity',
  ins: 'insurance',
  pmt: 'payment',
  pymt: 'payment',
  rech: 'recharge',
  sal: 'salary',
  subs: 'subscription',
  tkt: 'ticket',
  txn: 'transaction',
  wdl: 'withdrawal',
}

/** Function words plus bank / SMS filler that appears in every category. */
const STOPWORDS: ReadonlySet<string> = new Set([
  'a', 'about', 'after', 'all', 'also', 'am', 'an', 'and', 'any', 'are', 'as', 'at', 'be', 'been', 'before', 'being', 'but', 'by',
  'can', 'could', 'did', 'do', 'does', 'for', 'from', 'had', 'has', 'have', 'he', 'her', 'his', 'how', 'i', 'if', 'in', 'into', 'is',
  'it', 'its', 'may', 'me', 'might', 'more', 'most', 'my', 'no', 'not', 'of', 'on', 'or', 'our', 'out', 'over', 'please', 's',
  'shall', 'she', 'should', 'so', 'some', 'such', 'than', 'thank', 'thanks', 'that', 'the', 'their', 'them', 'then', 'there',
  'these', 'they', 'this', 'those', 'through', 'to', 'too', 'under', 'up', 'us', 'very', 'was', 'we', 'were', 'what', 'when',
  'where', 'which', 'while', 'who', 'will', 'with', 'would', 'you', 'your',
  'account', 'alert', 'amount', 'available', 'balance', 'bank', 'card', 'customer', 'dear', 'done', 'ending', 'id', 'info',
  'information', 'made', 'message', 'msg', 'notification', 'number', 'order', 'ref', 'reference', 'rupee', 'rupees', 'successful',
  'successfully', 'total', 'towards', 'transaction', 'txn', 'update', 'used', 'using', 'via', 'xx', 'xxx', 'xxxx', 'rs', 'inr', 'usd', 'eur', 'gbp',
  'jan', 'january', 'feb', 'february', 'mar', 'march', 'apr', 'april', 'jun', 'june', 'jul', 'july', 'aug', 'august', 'sep',
  'sept', 'september', 'oct', 'october', 'nov', 'november', 'dec', 'december',
])

/**
 * Lowercase, remove URLs, amounts, dates and times, and turn separators
 * (slashes, stars, ampersands, punctuation) into spaces.
 */
function normalizeText(input: string): string {
  let text = input.normalize('NFKC').toLowerCase()
  text = text.replace(/https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+/g, ' ')
  // Amounts: "Rs.1,240.50", "INR 9,820", "$12.40", "€30", "1000 rs".
  text = text.replace(/(?:rs\.?|inr|usd|eur|gbp|aed|₹|\$|€|£)\s*\d[\d,]*(?:\.\d+)?(?:\s*\/-)?/g, ' ')
  text = text.replace(/\d[\d,]*(?:\.\d+)?\s*(?:rs|inr|usd|eur|gbp)\b\.?/g, ' ')
  // Dates: "12-06-26", "03-Jul-26", "12/06/2026".
  text = text.replace(/\b\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}\b/g, ' ')
  text = text.replace(/\b\d{1,2}[-/ ]?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[-/ ]?\d{0,4}\b/g, ' ')
  // Times: "14:32", "14:32:10".
  text = text.replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ')
  // Keep only letters and digits here; the tokenizer takes letter runs, so
  // leftover numbers ("XX4412", "Ref 614233", "SG-812") disappear on their own.
  return text.replace(/[^a-z0-9]+/g, ' ').trim()
}

/** A light plural stemmer. It keeps merchant names and verb forms intact. */
function stem(token: string): string {
  if (token.length <= 3) return token
  if (token.endsWith('ies') && token.length > 4) return `${token.slice(0, -3)}y`
  if (token.endsWith('s') && !/(?:ss|us|is|as|os)$/.test(token)) return token.slice(0, -1)
  return token
}

/** Clean, expand, stem and filter one description into content tokens. */
export function tokenize(input: string): string[] {
  const runs = normalizeText(input).match(/[a-z]+/g) ?? []
  const tokens: string[] = []
  for (const run of runs) {
    if (run.length < 2) continue
    const expanded = EXPANSIONS[run] ?? run
    const stemmed = stem(expanded)
    if (STOPWORDS.has(expanded) || STOPWORDS.has(stemmed)) continue
    tokens.push(stemmed)
  }
  return tokens
}

/** Unigrams plus word bigrams, the raw terms that TF-IDF weighs. */
export function buildTerms(tokens: string[], ngramMax = 2): string[] {
  const terms = [...tokens]
  if (ngramMax >= 2) {
    for (let i = 0; i + 1 < tokens.length; i++) terms.push(`${tokens[i]} ${tokens[i + 1]}`)
  }
  return terms
}
