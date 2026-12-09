/**
 * Normalizes doctor display name to always have a clean, single title prefix.
 * Prevents "Dr. Dr. <Name>" or "Dr. Dr <Name>" when names already include a title.
 */
export const formatDoctorName = (name: string | null | undefined): string => {
  if (!name) return '';
  let cleaned = name.trim();

  // Keep non-Dr honorifics (Prof., Mr., Mrs., Ms., Miss, د.) intact without prepending "Dr."
  if (/^(Prof\.?|Mr\.?|Mrs\.?|Ms\.?|Miss|د\.)\b/i.test(cleaned)) {
    return cleaned;
  }

  // Collapse repeated 'Dr.', 'Dr ', 'Doctor ' prefixes (e.g. "Dr. Dr. Dr Name" -> "Dr. Name")
  if (/^(?:Dr\.?|Doctor)\s+/i.test(cleaned)) {
    const stripped = cleaned.replace(/^(?:(?:Dr\.?|Doctor)\s+)+/i, '').trim();
    return stripped ? `Dr. ${stripped}` : 'Dr.';
  }

  return `Dr. ${cleaned}`;
};

