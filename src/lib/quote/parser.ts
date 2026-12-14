export interface QuoteHealthChecks {
  scopeDefined: boolean;
  labourEstimated: boolean;
  materialsAdded: boolean;
  pricingSet: boolean;
  customerMessage: boolean;
}

const HEADING_PRICING = /estimated\s+quote\s+range/i;
const HEADING_SUMMARY = /job\s+summary/i;
const HEADING_SCOPE = /scope\s+of\s+work/i;
const HEADING_LABOUR = /labour\s+estimate/i;
const HEADING_MATERIALS = /suggested\s+materials/i;
const HEADING_CUSTOMER_MSG = /customer\s+message/i;
const PRICE_VALUE = /\$\s?\d[\d,]*/;

/**
 * Determines whether an AI response is a customer-ready quote rather than a
 * clarification request or general error message.
 */
export function isGeneratedQuote(markdown: string): boolean {
  if (!markdown || !markdown.trim()) return false;

  const hasPricing = HEADING_PRICING.test(markdown);
  const hasScopeOrSummary =
    HEADING_SCOPE.test(markdown) || HEADING_SUMMARY.test(markdown);

  return hasPricing && hasScopeOrSummary;
}

/**
 * Extracts a concise quote/job title from the Job Summary section or falls
 * back to the user's prompt.
 */
export function extractQuoteTitle(
  markdown: string,
  fallbackPrompt?: string | null,
): string {
  const summaryMatch = markdown.match(
    /(?:\*{0,2})Job\s+Summary(?:\*{0,2})\s*\n+([^\n]+)/i,
  );

  const rawTitle = summaryMatch?.[1]?.trim() || fallbackPrompt?.trim() || '';
  const cleaned = rawTitle.replace(/^[-•*]\s*/, '').trim();

  if (!cleaned) return 'Untitled Quote';
  return cleaned.length > 80 ? `${cleaned.slice(0, 77).trim()}...` : cleaned;
}

/**
 * Extracts the Scope of Work section text for storing on Job.scope.
 */
export function extractQuoteScope(
  markdown: string,
  fallbackScope?: string | null,
): string {
  const scopeMatch = markdown.match(
    /(?:\*{0,2})Scope\s+of\s+Work(?:\*{0,2})\s*\n+([\s\S]*?)(?=\n{2,}(?:\*{0,2})(?:Labour\s+Estimate|Suggested\s+Materials|Quick\s+Checks|Customer\s+Message)|$)/i,
  );

  const extracted = scopeMatch?.[1]?.trim();
  if (extracted) return extracted;
  return fallbackScope?.trim() || 'Scope defined in quote details.';
}

export interface ParsedQuoteSections {
  priceRange: string;
  jobSummary: string;
  jobScope: string;
  labourEstimate: string;
  materials: string[];
  customerMessage: string;
}

function extractSection(markdown: string, headingPattern: string): string {
  const regex = new RegExp(
    `(?:\\*{0,2})${headingPattern}(?:\\*{0,2})\\s*\\n+([\\s\\S]*?)(?=\\n{2,}(?:\\*{0,2})(?:Estimated\\s+Quote\\s+Range|Job\\s+Summary|Scope\\s+of\\s+Work|Labour\\s+Estimate|Suggested\\s+Materials|Quick\\s+Checks|Customer\\s+Message)|$)`,
    'i',
  );
  return markdown.match(regex)?.[1]?.trim() ?? '';
}

/**
 * Parses a Markdown quote into structured UI sections.
 */
export function parseQuoteSections(markdown: string): ParsedQuoteSections {
  const priceBlock = extractSection(
    markdown,
    'Estimated\\s+Quote\\s+Range(?:\\s*\\([^)]*\\))?',
  );
  const priceRange =
    priceBlock.split('\n')[0]?.trim() ||
    markdown.match(/\$\s?\d[\d,]*(?:\s*[–-]\s*\$\s?\d[\d,]*)?/)?.[0] ||
    'TBD';

  const jobSummary = extractSection(markdown, 'Job\\s+Summary');
  const jobScope =
    extractSection(markdown, 'Scope\\s+of\\s+Work') || jobSummary || markdown;
  const labourEstimate =
    extractSection(markdown, 'Labour\\s+Estimate') || 'To be confirmed';

  const materialsBlock = extractSection(markdown, 'Suggested\\s+Materials');
  const materials = materialsBlock
    ? materialsBlock
        .split('\n')
        .map((line) => line.replace(/^[-•*]\s*/, '').trim())
        .filter(Boolean)
    : [];

  const customerMessage = extractSection(markdown, 'Customer\\s+Message');

  return {
    priceRange,
    jobSummary,
    jobScope,
    labourEstimate,
    materials,
    customerMessage,
  };
}

/**
 * Serializes edited quote sections back into the canonical Markdown format.
 */
export function serializeQuoteSections(sections: ParsedQuoteSections): string {
  const materialsLines =
    sections.materials.length > 0
      ? sections.materials.map((m) => `- ${m}`).join('\n')
      : '- Standard trade materials';

  return [
    `**Estimated Quote Range (AUD)**\n${sections.priceRange || 'TBD'}`,
    `**Job Summary**\n${sections.jobSummary || sections.jobScope.split('\n')[0] || 'Trade job quote'}`,
    `**Scope of Work**\n${sections.jobScope || '- Standard scope of work'}`,
    `**Labour Estimate**\n${sections.labourEstimate || 'To be confirmed'}`,
    `**Suggested Materials**\n${materialsLines}`,
    `**Customer Message**\n${sections.customerMessage || "G'day,\n\nThanks for reaching out. Let me know if you'd like to lock this in.\n\nCheers"}`,
  ].join('\n\n');
}

/**
 * Evaluates the 5 QuoteHealth completeness checks from the Markdown content.
 */
export function evaluateQuoteHealth(markdown: string): QuoteHealthChecks {
  const hasPricingHeading = HEADING_PRICING.test(markdown);
  const hasPriceNumber = PRICE_VALUE.test(markdown);

  return {
    scopeDefined: HEADING_SCOPE.test(markdown),
    labourEstimated: HEADING_LABOUR.test(markdown),
    materialsAdded: HEADING_MATERIALS.test(markdown),
    pricingSet: hasPricingHeading && hasPriceNumber,
    customerMessage:
      HEADING_CUSTOMER_MSG.test(markdown) && /g'day/i.test(markdown),
  };
}
