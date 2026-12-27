# Apex Finish

A detailing studio demo where visitors choose a service by pointing at a Porsche 911 or opening the service list.

## Live demo

[Open the public demo](https://apexfinish.zevoristudio.pl/) · [Screenshots](#screenshots)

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

[Demo homepage](https://apexfinish.zevoristudio.pl/) · 27 December 2026

### Google PageSpeed Insights

| Report | Performance | Accessibility | Best practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| [Mobile](https://pagespeed.web.dev/analysis/https-apexfinish-zevoristudio-pl/3xk8d12kttbp1tu808buyp?form_factor=mobile) | 99 | 100 | 100 | 100 |
| [Desktop](https://pagespeed.web.dev/analysis/https-apexfinish-zevoristudio-pl/3xk8d12kttbp1tu808buyp?form_factor=desktop) | 100 | 100 | 100 | 100 |

### Lighthouse CLI 13.9.1

| Device | Performance | Accessibility | Best practices | SEO | LCP | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 83 | 100 | 100 | 100 | 2.0 s | 0 |
| Desktop | 100 | 100 | 100 | 100 | 0.5 s | 0.007 |

Each tool measured the public homepage separately, one site at a time. These lab scores can vary with the test environment and network conditions.

## Installation

Start with a local WordPress installation. Place the theme files under `wp-content/themes` and activate the theme after setup. Use the folder `apex-finish`. No additional plugin is required. Serve the model, HDR and decoder files from the same origin. Keep the model attribution and license files under [assets/vendor](assets/vendor/). The contact controls are for demonstration only.

The repository excludes the database, user uploads, credentials and site configuration. See [MEDIA.txt](MEDIA.txt) for media omitted from this source package. Supply licensed replacements at those paths to reproduce the populated demo.

## Manual check

Select paint correction, switch to the cabin, return to the exterior and check the matching service description.

## Author

[Piotr Okonek](https://github.com/piotrekkk220)
