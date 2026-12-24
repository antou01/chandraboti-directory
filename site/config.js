// =====================================================================
// চন্দ্রাবতী সদস্য ও অ্যালামনাই ডিরেক্টরি — কনফিগারেশন
//
// কঠোর নিরাপত্তা নির্দেশনা (Zero-Friction Handoff):
//   - এখানে শুধুমাত্র Supabase Project URL এবং Public anon / publishable key বসান।
//   - কখনোই service_role key, sb_secret_ key, ডাটাবেস পাসওয়ার্ড বা কোনো গোপন কী
//     এই ফাইলে রাখবেন না — কারণ site/ ফোল্ডারটি পাবলিক GitHub Pages-এ যায়!
//   - কোথায় পাবেন: Supabase Dashboard → Project Settings → API →
//       * Project URL        -> SUPABASE_URL
//       * anon / publishable -> SUPABASE_ANON_KEY
// =====================================================================

window.APP_CONFIG = {
  ORG_NAME: "চন্দ্রাবতী",
  ORG_SUBTITLE: "সদস্য ও অ্যালামনাই ডিরেক্টরি",
  ORG_TAGLINE: "ঢাকা বিশ্ববিদ্যালয়স্থ কিশোরগঞ্জ সদর উপজেলা হতে আগত শিক্ষার্থীদের সংগঠন",
  SUPABASE_URL: "https://eggeaggnpbtkzxxnfgfl.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_ZogF1DJDhF0k6sq9rm-bKw_MpQZfB8A",
  // URL/Key প্লেসহোল্ডার থাকলে লোকাল প্রিভিউ (localhost) বা কাল্পনিক ডেমো ফলব্যাক চালু থাকবে
  DEMO_FALLBACK: false,
  DEMO_NOTICE: "ডেমো প্রিভিউ মোড চালু আছে — এখানে প্রদর্শিত এন্ট্রিগুলো সম্পূর্ণ কাল্পনিক। লাইভ ডেটা যুক্ত করতে site/config.js-এ Supabase URL ও Anon Key বসান।"
};
