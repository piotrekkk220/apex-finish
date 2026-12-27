# Apex Finish

A detailing studio demo where visitors choose a service by pointing at a Porsche 911 or opening the service list.

## Live demo

[Open the public demo](https://zevoristudio.pl/realizacje/pracownia-lakieru/) · [Screenshots](#screenshots)

Use the service list or select a point on the car to change the view.

## Technologies

WordPress · PHP · JavaScript · Three.js · CSS

## Features

- Interior and exterior 3D views
- Selectable service hotspots and linked descriptions
- Project gallery and pricing

## Technical challenge

Service labels change more often than model coordinates. A stable key in the [PHP catalogue](inc/content/services.php) connects each entry to [its hotspot](assets/js/main.js). The model and the list can share a selection even when the editor changes the copy.

## Screenshots

| Desktop | Mobile |
| --- | --- |
| ![Apex Finish desktop](docs/desktop.jpg) | <img src="docs/mobile.jpg" width="220" alt="Apex Finish mobile"> |

## Technical SEO

The [metadata module](inc/seo/metadata.php) sets the Polish language, description, canonical URL, Open Graph preview and WebPage schema. The sitemap lists the landing page and omits WordPress sample content.

Indexing is enabled by default and respects WordPress reading settings. For a public demo with fictional details, disable indexing in **Appearance → Customize → Site Identity**. Check the robots tag and `/wp-sitemap.xml` after switching modes.

## Performance

Lighthouse 13.9.1 · 27 December 2026 · [Public demo](https://zevoristudio.pl/realizacje/pracownia-lakieru/)

| Device | Performance | Accessibility | Best practices | SEO | LCP | CLS | PageSpeed performance |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 60 | 100 | 100 | 66 | 2.3 s | 0.003 | [68/100](https://pagespeed.web.dev/analysis/https-zevoristudio-pl-realizacje-pracownia-lakieru/9ilkbgr3okd8xaokpx1ycf?form_factor=mobile) |
| Desktop | 62 | 100 | 100 | 66 | 0.5 s | 0.01 | [67/100](https://pagespeed.web.dev/analysis/https-zevoristudio-pl-realizacje-pracownia-lakieru/9ilkbgr3okd8xaokpx1ycf?form_factor=desktop) |

The last column links to separate Google PageSpeed Insights lab runs. All other columns come from one Lighthouse CLI run per device profile. The demo uses `noindex`, which affects the SEO score. These measurements describe the demo homepage and can vary between runs.

## Installation

Start with a local WordPress installation. Place the theme files under `wp-content/themes` and activate the theme after setup. Use the folder `apex-finish`. No additional plugin is required. Serve the model, HDR and decoder files from the same origin. Keep the model attribution and license files under [assets/vendor](assets/vendor/). The contact controls are for demonstration only.

The repository excludes the database, user uploads, credentials and site configuration. See [MEDIA.txt](MEDIA.txt) for media omitted from this source package. Supply licensed replacements at those paths to reproduce the populated demo.

## Manual check

Select paint correction, switch to the cabin, return to the exterior and check the matching service description.

## Author

[Piotr Okonek](https://github.com/piotrekkk220)
