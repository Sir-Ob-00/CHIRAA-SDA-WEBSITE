# Website content management

`defaults.js` exports the public content schema and WCM page navigation.
`managedDefaults.js` extends the base copy with the sections used by the current
website. WCM reads and writes the same shape that public pages consume.

- Home includes the hero, the three event previews (also used by the title
  ticker), pastor welcome, featured sermon, verse, three ministry previews,
  gallery, worship times and church locations, and giving. Newsletter fields
  are excluded.
- About includes Our Story, local churches, the General heading and sections,
  and resources.
- Department Overview includes editable logo cards and resources.
- Youth includes slideshow images, logo, leader, AY statements, gallery and
  clickable club cards. Other ministry pages include those same image and
  leader fields, mission sections, list items and resources.
- Sabbath School/Personal Ministries uses the `sabbath-school` content ID.
  The legacy Music route and API ID remain available for compatibility but
  are not listed as a current WCM page.
- Events include additional image and video URL lists for individual detail
  pages. Empty media entries are not rendered. Home event previews also have
  individual detail routes, using their existing image and description.
- Sermons, Gallery, Contact, Donate, Navbar and Footer have their own editors.
  Contact church cards include a Google Maps place query or plus code.

The Home featured sermon carousel uses the Home featured sermon plus up to two
additional entries from the Sermons editor. Gallery hero collages use the first
three images in the Gallery editor. Ministry event lists use matching titles
from the Events editor, with the Youth home event preview included on Youth.

Existing saved fields are retained by normalization; new fields use defaults
when absent. Explicitly empty lists remain empty. Removed fields are excluded
from the current editor schema. No database content is overwritten by frontend
changes. Restoring defaults in WCM is a deliberate editor action, followed by
Save changes to publish.

New backend installations and `website:complete` use the same defaults.
Backend content allowlists include Sabbath School and Donate. Revisions,
access control and media publication handling still apply to every save.

When adding a section, define its data here and wire the public component to
that data. Keep layout and decorative animation settings in components/CSS.
Use objects for array entries (`{ src, alt }`, `{ text }`, or `{ title, ... }`)
so the recursive WCM editor can add and reorder them.
