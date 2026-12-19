export const SETTING_FIELDS = {
  General: { site_name: ['Agency name (browser tabs, footer, emails)', 'input'], people_word: ['What the website calls the people you represent (menu, page title, counts) — e.g. Clients or Athletes', 'input'] },
  'Contact details': { phone_1: ['Phone 1', 'input'], phone_2: ['Phone 2', 'input'], phone_3: ['Phone 3 (mobile)', 'input'], whatsapp: ['WhatsApp number (shows the green chat button)', 'input'], email: ['Email shown on the website', 'email'], address: ['Address', 'textarea'] },
  'Social media links': { facebook: ['Facebook', 'url'], instagram: ['Instagram', 'url'], x: ['X (Twitter)', 'url'], tiktok: ['TikTok', 'url'], youtube: ['YouTube', 'url'] },
  'Home page text': { tagline: ['Tagline (top bar and badge)', 'input'], hero_line1: ['Headline, first part', 'input'], hero_outline: ['Headline, gold outlined word', 'input'], hero_line2: ['Headline, last part', 'input'], hero_text: ['Introduction under the headline', 'textarea'], motto: ['Motto (gold quote)', 'textarea'], agents_line: ['Sentence under the motto (leave empty to build it automatically from the Team page)', 'textarea'], stat_scouts: ['Fourth number in the stats row', 'input'], stat_scouts_label: ['Label for that number', 'input'] },
  'About page text': { about_intro: ['Intro under the page title', 'textarea'], about_story: ['Our story (leave a blank line between paragraphs)', 'textarea'], fifa_title: ['Licence box heading', 'input'], fifa_text: ['Licence box text', 'textarea'], principles: ['“Three things we never compromise” — one per line, written as  Title | description', 'textarea'] },
  'Services page': { steps: ['“From pitch to contract” steps — one per line, written as  Title | description', 'textarea'] },
};
export const SETTING_IMAGES = { logo: 'Logo (PNG with transparent background is best)', hero_home: 'Home page background', hero_about: 'About and Gallery background', hero_players: 'Services and Contact background' };

/** Social posting has its own form, because the token must never be printed back. */
export const SOCIAL_FIELDS = {
  social_fb_page_id: ['Facebook Page ID', 'Numbers only.'],
  social_fb_token: ['Facebook Page access token', 'Stored privately. Leave empty to keep the saved one.'],
  social_ig_id: ['Instagram Business account ID (optional)', 'Uses the same token. Instagram posts need a photo.'],
  social_webhook_url: ['Webhook URL for Make or Zapier (optional)', 'Must start with https://'],
};
