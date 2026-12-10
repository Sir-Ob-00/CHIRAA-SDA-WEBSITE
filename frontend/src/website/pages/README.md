# Public website pages

The top-level `.jsx` files are route entry points. Keep page composition there
and place page-specific sections in a folder matching the page name.

| Page folder | Components |
| --- | --- |
| `Home/` | HeroSection, PastorWelcomeSection, UpcomingEventsSection, FeaturedSermonSection, DailyVerseSection, MinistriesSection, GalleryPreviewSection, WorshipSection, GivingSection |
| `About/` | AboutSection |
| `Contact/` | ContactDetails, VisitInformation, ContactForm |
| `Departments/` | DepartmentGrid |
| `Gallery/` | PhotoCard, PhotoViewer |
| `Donate/` | GivingInformation |
| `NotFound/` | NotFoundMessage |

Home's typing animation belongs to `Home/HeroSection.jsx`. The daily verse
state and fetching belong to `Home/DailyVerseSection.jsx`. Contact's email
form owns its input and preparation state. Gallery owns filtering and viewer
selection, while PhotoViewer owns navigation within the open dialog.

Pass content from the page entry point to its sections. Keep styles and markup
with the section they describe. Shared components stay in `../components`.

Events and Sermons already compose the shared `CollectionPage` component.
Department selects a shared `MinistryPage`, and CustomPage selects a shared
`ManagedPageView`. These small route components do not need extra wrappers or
duplicate copies of their shared layouts.
