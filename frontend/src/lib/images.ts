/**
 * Editorial photo slots. The Stitch photos are private Google-hosted URLs
 * (they redirect to a sign-in page), so they can't be downloaded or
 * hotlinked. Put licensed, navy-graded files in /public/images and set
 * `src` here; until then each slot renders a navy placeholder of the same
 * size. Briefs: docs/ui-redesign-plan.md, "Images to source".
 */
export type ImageSlot = { src?: string; alt: string };

export const editorialImages = {
  hero: {
    src: undefined,
    alt: 'Developer in a hoodie, headphones round the neck, holding a laptop against a dusk sky and a glass office.',
  },
  cta: {
    src: undefined,
    alt: 'Developer silhouetted at a large window at night, with the city behind.',
  },
  auth: {
    src: undefined,
    alt: 'Developer working late at a desk lit by an ultrawide monitor, city lights behind.',
  },
} satisfies Record<string, ImageSlot>;
