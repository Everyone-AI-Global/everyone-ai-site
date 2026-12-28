# HubSpot setup for the website forms

The site's own forms (Contact, Press, Open Letter, Coalition, report downloads, newsletter) post straight from the visitor's browser to HubSpot's form submission API (`forms-overlay.js`, published as `docs/eai-forms.js`). The site keeps its own design and its 7 languages; HubSpot receives property names and values. This page lists what has to exist in HubSpot (account 245570410, "everyone.AI") for that to work, in the order to do it. It needs a HubSpot super admin. The Claude HubSpot connector can read the account but cannot create forms, properties or subscription types.

When a step gives an ID, put it in `site-config.json` under `hubspot`, then build and run `bash check.sh`.

## 1. Cookie banner (before the tracking code goes live)

The site loads the HubSpot tracking code (`hubspot.trackingScript`) on `everyone.ai`, `www.everyone.ai` and the preview `everyone-ai-global.github.io`. The tracking code shows HubSpot's cookie banner, configured here:

1. Settings > Privacy & Consent > Cookies: create a banner for `everyone.ai` (and one for `everyone-ai-global.github.io` while the preview is used).
2. Visitors from the EU, EEA, UK and Switzerland: **opt-in** (no HubSpot cookie before they accept). Elsewhere: notify only, or opt-in everywhere if simpler.
3. Turn on the cookie settings button, so visitors can change their choice (the Privacy Policy says they can).
4. Add the banner text in French, Spanish, German, Dutch, Italian and Portuguese.

Done on 2026-12-02, as **default consent banners** (Settings > Privacy & Consent > Cookies > View default consent banners): they apply to every site that runs the tracking code, so one setup covers everyone.ai and the preview. All are opt-in with consent by category and respond to Global Privacy Control, with HubSpot's default text in each language and the privacy policy linked to `https://everyone.ai/privacy-policy/`. The site keeps one address per page whatever the language, so HubSpot can only choose the banner language by the visitor's country:

| Banner | Countries |
|---|---|
| everyone.AI websites - opt-in (English) | all others |
| ... - French | France, Belgium, Luxembourg, Monaco; the French overseas territories (French Guiana, Guadeloupe, Martinique, Réunion, Mayotte, New Caledonia, French Polynesia, Saint Pierre and Miquelon, Saint Barthélemy, Saint Martin, Wallis and Futuna); Haiti; Senegal, Cote d'Ivoire, Cameroon, Democratic Republic of the Congo, Congo, Mali, Burkina Faso, Niger, Benin, Togo, Guinea, Gabon, Madagascar, Chad, Central African Republic, Burundi, Djibouti, Comoros; Morocco, Algeria, Tunisia |
| ... - German | Germany, Austria, Switzerland, Liechtenstein |
| ... - Spanish | Spain, Mexico, Argentina, Colombia, Chile, Peru, Venezuela, Ecuador, Bolivia, Paraguay, Uruguay, Guatemala, Honduras, El Salvador, Nicaragua, Costa Rica, Panama, Cuba, Dominican Republic, Puerto Rico, Equatorial Guinea |
| ... - Dutch | Netherlands, Suriname, Aruba, Curaçao, Sint Maarten, Caribbean Netherlands |
| ... - Italian | Italy, San Marino, Vatican City |
| ... - Portuguese | Portugal, Brazil, Angola, Mozambique, Cape Verde, Guinea-Bissau, Sao Tome and Principe, East Timor (HubSpot only offers Brazilian Portuguese) |

The countries were widened on 2026-12-02 to every country where one of the site's languages is the main language. Where a country has several, the banner follows the choice made then: Belgium French, Switzerland German, Luxembourg French, Canada English (a banner can only target countries, not the visitor's browser language). The United States keeps English.

The country picks the banner, and so its consent rules, but not its language: since 2026-12-28 `forms-overlay.js` gives the chosen banner the texts of the banner written in the language the visitor reads the site in (`?lang=`, then the language saved by the menu, then the browser's; English and Chinese take the default banner). It finds that banner by the end of its label, so keep the labels ending in " - French", " - German", " - Spanish", " - Dutch", " - Italian", " - Portuguese", and keep a single banner for all URLs and locations in English. Edit the texts in HubSpot as before. In each translated banner the Privacy Policy link goes to the page in that language (`https://everyone.ai/privacy-policy/?lang=fr` and so on); the English banner links to `https://everyone.ai/privacy-policy/`. To see a banner for another country, add `_hsGeoTargetingTest=FR` (any country code) to the page address.

Opt-in everywhere was chosen over notify-only outside Europe: simpler, and the same protection for every visitor, at the cost of fewer tracked visits. The banner text has not had a legal review. The cookie settings button is the "Cookie Settings" link in the footer of every page (`page-patches.json`, opened by `forms-overlay.js`).

Google Tag Manager (`googleTagManager` in `site-config.json`, container GTM-5Z2692C9, the same as on the WordPress site) waits on this banner: `forms-overlay.js` loads it only once the visitor accepts analytics cookies, through HubSpot's `addPrivacyConsentListener`, and pushes the choice to `dataLayer` as the event `eai_consent` (with `analytics`, `advertisement`, `functionality`). A tag added in Tag Manager later can use that event as its trigger. On 2026-12-02 the container held no tags.

Check: Settings > Tracking & Analytics > Tracking code. The script URL there must be `https://js-na2.hs-scripts.com/245570410.js`, the value of `hubspot.trackingScript`. If it differs, use HubSpot's value.

## 2. Stop HubSpot collecting the forms a second time

With the tracking code on the page, HubSpot can also "collect" any HTML form it sees. The site already sends every submission itself, so a second copy would be a duplicate. Marketing > Forms > Non-HubSpot forms (or Settings > Marketing > Forms): turn off **Collect data from website forms**. The site also marks each form `data-hs-do-not-collect="true"`. Done on 2026-12-02.

## 3. Data privacy and the Newsletter subscription type

1. Settings > Privacy & Consent > Data privacy: turn on the data privacy (GDPR) settings, so the consent the site sends is stored on the contact.
2. Settings > Marketing > Email > Subscriptions: create a subscription type **Newsletter** (or reuse an existing one).
3. Its ID (a number) goes in `hubspot.subscriptionTypeId`.

Done on 2026-12-02: data privacy settings on (their optional follow-ups, such as limiting emails to subscribed contacts, left unchanged), Newsletter created with ID 4340230601.

A ticked box (Coalition and Press consent, "receive our news" on Contact) and every newsletter signup send that subscription with the exact text the visitor saw, in their language.

## 4. Contact property

Settings > Properties > Contact properties > Create property:

- Label **Profile type**, internal name `profile_type`, field type **Dropdown select**, with these 9 options. Each option's internal value must be exactly its label, because the site sends the English label whatever the page language:
  Government / Policy Maker · NGO · Researchers · AI Developer (Toy Maker, Chat Bot, ...) · Parents · Teachers / School / University · AI Industry / Startup · Youth / Students · Other

The other fields use HubSpot's standard properties: `firstname`, `lastname`, `email`, `message`, `website`, `company`, `jobtitle` (the Open Letter's "Organization / Title"), `hs_language` (Preferred language, set from the page language) and `hs_linkedin_url` (LinkedIn URL, HubSpot's own LinkedIn property).

## 5. The 6 forms

Marketing > Forms > Create form > Embedded form, one per site form. Every property the site sends must be a field of the form; mark `hs_language` as a hidden field.

| HubSpot form | Site page | Fields |
|---|---|---|
| Website - Contact | /contact/ | firstname, lastname, email, profile_type, message, hs_language |
| Website - Press | /newsroom/ (media form) | firstname, lastname, email, website, company, message, hs_language |
| Website - Open Letter | /open-letter/ | firstname, lastname, email, jobtitle, hs_language |
| Website - Coalition | /international-coalition/ | firstname, lastname, email, message, hs_language |
| Website - Reports | report download forms under /research/ | firstname, lastname, email, hs_language |
| Website - Newsletter | footer of every page, Home | email, hs_language |

On each form:

- **CAPTCHA off.** HubSpot refuses every API submission to a form that has CAPTCHA on.
- **Set contacts as marketing contacts:** on.
- **Data privacy and consent:** "Consent checkbox for communications", subscription type Newsletter. The visible text there is not used: the site sends its own.
- Notifications: send each submission to the person who answers it (for example website@everyone.ai for Contact, press contact for Press).
- Do not block free email providers: many visitors use Gmail or Outlook addresses.

Account spam settings (Settings > Marketing > Forms, or the Spam section): turn on **gibberish detection** and keep bot filtering on. Spam goes to the form's spam list without creating a contact. Done on 2026-12-02: gibberish detection turned on; bot filtering (and SMS bot filtering) were already on. The account-wide reCAPTCHA stays off, since HubSpot refuses API submissions to forms with CAPTCHA.

Each form's ID (`xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`, in the form's address or its embed code) goes in `hubspot.forms` under the name in the first column without "Website - ". The verify step fails on a malformed ID and warns while one is missing.

Also create **Website - Test** with all the fields above (created 2026-12-02: ID `2556a464-4e45-4d06-a1f7-567c22af8c7a`). To test, point the site's forms at it in a local build that is never pushed, then delete the test contacts. Never test on the real forms. Tested on 2026-12-02 from the Contact page: the submission, every property (profile_type, message, hs_language), the marketing contact status and the Newsletter subscription with the visitor's text all arrived.

## 6. Move the newsletter list from MailerLite

When `hubspot.forms.Newsletter` has its ID, new signups go to HubSpot and no longer to MailerLite. On that day:

1. In MailerLite (account 1141313), export the active subscribers, with their signup date and signup IP if offered.
2. In HubSpot, Contacts > Import that file: set them as marketing contacts and opt them in to the Newsletter subscription type, with legal basis "Freely given consent from contact".
3. Keep the export file: it is the record of their original consent.

## 7. When HubSpot is proven

The Google Sheet keeps receiving every non-newsletter form while `formEndpoint` is set, as a parallel copy. After a few weeks of matching data, empty `formEndpoint` in `site-config.json` to stop it, and archive the Apps Script.
