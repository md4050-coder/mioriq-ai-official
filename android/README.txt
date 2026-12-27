MIORIQ AI v2.2.1

ফোল্ডার:
- app/          অ্যাপের সোর্স (Java, assets, আইকন)
- docs/         সেটআপ নোট (পুরনো Live Voice ফাইল docs/archive এ)
- update/       আপডেট ভার্সন ফাইল

ব্যবহার: Android Studio/CodeAssist এ এই ফোল্ডার খুলে Build করো।
অ্যাপ খুলে ☰ > API key বসাও / বদলাও থেকে Gemini key দাও।

v2.2.1: ভয়েস ঠিক করা হয়েছে (পারমিশন ডায়ালগে ভয়েস মোড বন্ধ হওয়ার সমস্যা,
সরাসরি রিকগনাইজার না চললে ফোনের ভয়েস ডায়ালগ), আর হোম স্ক্রিন গোছানো হয়েছে।

===== v2.2.2 =====
- চ্যাট বক্স এখন একাধিক লাইনে বড় হয় (সর্বোচ্চ ~৬ লাইন), Enter = নতুন লাইন, Send বাটনে পাঠানো হয়।
- উত্তর stream হয় (প্রথম শব্দ ১-২ সেকেন্ডে আসে), থিংকিং কম, সার্চ শুধু খবর/দাম/আজকের তথ্যের প্রশ্নে।
- অ্যাপ নিজে তোমার key দিয়ে সঠিক মডেলের নাম খুঁজে নেয় (ভুল মডেল নামে সময় নষ্ট হয় না)।
- ছবি: ভালো প্রম্পট, Gemini ছবির মডেল আগে, ১০২৪px, ফ্রি সার্ভিস fallback হলে কারণসহ নোট দেখায়।
- ছবি এডিট: ছবি 📎 দিয়ে বা আগের তৈরি ছবির পরে "ব্যাকগ্রাউন্ড বদলাও" লিখলে এডিট হয়।

===== v2.2.3 =====
- ছবি তৈরি: Gemini ছবির মডেল -> Imagen -> ফ্রি সার্ভিস (শেষ ভরসা)। পোস্টার = লম্বা, ব্যানার/থাম্বনেইল = চওড়া ছবি।
- ছবি এডিট: প্রতিটি ছবির নিচে ✏️ এডিট করো বাটন। এডিটে ছবির আসল আকার ঠিক থাকে (জোর করে স্কয়ার হয় না)।
- সেটিংস > 🩺 ছবির সমস্যা পরীক্ষা করো: কোন মডেল চলছে, না চললে ঠিক কেন, তা দেখায়।
- ব্যর্থ হলে আসল কারণ বাংলায় বলে (কোটা/বিলিং, নিরাপত্তা নীতি, মডেল নেই)।

===== v2.5.0 =====
- ফোনেই ছবি এডিট (বিলিং/Gemini ছাড়া): "background নীল করো", "ব্যাকগ্রাউন্ড সাদা করো", "পাসপোর্ট সাইজ" (413x531, ৩৫x৪৫মিমি),
  "সাদা-কালো", "সেপিয়া", "উজ্জ্বল", "কনট্রাস্ট", "ঘোরাও", "উল্টাও"।
- ব্যাকগ্রাউন্ড আলাদা করার টুল প্রথমবার ইন্টারনেট থেকে নামে (কয়েক MB), পরে দ্রুত।
- Gemini ছবির মডেল বন্ধ থাকলে অ্যাপ মনে রাখে (৬ ঘণ্টা) ও অকারণ অপেক্ষা করে না।


===== v2.6.0 =====
- Premium UI polish: আরও পরিষ্কার chat bubble, responsive spacing, focus state, subtle animation এবং reduced-motion support।
- Chat input আরও আরামদায়ক; মোবাইল স্ক্রিনে ছোট display-তেও layout উন্নত।
- আগের AI Chat, Lite Voice, Image Studio, PDF/DOCX/ZIP file reading এবং file creation flow রাখা হয়েছে।
- Version code 29; আগের local chat storage key অপরিবর্তিত।
- API/Cloudflare Worker endpoint পরিবর্তন করা হয়নি।

নোট: Voice, image generation এবং AI response-এর জন্য আগের মতোই ইন্টারনেট ও সচল server/API configuration দরকার।

===== v2.7.0 =====
- Personalization: ৬টি রঙের ব্যাকগ্রাউন্ড, ডার্ক/লাইট Mode এবং ফন্ট সাইজ।
- AI Tools Center: Writing, Translator, Coding, Study, Math, Business, Summary ও Email shortcuts।
- Smart Memory: ব্যবহারকারী নিজে তথ্য যোগ/মুছতে পারবেন; অনুমোদিত মেমোরি প্রাসঙ্গিক উত্তরে ব্যবহার হবে।
- Update system: version manifest validation, HTTPS APK URL যাচাই এবং cache-busting check।
- Security/performance: WebView file-origin cross-access বন্ধ, Safe Browsing চালু, reduced-motion accessibility।
- Version code 30; পুরনো chat storage key এবং API proxy endpoint অপরিবর্তিত।
\nUPDATE 6.6.5: Added AI 3D Room Designer in Tools. Enter room and furniture measurements, gallery/shelf dimensions, openings, ceiling details and style to generate a 3D-style concept image.\n
===== MIORIQ AI 6.8.4 =====
- Added 8 additional local-first Personal Toolkit tools: daily planner, shopping checklist, unit converter, percentage calculator, word counter, bill splitter, date countdown and quick calculator.
- Expanded the Personal Toolkit to 18 tools total; existing 10 tools retained.
- Premium home welcome panel and refreshed quick-action, input, navigation and button styling.
- Version code 684 / version name 6.8.4.
- Auto Reply remains excluded. Existing Live Search and main app features are retained.
- Personal Toolkit records are stored locally in the Android WebView; no cloud sync is included.
