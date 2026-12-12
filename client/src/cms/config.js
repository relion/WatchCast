/** URL slug under /cms/:slug → CMStudio JSON id and page metadata */
export const CMS_PAGES = {
  Aryeh_FL_Songs: {
    pageId: "AryehFLKaraokeVideo",
    title: "אריה טוכפלד - אוסף סרטוני שירים שהייתי מעורב בהפקתם",
    lang: "he",
    dir: "ltr",
    description:
      "Edited on FLStudio by Aryeh.T. (some make use of Doron.J. playing on Korg Pa1000)",
  },
  React_and_MongoDB_Tutorials: {
    pageId: "React_and_MongoDB_Tutorials",
    title: "React & MongoDB tutorials — time-marked by Aryeh.T",
    lang: "en",
    dir: "ltr",
    description:
      "React, React Native, and MongoDB video tutorials with chapter time marks.",
  },
  Peaceful_Warrior_2006_Edited: {
    pageId: "Peaceful_Warrior_2006_Edited",
    title: "לתפוש את הרגע — Peaceful Warrior (2006), גרסה ערוכה",
    lang: "he",
    dir: "rtl",
    description:
      "Peaceful Warrior (2006) — סרט ערוך עם סימוני זמן (דן וסוקרטס).",
  },
};

export function getCmsPageConfig(slug) {
  if (!slug) return null;
  return CMS_PAGES[slug] ?? null;
}

export const CMS_GOOGLE_CLIENT_ID =
  "62536932498-tgafojshv3bvjsahiodee44is1jh0tas.apps.googleusercontent.com";

export const CMS_EDITOR_EMAILS = ["aryeh.tuchfeld@gmail.com"];

export const CMS_VID_WIDTH = 480;