import { wcmSections } from '../../../frontend/src/content/defaults.js';
import { ApiError } from '../middleware/errors.js';

export const wcmSectionIds = [...wcmSections.map(section => section.id), 'music'];

export function validateWcmContent(value, depth = 0) {
  if (depth > 15) throw new ApiError(422, 'VALIDATION_ERROR', 'Content nesting is too deep.');
  if (value === null || typeof value === 'boolean' || typeof value === 'number') return;
  if (typeof value === 'string') {
    if (value.length > 50000) throw new ApiError(422, 'VALIDATION_ERROR', 'Content text is too long.');
    return;
  }
  if (!value || typeof value !== 'object') throw new ApiError(422, 'VALIDATION_ERROR', 'Invalid content value.');
  if (Array.isArray(value) && value.length > 300) throw new ApiError(422, 'VALIDATION_ERROR', 'Too many content items.');
  for (const [key, child] of Object.entries(value)) {
    if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new ApiError(422, 'VALIDATION_ERROR', 'Invalid content field.');
    if (/^(src|path|to|url|logo|image\d*|link\d*|.*Url)$/i.test(key) && typeof child === 'string' && child.trim()) {
      const url = child.trim();
      if (/[\x00-\x1f\\]/.test(url) || url.startsWith('//') || !/^(https?:\/\/|mailto:|tel:|\/|#|asset:)/i.test(url)) {
        throw new ApiError(422, 'VALIDATION_ERROR', `Invalid URL in ${key}.`);
      }
    }
    validateWcmContent(child, depth + 1);
  }
}
