# Website color palette and typography

This reference documents the current frontend theme. The source of truth is
[`src/index.css`](src/index.css); font files are loaded through Google Fonts in
[`index.html`](index.html). Update this document when those definitions change.

## Color palette

Use the theme names in Tailwind utilities, for example `bg-church-blue`,
`text-church-gold`, and `border-church-beige-dark`.
Each name below corresponds to a CSS variable prefixed with `--color-`.

| Theme name | Hex | Role |
| --- | --- | --- |
| `church-blue` | `#1E3A8A` | Navbar, primary buttons, links, and emphasis |
| `church-blue-light` | `#3B82F6` | Blue accents and navbar hover backgrounds |
| `church-blue-dark` | `#1E40AF` | Primary button hover and mobile menu background |
| `church-gold` | `#FBBF24` | Highlighted actions, active navigation, and accents |
| `church-gold-light` | `#FCD34D` | Light gold hover treatment |
| `church-gold-dark` | `#F59E0B` | Stronger gold hover treatment and focus borders |
| `church-beige` | `#F5F5DC` | Cards and section backgrounds |
| `church-beige-light` | `#FAF8F3` | Light page sections, dropdowns, and input surfaces |
| `church-beige-dark` | `#E8E2D4` | Beige borders and separators |
| `church-olive` | `#6B7280` | Muted sections, including the home page giving section |
| `church-olive-light` | `#9CA3AF` | Light muted tone |
| `church-olive-dark` | `#4B5563` | Dark muted tone |
| `church-text-light` | `#F9FAFB` | Text on dark surfaces |
| `church-text-dark` | `#1F2937` | Text on light surfaces |

Despite their names, the `church-olive` colors are neutral grays.
White (`#FFFFFF`) is also used for surfaces, and black overlays use opacity
utilities such as `bg-black/30`.

### Additional frontend colors

| Theme name | Hex | Definition |
| --- | --- | --- |
| `cop-primary` | `#4F46E5` | Additional primary theme token |
| `cop-secondary` | `#7C3AED` | Additional secondary theme token |

Dashboard styles also use Tailwind's standard palettes. The dashboard active
navigation rule explicitly uses `#3B82F6` with white text. The tables above list
the custom theme tokens, rather than every standard Tailwind color used by a page.

## Typography

| Tailwind class | Primary font | Fallbacks | Usage |
| --- | --- | --- | --- |
| `font-title` | Playfair Display | serif | Section headings and church name |
| `font-serif` | Playfair Display | EB Garamond, Georgia, serif | Home page welcome headline |
| `font-subtitle` | Inter | Nunito, sans-serif | Subheadings and card titles |
| `font-body` | Inter | Nunito, sans-serif | Paragraphs, descriptions, and form text |
| `font-sans` | Inter | Nunito, system-ui, sans-serif | Default sans-serif text and selected calls to action |
| `font-button` | Poppins | sans-serif | Navbar items, buttons, badges, and action links |
| `font-quote` | EB Garamond | serif | Home page Bible verse quotation |

Nunito is a fallback for Inter, not a separately assigned primary typeface.
Some home page buttons explicitly use `font-sans`, so they display Inter rather
than Poppins.

### Loaded font weights

The Google Fonts request in `index.html` loads:

- **Playfair Display:** 400 and 700, normal.
- **Inter:** 400, 500, and 600, normal.
- **Nunito:** 400, 500, and 600, normal.
- **EB Garamond:** 400, normal and italic.
- **Poppins:** 400, 500, 600, and 700, normal.

When a component requests a weight that is not loaded, the browser may synthesize
it. For example, Inter card titles use `font-bold` (700), while the font request
currently loads Inter only through 600.

## Usage examples

```jsx
<h2 className="font-title text-3xl font-bold text-church-text-dark">
  Upcoming Events
</h2>
<p className="font-body text-church-text-dark">
  Join our church community.
</p>
<button className="font-button bg-church-blue text-church-text-light hover:bg-church-blue-dark">
  Learn More
</button>
```

Prefer these theme utilities when extending the website so colors and font
families remain consistent with the existing pages.
