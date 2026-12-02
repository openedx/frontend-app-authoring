/**
 * OpenLMS: standard headline + summary for course updates (PRD LMS 4.6).
 *
 * Studio stores a course update as a single `content` HTML string, so the Title and Description
 * fields are saved as marked elements at the top of that HTML:
 *
 *   <h2 data-openlms="title">Headline</h2>
 *   <p data-openlms="description">Short summary</p>
 *   ...body from the editor...
 *
 * The OpenLMS announcements backend (components/backend-app-announcements, content.py) reads the
 * same markers for the learner dashboard widget and the Updates pages. Updates without them
 * (older ones) keep working: they simply have no title/description.
 */
export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 280;

const MARKER = 'data-openlms';

const escapeHtml = (text) => String(text)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

/**
 * Splits stored update HTML into { title, description, body }. Title/description are plain text
 * ('' when absent); body is the HTML with the marked elements removed.
 */
export const splitHeadline = (html) => {
  const source = html || '';
  if (!source.includes(MARKER) || typeof DOMParser === 'undefined') {
    return { title: '', description: '', body: source };
  }
  const doc = new DOMParser().parseFromString(`<div>${source}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  const take = (field) => {
    const el = root.querySelector(`[${MARKER}="${field}"]`);
    if (!el) {
      return '';
    }
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    el.remove();
    return text;
  };
  const title = take('title');
  const description = take('description');
  return { title, description, body: root.innerHTML.trim() };
};

/** Joins the fields back into the single HTML string Studio stores (text is escaped). */
export const joinHeadline = ({ title, description, body }) => {
  const parts = [];
  const cleanTitle = (title || '').trim();
  const cleanDescription = (description || '').trim();
  if (cleanTitle) {
    parts.push(`<h2 ${MARKER}="title">${escapeHtml(cleanTitle)}</h2>`);
  }
  if (cleanDescription) {
    parts.push(`<p ${MARKER}="description">${escapeHtml(cleanDescription)}</p>`);
  }
  if (body) {
    parts.push(body);
  }
  return parts.join('');
};
