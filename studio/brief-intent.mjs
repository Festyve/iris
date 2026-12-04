const explicitArtifact = /\b(?:landing|website|site|page|app|tracker|dashboard|catalog|directory|portfolio|board|list|gallery|calendar|planner)\b/i;
const salesIntent = /\b(?:sell(?:ing)?|launching|buy|purchase|storefront|pricing|e-?commerce|marketplace)\b/i;
const frameworkTerms = /\b(?:frameworks?|developer tooling|agentic|AI agents?)\b/i;

export function hasBuildIntent(brief) {
  return explicitArtifact.test(brief) || salesIntent.test(brief);
}

export function isFrameworkOffering(brief) {
  return salesIntent.test(brief) && frameworkTerms.test(brief);
}

export function subjectForOffering(brief) {
  const subject = /^\s*(?:sell(?:ing)?|launch(?:ing)?)\s+(.{3,80})\s*$/i.exec(brief)?.[1];
  if (!subject) return '';
  return subject.trim().split(/\s+/).map(word => /^(ai|api|sdk|ui|ux)$/i.test(word)
    ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1)).join(' ');
}
