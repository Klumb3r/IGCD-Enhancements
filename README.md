# IGCD Enhancements

A [Tampermonkey](https://www.tampermonkey.net/) userscript that adds vehicle make logos, clickable information, and external search links to [IGCD](https://igcd.net/), the Internet Game Cars Database.

**Version:** 4.2 | **Updated:** December 12, 2026 | **Author:** Klumb3r

## Features

* **Vehicle make logos:** Displays the make's logo next to the vehicle title, using an extensive built-in table of IGCD make IDs.
* **Fictional vehicle makes:** Loads the fictional makes catalog from this GitHub repository.
* **Responsive layouts:** Adapts vehicle, game, make, track, unknown vehicle, and comment pages to mobiles and smaller screens.
* **Make recognition without a logo:** Recognizes makes independently of logo availability, keeping the make and model separate when the make is in the table.
* **Clickable logo area:** Opens the make's page, respecting the country of origin and supported special cases. If the logo is unavailable, the transparent 100×80 area remains clickable for recognized makes.
* **Clickable vehicle information:** Adds IGCD search links to the year, make, model, Surname, Chassis, and Extra info.
* **French interface support:** Recognizes French labels on vehicle and game pages.
* **Clickable vehicle contributors:** Opens the contributor's IGCD listings from the name displayed below a vehicle image.
* **Clickable country of origin:** Opens the list of makes from that country.
* **Clickable game information:** Adds links to developers, publishers, and contributors on game pages.
* **External game searches:** Adds links to game databases and stores based on the listed platforms.
* **DLC searches:** Adds external store search links for DLC listed on vehicle pages.
* **Hover labels:** Shows the make name over the logo area, the game name over its cover on vehicle pages, and the site name over external search icons.
* **Faster title processing:** Known makes no longer wait for a logo check before the title is updated.

## Installation

Install the [Tampermonkey](https://www.tampermonkey.net/) browser extension first.

### Direct installation

[**Install IGCD Enhancements**](https://github.com/Klumb3r/IGCD-Enhancements/raw/refs/heads/main/IGCD-Enhancements.user.js)

Tampermonkey should detect the script and display an installation page. Click **Install** to finish.

### Alternative: import through the dashboard

1. Click the Tampermonkey icon in your browser's toolbar.
2. Open **Dashboard** and select the **Utilities** tab.
3. Find **Import from URL** and paste:

   ```text
   https://github.com/Klumb3r/IGCD-Enhancements/raw/refs/heads/main/IGCD-Enhancements.user.js
   ```

4. Click **Import**, then **Install** on the installation page.

## Usage

The script runs automatically across IGCD pages.

```text
*://*.igcd.net/*
```

### Vehicle pages

* Click the make logo to open the make's page. If a recognized make has no logo, click the empty space to the left of the title.
* Click the year, make, model, Surname, Chassis, or Extra info to search IGCD.
* Click the country of origin to browse makes from that country.
* Click the contributor name below the vehicle image to browse that contributor's IGCD entries.
* Hover over the make logo area to see the make name.
* Hover over the game cover to see the game name taken from the page title.
* Use the external icons to search for the listed DLC, when available.

Try it on the [1998 Ford Crown Victoria](https://igcd.net/vehicle.php?id=50386).

### Game pages

* Click developers, publishers, or contributors to browse their IGCD entries.
* Use the external search icons to find the game on other sites. Hover over an icon to see its site name.

| Platforms | External search links |
|---|---|
| All games | MobyGames, Metacritic, Wikipedia, IGDB, HowLongToBeat |
| PC / Mac | PCGamingWiki, SteamDB, GOG, Epic Games Store |
| PlayStation | PlayStation Store |
| Xbox | Xbox Store |
| Nintendo Switch | Nintendo eShop |
| Android | Google Play Store |
| iOS | App Store |
| Mobile | Google Play Store, App Store |

These links open searches; they do not confirm that a game or DLC is available on a particular store.

## Changelog

### Version 4.2 - December 12, 2026

* Added a button to report missing make logos with a counter for each vehicle.
* Added temporary logos for makes whose logos are missing from IGCD.
* Updated fictional make logo filenames for consistency.
* Improved fictional make data caching to refresh once per hour and combined both make list refresh options.
* Improved the display of long vehicle names on mobile.
* Improved exception for Land Rover.
* Added exception for Škoda.

### Version 4.1 - December 9, 2026

* Moved the built-in make table to a separate file.
* Updated the make list.

### Version 4.0.1 - December 2, 2026

* Added mobile layout support to more IGCD pages.

### Version 4.0 - December 1, 2026

* Added logos for fictional makes.
* Added support for mobiles and small screens, including improved layouts for games, pages, logos, lists, and comments.
* Updated the make list.

### Version 3.1 - November 24, 2026

* Added French language support to vehicle and game pages.
* Fixed developer and publisher search links on game pages, including comma-separated names.
* Added clickable links to contributor names below vehicle images.
* Improved the comments table so long messages display without stretching the page.
* Updated the make list.

### Version 3.0.1 - November 16, 2026

* Added automatic update and download URLs for Tampermonkey.

### Version 3.0 - November 15, 2026

* Added a built-in list of vehicle makes to improve make and model recognition and logo matching.
* Improved recognition by matching known makes separately from their logos, so names remain correct when a logo is missing and shorter makes are not mistaken for longer ones.
* Fixed make matching for American-prefixed makes, Derby Works, Bell Boeing, Lake Shore, Bristol Boats, and Devel Sixteen.
* Improved make detection by checking the make link first.
* Improved make detection when no make link is available by checking the vehicle title.
* Improved support for makes that begin with numbers.
* Improved support for makes with special names.
* Improved title matching by handling repeated spaces and line breaks consistently.
* Improved title updates by processing known makes without waiting for logos to load.
* Added a clickable logo area for recognized makes.
* Added the game name when hovering over its cover on vehicle pages.
* Updated make entries and simplified special cases.
* Improved logo searches by avoiding repeated requests and stopping requests that take longer than three seconds.
* Added tooltips to external game and DLC icons to show their destination.
* Added accessibility labels to external game and DLC icons.
* Fixed duplicate external game and DLC icons appearing when page content updates more than once.

### Version 2.0 - April 30, 2026

* Added external links to game pages with platform detection:
  * Always visible: MobyGames, Metacritic, Wikipedia, IGDB, HowLongToBeat.
  * PC/Mac: PCGamingWiki, SteamDB, GOG, Epic Games Store.
  * PlayStation: PlayStation Store.
  * Xbox: Xbox Store.
  * Switch: Nintendo eShop.
  * Android: Google Play Store.
  * iOS: App Store.

  <img width="280" height="251" alt="External game links" src="https://github.com/user-attachments/assets/93c5bd80-d8ac-4681-9a80-1771bd50815b" />

* Added DLC store links on vehicle pages (thanks to speedfreak975 for the idea).

  <img width="278" height="52" alt="DLC store links" src="https://github.com/user-attachments/assets/c7ad2125-11f8-4f65-a4e7-163b2a13f863" />

* Contributors are now clickable on game pages.

  <img width="397" height="26" alt="Clickable contributors" src="https://github.com/user-attachments/assets/4b82bb93-cdd8-4764-9df0-aab289bd6707" />

### Version 1.3 - August 17, 2025

* Rewritten code to optimize functionality.
* Added exceptions for Bolloré, Clément-Bayard, Crosslé, DMC, DeLorean, Končar, Rába, and Skipasýn-Icelandic.
* Land-Rover is now displayed as Land Rover.
* Developer and Publisher are now clickable on game pages.

### Version 1.2 - August 16, 2025

* Added support for IGCD V4.

### Version 1.1 - May 3, 2025

* Added clickable logos that open the page listing models from that make.
* Added clickable countries of origin (thanks to Comfortably Numb for the idea).
* Added exceptions for A:Level, Đuro Đaković, Konštrukta Trenčín, and Puma (Italy).

### Version 1.0 - April 29, 2025

* Added vehicle make logos.
* Added search links for Make, Model, Surname, Extra info, and Chassis.
* Make/model separation initially depended on finding a matching logo.

## Known Limitations

* IGCD vehicle titles may contain only plain text, without separate make and model fields. If a make is missing from the built-in table and no usable make link is available, the script uses its legacy logo search. Recognition can be slower or inaccurate in these cases.
* Missing or incorrect logos on IGCD may still require corrections on the website. A recognized make without a working logo keeps its clickable empty logo area.

## Author

Klumb3r
