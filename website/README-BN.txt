MIORIQ AI WEBSITE — FULL FEATURES 7.4.3

এই ZIP-এ Android অ্যাপের মূল MIORIQ AI ইন্টারফেস ও ওয়েব-সমর্থিত ফিচারগুলো ওয়েবসাইটে আনার জন্য রাখা হয়েছে। আগের MIORIQ লোগো/আইকন রাখা হয়েছে।

আপলোড:
১) ZIP Extract করুন।
২) ভেতরের index.html, config.js, manifest.json এবং icons, assets, release, update ফোল্ডারগুলো একসাথে Cloudflare Pages-এর site root-এ দিন।
৩) GitHub repository-তে ব্যবহার করলে repository-র website/ ফোল্ডারের পুরোনো ফাইলগুলোর জায়গায় এই ZIP-এর root-এর ফাইলগুলো website/ ফোল্ডারে দিন।
৪) Deploy শেষে https://mioriq-ai.pages.dev খুলে পরীক্ষা করুন।

গুরুত্বপূর্ণ:
- config.js-এ Google API key খালি রাখা হয়েছে; কোনো ব্যক্তিগত API key ZIP-এ রাখা হয়নি।
- AI proxy-র বর্তমান Worker route ও CORS সেটিংস ঠিক থাকতে হবে।
- ব্রাউজারে voice recognition, camera, file access, image generation ইত্যাদি ডিভাইস/ব্রাউজার ও সার্ভার-সমর্থনের ওপর নির্ভর করবে।
- Google/Firebase login, ফোনের alarm/notification, fingerprint এবং Android download/save bridge-এর মতো Native সুবিধা ওয়েব ব্রাউজারে পুরোপুরি একইভাবে চলবে না; প্রয়োজন হলে Android অ্যাপ ব্যবহার করতে হবে।
- এই ZIP তৈরি করা হয়েছে; এখানে Cloudflare-এ নতুন করে deploy করা হয়নি এবং live end-to-end পরীক্ষা করা হয়নি।
