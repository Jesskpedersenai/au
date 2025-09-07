import slugifyLib from 'slugify';

export function slugifyAscii(input: string) {
  const slug = slugifyLib(input, {
    lower: true,
    strict: true,
    locale: 'en',
    remove: /[^A-Za-z0-9_.-]/g,
  });
  return slug.replace(/\s+/g, '-');
}