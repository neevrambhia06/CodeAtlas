/** Join class names, skipping falsy values. */
export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * The one focus treatment for every interactive element: a 2px lime ring
 * offset from the element. Uses ui-focus so /dev/ui can force it.
 */
export const focusRing =
  'outline-hidden ui-focus:outline-solid ui-focus:outline-2 ui-focus:outline-offset-2 ui-focus:outline-lime';
