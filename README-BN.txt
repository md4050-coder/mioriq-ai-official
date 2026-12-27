MIORIQ AI — CENTRAL WEBSITE + ANDROID SOURCE
==============================================

এই প্যাকেজে আছে:
1) website/ — ChatGPT-ধাঁচের responsive ওয়েব চ্যাট।
2) android/ — তোমার দেওয়া MIORIQ AI 7.4.1 Android source project।
3) .github/workflows/release-and-deploy.yml — GitHub-এ main branch-এ push হলে signed APK build, GitHub Release publish এবং Cloudflare Pages deploy করার workflow।

লোগো:
website/assets/mioriq-logo.png এবং website/assets/mioriq-icon-192.png Android app-এর বর্তমান launcher icon থেকেই নেওয়া হয়েছে। নতুন লোগো বানানো হয়নি।

এক জায়গা থেকে দুই জায়গা আপডেট করার পদ্ধতি:
- GitHub repository হবে একমাত্র মূল জায়গা।
- website/ এ ওয়েবসাইটের পরিবর্তন করবে।
- android/ এ অ্যাপের পরিবর্তন করবে।
- Android app-এর versionCode এবং versionName বাড়াবে: android/app/build.gradle
- পরিবর্তন main branch-এ push করলে workflow Android APK build/sign/release করবে এবং একই workflow Cloudflare Pages-এ website + release/version.json deploy করবে।
- Android app-এর updater একই release/version.json পড়বে। নতুন versionCode পেলে APK ডাউনলোড/ইনস্টল করতে বলবে।

একবারের সেটআপ (প্রয়োজন):
A. GitHub-এ একটি private repository তৈরি করে এই ZIP-এর সব ফাইল root-এ upload/push করো।
B. Cloudflare Dashboard > Workers & Pages > Pages-এ `mioriq-ai-website` নামে project তৈরি করো। প্রথমবার website/ ফোল্ডার deploy করো।
C. Android source-এর app/src/main/assets/config.js-এ `YOUR-PAGES-PROJECT`-এর জায়গায় তোমার আসল Pages URL বসাও। একই URL MIORIQ_UPDATE_URL এবং MIORIQ_SHARE_URL-এ থাকবে।
D. GitHub repository Settings > Secrets and variables > Actions-এ নিচের secrets যোগ করতে হবে:
   - ANDROID_KEYSTORE_BASE64
   - ANDROID_STORE_PASSWORD
   - ANDROID_KEY_ALIAS
   - ANDROID_KEY_PASSWORD
   - CLOUDFLARE_API_TOKEN
   - CLOUDFLARE_ACCOUNT_ID
   এবং Variables-এ MIORIQ_PAGES_PROJECT = mioriq-ai-website
E. Android signing key:
   - যদি আগে থেকেই এই অ্যাপের release signing keystore থাকে, সেটিই ব্যবহার করতে হবে।
   - আগের keystore না থাকলে নতুন keystore দিয়ে প্রকাশিত APK পুরোনো ইনস্টলের ওপর update হিসেবে বসবে না। নতুন key বানানোর আগে পুরোনো signing key খুঁজে বের করো।
   - keystore কখনো public repository-তে দেবে না। Base64 করে GitHub Secret-এ রাখবে এবং offline backup রাখবে।
F. app/build.gradle-এ versionCode ও versionName প্রতিটি release-এ বাড়াবে। একই tag/version দ্বিতীয়বার publish কোরো না।

গুরুত্বপূর্ণ সীমাবদ্ধতা ও সতর্কতা:
- এই ZIP তৈরি/ফাইল-স্তরে যাচাই করা হয়েছে; GitHub/Cloudflare-এ deploy করা হয়নি, APK build বা ফোনে install test করা হয়নি।
- Workflow চালাতে GitHub ও Cloudflare account access এবং secrets setup দরকার।
- বিদ্যমান APK-এর signing key এই কথোপকথনে পাওয়া যায়নি। তাই update-install নিশ্চিত বলা যাচ্ছে না। একই signing key অপরিহার্য।
- Website chat আগের Cloudflare Worker route/token ব্যবহার করে। Worker-এ CORS preflight ও Pages domain allow করতে হবে। Live API test করা হয়নি।
- Token APK-তে আগেই embedded; এটিকে secret হিসেবে ধরা যাবে না। Public website-এ Worker rate limit/abuse protection লাগবে।
- Website chat history শুধু ওই browser-এর localStorage-এ থাকে; Firebase login/cloud sync এই website build-এ যুক্ত নয়।
- Voice/image/file/camera/live talk/English learning menu-তে দেখানো হয়, কিন্তু এই web edition-এ কাজ করে না; Android app ব্যবহারের নির্দেশ দেখায়।
- APK URL workflow GitHub Release থেকে তৈরি করে release/version.json-এ বসায়। Website download link-ও ওই manifest পড়ে।
- Workflow-এ release signing secret না থাকলে build থেমে যাবে—এটাই নিরাপদ আচরণ।

ফাইল:
- website/index.html — ওয়েবসাইট
- website/config.js — Worker config
- website/release/version.json — প্রথম manifest placeholder (workflow release-এ তৈরি করবে)
- android/app/src/main/assets/config.js — Android updater manifest URL
- .github/workflows/release-and-deploy.yml — এক-ক্লিকে CI pipeline

প্রথমে GitHub/Cloudflare secrets ও signing key ঠিক করে নিতে হবে। তারপর থেকে একই repository-তে পরিবর্তন publish করলেই দুই দিকের release pipeline একসাথে চলবে।
