export type UiLanguage = "en" | "bn";

/**
 * English-to-Bangla UI strings. Components call `translateUi` with their
 * English copy so untranslated strings safely fall back to English instead of
 * rendering a key. This keeps the interface language toggle useful even while
 * some deep documentation prose remains English-only.
 */
export const BN_STRINGS: Record<string, string> = {
  "Skip to main content": "মূল বিষয়বস্তুতে যান",
  "characters": "অক্ষর",
  "Sample texts": "নমুনা টেক্সট",
  "Extracted source": "এক্সট্র্যাক্ট করা উৎস",
  "Untitled source": "শিরোনামহীন উৎস",
  "{count} pages": "{count} পৃষ্ঠা",
  "Partial extraction": "আংশিক এক্সট্র্যাকশন",
  "Extraction failed": "এক্সট্র্যাকশন ব্যর্থ হয়েছে",
  "Processing warnings": "প্রক্রিয়াকরণের সতর্কতা",
  "Quick reading adjustments": "দ্রুত পড়ার সমন্বয়",
  "Extra spacing": "বাড়তি ফাঁকা জায়গা",
  "Content views": "বিষয়বস্তুর ভিউ",
  "Extracted source text copied.": "এক্সট্র্যাক্ট করা উৎস টেক্সট কপি হয়েছে।",
  "Could not access clipboard. Select text in the Source tab.":
    "ক্লিপবোর্ডে প্রবেশ করা যায়নি। উৎস ট্যাবে টেক্সট নির্বাচন করুন।",
  "Main navigation": "প্রধান নেভিগেশন",
  "Interface language": "ইন্টারফেসের ভাষা",
  "Switch to Bangla": "বাংলায় পরিবর্তন করুন",
  "Switch to English": "ইংরেজিতে পরিবর্তন করুন",
  "Preferences": "পছন্দসমূহ",
  "Choose what works for you": "আপনার জন্য যা কাজ করে তা বেছে নিন",
  "Preferences are optional, combinable, and editable. They describe how you want information presented, not who you are.":
    "পছন্দসমূহ ঐচ্ছিক, একসাথে ব্যবহারযোগ্য এবং পরিবর্তনযোগ্য। এগুলো আপনি তথ্য কীভাবে দেখতে চান তা বোঝায়, আপনি কে তা নয়।",
  "Content language": "বিষয়বস্তুর ভাষা",
  "Used for extraction warnings and generated text when AI adaptation is enabled.":
    "এক্সট্র্যাকশন সতর্কতা এবং AI রূপান্তর চালু থাকলে তৈরি টেক্সটের জন্য ব্যবহৃত হয়।",
  "Changes navigation and landing page labels in this browser.":
    "এই ব্রাউজারে নেভিগেশন ও ল্যান্ডিং পেজের লেবেল পরিবর্তন করে।",
  "Presentation": "উপস্থাপন",
  "These options apply immediately and are saved on this device.":
    "এই অপশনগুলো সাথে সাথে প্রযোজ্য হয় এবং এই ডিভাইসে সংরক্ষিত থাকে।",
  "Larger text": "বড় টেক্সট",
  "Increases the base text size across the app.": "অ্যাপজুড়ে মূল টেক্সটের আকার বাড়ায়।",
  "Increased spacing": "বাড়তি ফাঁকা জায়গা",
  "Adds line, word, and letter spacing for easier reading.":
    "পড়া সহজ করতে লাইন, শব্দ ও অক্ষরের মধ্যে ফাঁকা জায়গা বাড়ায়।",
  "High contrast": "উচ্চ কনট্রাস্ট",
  "Uses black text, white surfaces, and stronger borders.":
    "কালো লেখা, সাদা পৃষ্ঠা এবং আরও স্পষ্ট বর্ডার ব্যবহার করে।",
  "Reduced clutter": "কম বিশৃঙ্খলা",
  "Hides decorative panels while keeping required information.":
    "প্রয়োজনীয় তথ্য রেখে অলংকারমূলক প্যানেল লুকায়।",
  "Keyboard-first hints": "কীবোর্ড-প্রথম সংকেত",
  "Shows keyboard tips on the reader and strengthens focus rings.":
    "রিডারে কীবোর্ডের টিপস দেখায় এবং ফোকাস রিং আরও স্পষ্ট করে।",
  "Appearance": "থিম ও রঙ",
  "Choose how Shobai looks. System follows this device's light or dark setting. High contrast takes precedence over the color theme.":
    "Shobai কেমন দেখাবে তা বেছে নিন। সিস্টেম এই ডিভাইসের হালকা বা গাঢ় সেটিং অনুসরণ করে। উচ্চ কনট্রাস্ট রঙের থিমের চেয়ে অগ্রাধিকার পায়।",
  "System": "সিস্টেম",
  "Follow this device's light or dark appearance.":
    "এই ডিভাইসের হালকা বা গাঢ় রূপ অনুসরণ করুন।",
  "Light": "হালকা",
  "Light surfaces with dark text.": "হালকা পৃষ্ঠা ও গাঢ় লেখা।",
  "Dark": "গাঢ়",
  "Dark surfaces with light text, useful in low light.":
    "গাঢ় পৃষ্ঠা ও হালকা লেখা, কম আলোতে উপযোগী।",
  "Switch to light theme": "হালকা থিমে যান",
  "Switch to dark theme": "গাঢ় থিমে যান",
  "Default reading mode": "ডিফল্ট পড়ার মোড",
  "Saved as a default for the reader. AI-generated content appears only when a server provider is configured and you enable AI adaptation on the reader.":
    "রিডারের ডিফল্ট হিসেবে সংরক্ষিত। সার্ভার প্রোভাইডার কনফিগার থাকলে এবং রিডারে AI রূপান্তর চালু করলে AI-তৈরি বিষয়বস্তু দেখা যায়।",
  "Simplified Reading": "সরল পাঠ",
  "Reading view with generated simplification when an AI provider is configured and enabled.":
    "AI প্রোভাইডার কনফিগার ও চালু থাকলে তৈরি সরলীকরণসহ পাঠ ভিউ।",
  "Audio-first": "অডিও-প্রথম",
  "Transcript with a configured server voice, or browser speech when no server voice is available.":
    "কনফিগার করা সার্ভার ভয়েসসহ ট্রান্সক্রিপ্ট, অথবা সার্ভার ভয়েস না থাকলে ব্রাউজার স্পিচ।",
  "Visual Learning Cards": "ভিজ্যুয়াল শেখার কার্ড",
  "Learning cards with generated key points and definitions when AI is enabled.":
    "AI চালু থাকলে তৈরি মূল পয়েন্ট ও সংজ্ঞাসহ শেখার কার্ড।",
  "Available in later phases": "পরবর্তী পর্যায়ে পাওয়া যাবে",
  "These controls are disabled because AI image descriptions and editable synchronized captions are not implemented. Server speech is optional; browser speech is available when the device has a matching voice.":
    "এই নিয়ন্ত্রণগুলো নিষ্ক্রিয় কারণ AI ছবির বর্ণনা ও সম্পাদনযোগ্য সিঙ্ক্রোনাইজড ক্যাপশন এখনো যুক্ত হয়নি। সার্ভার স্পিচ ঐচ্ছিক; ডিভাইসে উপযুক্ত ভয়েস থাকলে ব্রাউজার স্পিচ পাওয়া যায়।",
  "These controls are disabled because AI image descriptions, audio/video transcription, and editable synchronized captions are not implemented. Server speech is optional; browser speech is available when the device has a matching voice.":
    "এই নিয়ন্ত্রণগুলো নিষ্ক্রিয় কারণ AI ছবির বর্ণনা, অডিও/ভিডিও ট্রান্সক্রিপশন এবং সম্পাদনযোগ্য সিঙ্ক্রোনাইজড ক্যাপশন এখনো যুক্ত হয়নি। সার্ভার স্পিচ ঐচ্ছিক; ডিভাইসে উপযুক্ত ভয়েস থাকলে ব্রাউজার স্পিচ পাওয়া যায়।",
  "Audio/video transcription": "অডিও/ভিডিও ট্রান্সক্রিপশন",
  "Speech-to-text, voice input, and captions for audio or video are not implemented. Use pasted text, PDF, or image input.":
    "স্পিচ-টু-টেক্সট, ভয়েস ইনপুট এবং অডিও বা ভিডিওর ক্যাপশন এখনো যুক্ত হয়নি। পেস্ট করা টেক্সট, PDF বা ছবি ইনপুট ব্যবহার করুন।",
  "Image descriptions": "ছবির বর্ণনা",
  "Not implemented": "এখনো যুক্ত হয়নি",
  "Requires the AI description phase. Not available.":
    "AI বর্ণনা পর্যায় প্রয়োজন। এখন পাওয়া যাচ্ছে না।",
  "Captions": "ক্যাপশন",
  "Editable captions and synchronized highlighting are not implemented. The transcript is available now.":
    "সম্পাদনযোগ্য ক্যাপশন ও সিঙ্ক্রোনাইজড হাইলাইট এখনো যুক্ত হয়নি। ট্রান্সক্রিপ্ট এখন পাওয়া যায়।",
  "Reset preferences": "পছন্দ রিসেট করুন",
  "Preferences reset to defaults.": "পছন্দগুলো ডিফল্টে রিসেট হয়েছে।",
  "Preference updated.": "পছন্দ আপডেট হয়েছে।",
  "Live readability preview": "সরাসরি পাঠযোগ্যতার প্রিভিউ",
  "Your typography, spacing, and contrast choices update this sample immediately.":
    "আপনার টাইপোগ্রাফি, ফাঁকা জায়গা ও কনট্রাস্টের পছন্দ এই নমুনায় সাথে সাথে প্রতিফলিত হয়।",
  "Preferences are stored in this browser only. Clearing site data removes them.":
    "পছন্দসমূহ শুধু এই ব্রাউজারে সংরক্ষিত থাকে। সাইট ডেটা মুছলে এগুলোও মুছে যাবে।",
  "Loading saved preferences…": "সংরক্ষিত পছন্দ লোড হচ্ছে…",
  "Reader": "রিডার",
  "Adaptive reader": "অভিযোজিত রিডার",
  "Provide pasted text, a text-layer PDF, or a PNG/JPEG image. This build extracts the source, keeps page and section references, and reports what it could not read. Reading and Cards can use an opt-in AI adaptation when configured; audio uses a configured server voice or the browser. AI image descriptions are not implemented.":
    "পেস্ট করা টেক্সট, টেক্সট-লেয়ার PDF বা PNG/JPEG ছবি দিন। এই বিল্ড উৎস বের করে, পৃষ্ঠা ও অংশের রেফারেন্স রাখে এবং যা পড়তে পারেনি তা জানায়। কনফিগার থাকলে Reading ও Cards ঐচ্ছিক AI রূপান্তর ব্যবহার করতে পারে; অডিও কনফিগার করা সার্ভার ভয়েস বা ব্রাউজার ব্যবহার করে। AI ছবির বর্ণনা এখনো যুক্ত হয়নি।",
  "Paste text, upload a PDF or photo, or upload an audio file. Shobai keeps the original source and its page and section references visible, and tells you what it could not read. Reading and Cards can use opt-in AI adaptation when it is configured. It does not handle video, synchronized captions, or sign language.":
    "টেক্সট পেস্ট করুন, PDF বা ছবি আপলোড করুন, অথবা অডিও ফাইল আপলোড করুন। Shobai মূল উৎস এবং এর পৃষ্ঠা ও অংশের রেফারেন্স দৃশ্যমান রাখে, আর যা পড়তে পারেনি তা জানায়। কনফিগার করা থাকলে Reading ও Cards ঐচ্ছিক AI রূপান্তর ব্যবহার করতে পারে। এটি ভিডিও, সিঙ্ক্রোনাইজড ক্যাপশন বা সাইন ল্যাঙ্গুয়েজ সমর্থন করে না।",
  "Provide content": "বিষয়বস্তু দিন",
  "Paste text or choose a supported file. Extraction happens on the server; nothing is saved after the response.":
    "টেক্সট পেস্ট করুন বা সমর্থিত ফাইল বেছে নিন। এক্সট্র্যাকশন সার্ভারে হয়; উত্তর দেওয়ার পর কিছুই সংরক্ষিত হয় না।",
  "Keyboard tips": "কীবোর্ড টিপস",
  "Tab moves between controls; Shift+Tab moves backward.":
    "Tab নিয়ন্ত্রণের মধ্যে এগোয়; Shift+Tab পিছনে যায়।",
  "Use arrow keys inside a radio group to change the selection.":
    "রেডিও গ্রুপে নির্বাচন বদলাতে তীর চিহ্ন ব্যবহার করুন।",
  "Results appear below the form after extraction finishes.":
    "এক্সট্র্যাকশন শেষ হলে ফলাফল ফর্মের নিচে দেখা যাবে।",
  "Input method": "ইনপুট পদ্ধতি",
  "Paste text": "টেক্সট পেস্ট করুন",
  "Upload a file": "ফাইল আপলোড করুন",
  "Source text": "উৎস টেক্সট",
  "Try English sample": "ইংরেজি নমুনা দেখুন",
  "Try Bangla sample": "বাংলা নমুনা দেখুন",
  "Bangla or English, up to {count} characters. Headings separated by blank lines are detected.":
    "বাংলা বা ইংরেজি, সর্বোচ্চ {count} অক্ষর। ফাঁকা লাইন দিয়ে আলাদা করা শিরোনাম শনাক্ত করা হয়।",
  "Source file": "উৎস ফাইল",
  "Text-layer PDF up to {pages} pages, or PNG/JPEG up to {size}. Scanned PDF pages are OCR'd for up to {ocr} pages; images are read by machine OCR. Check the extracted text against the original.":
    "সর্বোচ্চ {pages} পৃষ্ঠার টেক্সট-লেয়ার PDF, অথবা সর্বোচ্চ {size} আকারের PNG/JPEG। স্ক্যান করা PDF পৃষ্ঠা সর্বোচ্চ {ocr} পৃষ্ঠা পর্যন্ত OCR করা হয়; ছবি মেশিন OCR দিয়ে পড়া হয়। উৎসের সাথে মিলিয়ে নিন।",
  "Drag and drop a PDF, PNG, or JPEG here, or browse from your device":
    "এখানে PDF, PNG বা JPEG টেনে আনুন, অথবা আপনার ডিভাইস থেকে বেছে নিন",
  "Selected: {name} ({size})": "নির্বাচিত: {name} ({size})",
  "Remove file": "ফাইল সরান",
  "Title (optional)": "শিরোনাম (ঐচ্ছিক)",
  "Generate AI adaptations": "AI রূপান্তর তৈরি করুন",
  "Checking whether AI adaptation is available…":
    "AI রূপান্তর পাওয়া যায় কি না দেখা হচ্ছে…",
  "AI adaptation is available from {provider}. Extracted text is sent only if you enable it.":
    "AI রূপান্তর {provider} থেকে পাওয়া যায়। আপনি চালু করলেই কেবল এক্সট্র্যাক্ট করা টেক্সট পাঠানো হয়।",
  "AI adaptation is not available because this deployment has no AI provider configured. Source-only views remain available.":
    "এই ডিপ্লয়মেন্টে কোনো AI প্রোভাইডার কনফিগার না থাকায় AI রূপান্তর পাওয়া যাচ্ছে না। শুধু উৎস-ভিত্তিক ভিউ পাওয়া যাবে।",
  "AI availability could not be checked. You can still extract source-only; if AI is unavailable, the server will report that after you opt in.":
    "AI রূপান্তরের সুবিধা যাচাই করা যায়নি। আপনি শুধু উৎস বের করতে পারেন; AI না থাকলে চালু করার পর সার্ভার তা জানাবে।",
  "If an AI provider is configured, extracted text is sent to that server-side provider to create simplified text, key points, and definitions. Leave this off for source-only views.":
    "AI প্রোভাইডার কনফিগার থাকলে তৈরি সরলীকৃত টেক্সট, মূল পয়েন্ট ও সংজ্ঞার জন্য এক্সট্র্যাক্ট করা টেক্সট সেই সার্ভার-সাইড প্রোভাইডারে পাঠানো হয়। শুধু উৎস দেখতে চাইলে এটি বন্ধ রাখুন।",
  "Privacy: extraction happens in memory for this request and is not stored by Shobai. If you enable AI adaptations, the extracted text is sent to the configured provider, whose retention and processing terms apply. Do not upload sensitive documents. No account is required.":
    "গোপনীয়তা: এই অনুরোধের জন্য এক্সট্র্যাকশন মেমোরিতে হয় এবং Shobai তা সংরক্ষণ করে না। AI রূপান্তর চালু করলে এক্সট্র্যাক্ট করা টেক্সট কনফিগার করা প্রোভাইডারে পাঠানো হয়, যার সংরক্ষণ ও প্রক্রিয়াকরণ শর্ত প্রযোজ্য। সংবেদনশীল নথি আপলোড করবেন না। অ্যাকাউন্ট প্রয়োজন নেই।",
  "Extract source text": "উৎস টেক্সট বের করুন",
  "Extracting…": "বের করা হচ্ছে…",
  "You will see the extracted source, its references, and any warnings. AI-generated adaptations are optional and only run when a provider is configured and you enable them.":
    "আপনি এক্সট্র্যাক্ট করা উৎস, তার রেফারেন্স এবং সতর্কতাগুলো দেখবেন। AI-তৈরি রূপান্তর ঐচ্ছিক এবং প্রোভাইডার কনফিগার থাকলে ও আপনি চালু করলে তবেই চলে।",
  "Extracting source text. This can take a few seconds for a file, and longer if AI adaptation is enabled.":
    "উৎস টেক্সট বের করা হচ্ছে। ফাইলের জন্য কয়েক সেকেন্ড লাগতে পারে, AI রূপান্তর চালু থাকলে আরও বেশি সময় লাগতে পারে।",
  "Extraction complete. The extracted source is shown below.":
    "এক্সট্র্যাকশন সম্পন্ন। এক্সট্র্যাক্ট করা উৎস নিচে দেখানো হয়েছে।",
  "No text to extract": "বের করার জন্য কোনো টেক্সট নেই",
  "Enter or paste some text before extracting.":
    "বের করার আগে কিছু টেক্সট লিখুন বা পেস্ট করুন।",
  "Text is too long": "টেক্সট অনেক বড়",
  "No file selected": "কোনো ফাইল নির্বাচিত হয়নি",
  "Choose a PDF, PNG, or JPEG file first.": "প্রথমে একটি PDF, PNG বা JPEG ফাইল বেছে নিন।",
  "The file is empty": "ফাইলটি খালি",
  "Choose a file that contains text, then try again.":
    "টেক্সট আছে এমন একটি ফাইল বেছে নিয়ে আবার চেষ্টা করুন।",
  "File is too large": "ফাইলটি অনেক বড়",
  "Unsupported file type": "অসমর্থিত ফাইল ধরন",
  "Use a text-layer PDF, PNG, or JPEG file.": "টেক্সট-লেয়ার PDF, PNG বা JPEG ফাইল ব্যবহার করুন।",
  "The request timed out": "অনুরোধের সময় শেষ হয়েছে",
  "The request could not reach the server": "সার্ভারে পৌঁছানো যায়নি",
  "Process different content": "অন্য বিষয়বস্তু প্রক্রিয়া করুন",
  "Source": "উৎস",
  "Reading": "পাঠ",
  "Cards": "কার্ড",
  "Copy source": "উৎস কপি করুন",
  "Print view": "প্রিন্ট ভিউ",
  "Transcript": "ট্রান্সক্রিপ্ট",
  "Communication cards": "যোগাযোগ কার্ড",
  "Optional communication support": "ঐচ্ছিক যোগাযোগ সহায়তা",
  "Quick communication, stored in this browser when available.":
    "দ্রুত যোগাযোগ, সুবিধা থাকলে এই ব্রাউজারে সংরক্ষিত।",
  "These cards can help show a short message or read it aloud. They are not a medical device, a complete AAC system, speech-to-text, or a sign-language translation. Browser speech depends on the voices installed on this device; some voices may use a network service. No card or custom text is sent to the Shobai server.":
    "এই কার্ডগুলো ছোট বার্তা দেখাতে বা পড়ে শোনাতে সাহায্য করতে পারে। এগুলো চিকিৎসা যন্ত্র, সম্পূর্ণ AAC সিস্টেম, স্পিচ-টু-টেক্সট বা সাইন-ল্যাঙ্গুয়েজ অনুবাদ নয়। ব্রাউজার স্পিচ এই ডিভাইসে ইনস্টল করা ভয়েসের উপর নির্ভর করে; কিছু ভয়েস নেটওয়ার্ক সেবা ব্যবহার করতে পারে। কোনো কার্ড বা নিজের লেখা Shobai সার্ভারে পাঠানো হয় না।",
  "Filter communication cards by language":
    "ভাষা অনুযায়ী যোগাযোগ কার্ড ফিল্টার করুন",
  "Your card": "আপনার কার্ড",
  "Confirm deleting this custom card.":
    "এই নিজের কার্ডটি মুছে ফেলা নিশ্চিত করুন।",
  "Up to {chars} characters. Custom cards are normally saved in this browser only and are not sent to the server. If browser storage is blocked, they last only for this session. A maximum of {cards} custom cards can be saved.":
    "সর্বোচ্চ {chars} অক্ষর। নিজের কার্ড সাধারণত শুধু এই ব্রাউজারে সংরক্ষিত হয় এবং সার্ভারে পাঠানো হয় না। ব্রাউজার স্টোরেজ ব্লক থাকলে এগুলো শুধু এই সেশনের জন্য থাকে। সর্বোচ্চ {cards}টি নিজের কার্ড সংরক্ষণ করা যায়।",
  "Show or read a short phrase when speaking is difficult. Cards are user-controlled, stored locally, and clearly separate from extracted source content and AI adaptation.":
    "কথা বলা কঠিন হলে ছোট বাক্য দেখান বা পড়ে শোনান। কার্ড ব্যবহারকারীর নিয়ন্ত্রণে, স্থানীয়ভাবে সংরক্ষিত এবং এক্সট্র্যাক্ট করা উৎস ও AI রূপান্তর থেকে আলাদা।",
  "Choose cards": "কার্ড বাছুন",
  "All": "সব",
  "Bangla": "বাংলা",
  "English": "English",
  "Search cards": "কার্ড খুঁজুন",
  "Search phrases…": "বাক্য খুঁজুন…",
  "Stop reading": "পড়া বন্ধ করুন",
  "Read aloud": "পড়ে শোনান",
  "Reading…": "পড়া হচ্ছে…",
  "Show large": "বড় করে দেখান",
  "Delete": "মুছুন",
  "Confirm delete": "মুছে ফেলা নিশ্চিত করুন",
  "Cancel": "বাতিল",
  "Add your own card": "নিজের কার্ড যোগ করুন",
  "Card text": "কার্ডের টেক্সট",
  "Language": "ভাষা",
  "Add card": "কার্ড যোগ করুন",
  "Close": "বন্ধ করুন",
  "No cards match this language filter.": "এই ভাষা ফিল্টারে কোনো কার্ড মেলেনি।",
  "No Bangla browser voice is installed. Bangla cards remain available to show, but cannot be read aloud with browser speech on this device.":
    "এই ডিভাইসে বাংলা ব্রাউজার ভয়েস নেই। বাংলা কার্ড দেখা যাবে, কিন্তু এই ডিভাইসে ব্রাউজার স্পিচ দিয়ে পড়ে শোনানো যাবে না।",
  "No English browser voice is installed. English cards remain available to show, but cannot be read aloud with browser speech on this device.":
    "এই ডিভাইসে ইংরেজি ব্রাউজার ভয়েস নেই। ইংরেজি কার্ড দেখা যাবে, কিন্তু এই ডিভাইসে ব্রাউজার স্পিচ দিয়ে পড়ে শোনানো যাবে না।",
  "Was this experience clear?": "এই অভিজ্ঞতা কি স্পষ্ট ছিল?",
  "Optional feedback to help improve readability and accessibility.":
    "পাঠযোগ্যতা ও অ্যাক্সেসিবিলিটি উন্নত করতে ঐচ্ছিক মতামত।",
  "Rate clarity": "স্পষ্টতা রেট করুন",
  "Hide feedback form": "মতামত ফর্ম লুকান",
  "Clarity rating (1 to 5)": "স্পষ্টতার রেটিং (১ থেকে ৫)",
  "Area": "ক্ষেত্র",
  "Short note (optional, max {count} characters)":
    "সংক্ষিপ্ত নোট (ঐচ্ছিক, সর্বোচ্চ {count} অক্ষর)",
  "Submit feedback": "মতামত পাঠান",
  "Sending…": "পাঠানো হচ্ছে…",
  "Feedback sent": "মতামত পাঠানো হয়েছে",
  "Download feedback JSON": "মতামত JSON ডাউনলোড করুন",
  "Privacy notice": "গোপনীয়তা বিজ্ঞপ্তি",
  "Plain-language notice": "সহজ ভাষার বিজ্ঞপ্তি",
  "What the app receives": "অ্যাপ কী গ্রহণ করে",
  "Storage and retention": "সংরক্ষণ ও ধারণকাল",
  "Optional external providers": "ঐচ্ছিক বাহ্যিক প্রোভাইডার",
  "Your choices and deletion": "আপনার পছন্দ ও মুছে ফেলা",
  "What this notice does not claim": "এই বিজ্ঞপ্তি যা দাবি করে না",
  "1 — Hard to use": "১ — ব্যবহার করা কঠিন",
  "2 — Needs work": "২ — উন্নতি প্রয়োজন",
  "3 — Okay": "৩ — ঠিক আছে",
  "4 — Helpful": "৪ — সহায়ক",
  "5 — Very clear": "৫ — খুব স্পষ্ট",
  "Reading clarity": "পাঠের স্পষ্টতা",
  "Text / PDF / OCR extraction": "টেক্সট / PDF / OCR এক্সট্র্যাকশন",
  "Learning cards": "শেখার কার্ড",
  "Audio & speech": "অডিও ও স্পিচ",
  "Keyboard / accessibility": "কীবোর্ড / অ্যাক্সেসিবিলিটি",
  "General experience": "সাধারণ অভিজ্ঞতা",
  "What worked well or felt confusing? Do not include personal details or document text.":
    "কী ভালো লেগেছে বা কী বিভ্রান্তিকর মনে হয়েছে? ব্যক্তিগত তথ্য বা নথির টেক্সট লিখবেন না।",
  "Privacy: your rating, area, optional note, and view metadata (mode, language, status) are sent. Submitted document text is never included. A note is free text, so do not include names, contact details, or other personal information.":
    "গোপনীয়তা: আপনার রেটিং, ক্ষেত্র, ঐচ্ছিক নোট এবং ভিউ মেটাডেটা (মোড, ভাষা, স্ট্যাটাস) পাঠানো হয়। জমা দেওয়া নথির টেক্সট কখনো অন্তর্ভুক্ত হয় না। নোট স্বাধীন লেখা, তাই নাম, যোগাযোগের তথ্য বা অন্য ব্যক্তিগত তথ্য লিখবেন না।",
  "Shobai is a source-first accessibility tool. This notice describes the current build, not a future product or a legal certification. Last updated 8 December 2026.":
    "Shobai একটি উৎস-প্রথম অ্যাক্সেসিবিলিটি টুল। এই বিজ্ঞপ্তি বর্তমান বিল্ডের বর্ণনা দেয়, কোনো ভবিষ্যৎ পণ্য বা আইনি সনদ নয়। সর্বশেষ হালনাগাদ ৮ ডিসেম্বর ২০২৬।",
  "Do not upload content you are not allowed to share.":
    "যে বিষয়বস্তু শেয়ার করার অনুমতি নেই তা আপলোড করবেন না।",
  "Processing happens when you submit content. Do not use Shobai for confidential records, passwords, financial details, or other sensitive material unless you have permission and have reviewed the provider disclosures below.":
    "আপনি বিষয়বস্তু জমা দিলে প্রক্রিয়াকরণ শুরু হয়। গোপন নথি, পাসওয়ার্ড, আর্থিক তথ্য বা অন্য সংবেদনশীল উপাদান ব্যবহার করবেন না, যদি না আপনার অনুমতি থাকে এবং নিচের প্রোভাইডার বিজ্ঞপ্তি পর্যালোচনা করে থাকেন।",
  "You choose the content: pasted text, a PDF, or a PNG/JPEG image. The server also receives ordinary request metadata needed to respond, such as a request ID, content type, size, and a client address or forwarded address for rate limiting.":
    "বিষয়বস্তু আপনি বেছে নেন: পেস্ট করা টেক্সট, PDF বা PNG/JPEG ছবি। উত্তর দিতে প্রয়োজনীয় সাধারণ অনুরোধ মেটাডেটাও সার্ভার পায়, যেমন অনুরোধ আইডি, কনটেন্ট ধরন, আকার এবং রেট লিমিটের জন্য ক্লায়েন্ট ঠিকানা বা ফরওয়ার্ড করা ঠিকানা।",
  "Shobai has no accounts and does not ask for a name, email address, disability label, or other identity information. Do not put personal information into pasted text or uploaded files unless you intend to.":
    "Shobai-তে অ্যাকাউন্ট নেই এবং নাম, ইমেইল ঠিকানা, প্রতিবন্ধকতার লেবেল বা অন্য পরিচয় তথ্য চায় না। ইচ্ছাকৃত না হলে পেস্ট করা টেক্সট বা আপলোড করা ফাইলে ব্যক্তিগত তথ্য দেবেন না।",
  "Documents are not stored by the app.": "অ্যাপ নথি সংরক্ষণ করে না।",
  "Extraction and optional adaptation run in memory for the request. The app does not write uploaded files or extracted text to a database, object store, or file system.":
    "এক্সট্র্যাকশন ও ঐচ্ছিক রূপান্তর অনুরোধের জন্য মেমোরিতে চলে। অ্যাপ আপলোড করা ফাইল বা এক্সট্র্যাক্ট করা টেক্সট ডেটাবেস, অবজেক্ট স্টোর বা ফাইল সিস্টেমে লেখে না।",
  "Rate-limit keys are short-lived.": "রেট-লিমিট কী স্বল্পস্থায়ী।",
  "The server hashes the client key before using it. The default in-memory limiter keeps counts for the current process window. If an optional shared Upstash Redis store is configured, the hashed key expires after the rate-limit window (currently 10 minutes).":
    "সার্ভার ব্যবহারের আগে ক্লায়েন্ট কী হ্যাশ করে। ডিফল্ট ইন-মেমোরি লিমিটার বর্তমান প্রসেস উইন্ডোর জন্য গণনা রাখে। ঐচ্ছিক শেয়ার্ড Upstash Redis স্টোর কনফিগার থাকলে হ্যাশ করা কী রেট-লিমিট উইন্ডোর পরে (বর্তমানে ১০ মিনিট) মেয়াদোত্তীর্ণ হয়।",
  "Preferences and communication cards stay in your browser.":
    "পছন্দ ও যোগাযোগ কার্ড আপনার ব্রাউজারে থাকে।",
  "They use local storage and are not sent to Shobai. Clearing site data removes them. Communication cards are user-created; Shobai does not save them on the server.":
    "এগুলো লোকাল স্টোরেজ ব্যবহার করে এবং Shobai-তে পাঠানো হয় না। সাইট ডেটা মুছলে এগুলোও মুছে যায়। যোগাযোগ কার্ড ব্যবহারকারীর তৈরি; Shobai সার্ভারে তা সংরক্ষণ করে না।",
  "Hosting logs are separate.": "হোস্টিং লগ আলাদা।",
  "The deployment platform or reverse proxy may keep standard access logs, including IP address and request path. Retention depends on that operator and is not controlled by the application code.":
    "ডিপ্লয়মেন্ট প্ল্যাটফর্ম বা রিভার্স প্রক্সি IP ঠিকানা ও অনুরোধ পাথসহ সাধারণ অ্যাক্সেস লগ রাখতে পারে। ধারণকাল সেই অপারেটরের উপর নির্ভর করে এবং অ্যাপ্লিকেশন কোডের নিয়ন্ত্রণে নয়।",
  "Optional clarity feedback depends on server configuration.":
    "ঐচ্ছিক স্পষ্টতা মতামত সার্ভার কনফিগারেশনের উপর নির্ভর করে।",
  "If you choose to submit the optional clarity rating form, your 1–5 rating, area, optional short note (up to 500 characters), and view metadata (such as mode, language, and status) are sent. Submitted document text and filenames are never included. If a feedback webhook is configured, the server sends the full payload there. Otherwise, an optional shared Redis store may receive only aggregate rating and area counts. If neither is configured, feedback is accepted but not stored. A note is free text, so do not include names, contact details, or other personal information.":
    "ঐচ্ছিক স্পষ্টতা রেটিং ফর্ম জমা দিলে আপনার ১–৫ রেটিং, ক্ষেত্র, ঐচ্ছিক সংক্ষিপ্ত নোট (সর্বোচ্চ ৫০০ অক্ষর) এবং ভিউ মেটাডেটা (যেমন মোড, ভাষা ও স্ট্যাটাস) পাঠানো হয়। জমা দেওয়া নথির টেক্সট ও ফাইলের নাম কখনো অন্তর্ভুক্ত হয় না। ফিডব্যাক ওয়েবহুক কনফিগার থাকলে সার্ভার সম্পূর্ণ পেলোড সেখানে পাঠায়। অন্যথায় ঐচ্ছিক শেয়ার্ড Redis স্টোর শুধু সমষ্টিগত রেটিং ও ক্ষেত্রের গণনা পেতে পারে। কোনোটিই কনফিগার না থাকলে মতামত গ্রহণ করা হয় কিন্তু সংরক্ষণ করা হয় না। নোট স্বাধীন লেখা, তাই নাম, যোগাযোগের তথ্য বা অন্য ব্যক্তিগত তথ্য লিখবেন না।",
  "These features are off unless the server operator configures them. The browser never receives provider API keys.":
    "সার্ভার অপারেটর কনফিগার না করলে এই সুবিধাগুলো বন্ধ থাকে। ব্রাউজার কখনো প্রোভাইডার API কী পায় না।",
  "AI adaptation.": "AI রূপান্তর।",
  "If you explicitly tick the adaptation option and the server has an OpenAI-compatible provider configured, the extracted text for that request is sent to that provider. The provider may retain or process it under its own terms. The app does not send the original uploaded file or OCR image.":
    "আপনি স্পষ্টভাবে রূপান্তর অপশন টিক করলে এবং সার্ভারে OpenAI-সামঞ্জস্যপূর্ণ প্রোভাইডার কনফিগার থাকলে সেই অনুরোধের এক্সট্র্যাক্ট করা টেক্সট প্রোভাইডারে পাঠানো হয়। প্রোভাইডার নিজের শর্তে তা সংরক্ষণ বা প্রক্রিয়া করতে পারে। অ্যাপ মূল আপলোড করা ফাইল বা OCR ছবি পাঠায় না।",
  "Server speech.": "সার্ভার স্পিচ।",
  "If you explicitly request server-generated audio and Azure Speech is configured, the selected text chunk is sent to Azure Speech. Audio is returned to the browser and is not stored by the app.":
    "আপনি স্পষ্টভাবে সার্ভার-তৈরি অডিও চাইলে এবং Azure Speech কনফিগার থাকলে নির্বাচিত টেক্সট অংশ Azure Speech-এ পাঠানো হয়। অডিও ব্রাউজারে ফেরত আসে এবং অ্যাপ তা সংরক্ষণ করে না।",
  "Browser speech.": "ব্রাউজার স্পিচ।",
  "Browser speech runs on your device through your browser. Depending on the browser and voice, it may contact a vendor service. Shobai does not control that behavior.":
    "ব্রাউজার স্পিচ আপনার ডিভাইসে ব্রাউজারের মাধ্যমে চলে। ব্রাউজার ও ভয়েসের উপর নির্ভর করে এটি কোনো ভেন্ডর সেবার সাথে যোগাযোগ করতে পারে। Shobai সেই আচরণ নিয়ন্ত্রণ করে না।",
  "The current public build may have no AI or server-speech provider configured. Check the reader status text before using those options.":
    "বর্তমান পাবলিক বিল্ডে AI বা সার্ভার-স্পিচ প্রোভাইডার কনফিগার না থাকতে পারে। ওই অপশন ব্যবহারের আগে রিডারের স্ট্যাটাস লেখা দেখুন।",
  "You can avoid optional AI and server speech by leaving those controls off. You can clear browser-stored preferences and custom communication cards through your browser's site-data controls. Because the app does not keep documents, there is no stored document to delete after a request finishes.":
    "নিয়ন্ত্রণগুলো বন্ধ রেখে ঐচ্ছিক AI ও সার্ভার স্পিচ এড়াতে পারেন। ব্রাউজারের সাইট-ডেটা নিয়ন্ত্রণ দিয়ে ব্রাউজারে সংরক্ষিত পছন্দ ও নিজের যোগাযোগ কার্ড মুছতে পারেন। অ্যাপ নথি রাখে না, তাই অনুরোধ শেষ হলে মুছে ফেলার মতো সংরক্ষিত নথি থাকে না।",
  "For privacy questions or a deletion request about deployment logs, use the repository issue tracker:":
    "গোপনীয়তা সম্পর্কিত প্রশ্ন বা ডিপ্লয়মেন্ট লগ মুছে ফেলার অনুরোধের জন্য রিপোজিটরি ইস্যু ট্র্যাকার ব্যবহার করুন:",
  "Do not post sensitive documents or personal data in a public issue.":
    "পাবলিক ইস্যুতে সংবেদনশীল নথি বা ব্যক্তিগত তথ্য পোস্ট করবেন না।",
  "This is not a legal opinion, a security audit, or a claim of WCAG conformance. The app has not completed a formal privacy review, provider retention-terms review, or live production deployment verification. See the":
    "এটি আইনি মতামত, নিরাপত্তা নিরীক্ষা বা WCAG সামঞ্জস্যের দাবি নয়। অ্যাপটি আনুষ্ঠানিক গোপনীয়তা পর্যালোচনা, প্রোভাইডারের ধারণকাল শর্ত পর্যালোচনা বা লাইভ প্রোডাকশন ডিপ্লয়মেন্ট যাচাই সম্পন্ন করেনি। দেখুন",
  "reader limitations": "রিডারের সীমাবদ্ধতা",
  "and the repository documentation for the current verified status.":
    "এবং বর্তমান যাচাইকৃত অবস্থার জন্য রিপোজিটরি ডকুমেন্টেশন।",
  "Audio file":
    "অডিও ফাইল",
  "Audio file is too large":
    "অডিও ফাইলটি অনেক বড়",
  "Bangla transcription is not available":
    "বাংলা ট্রান্সক্রিপশন পাওয়া যাচ্ছে না",
  "Choose an audio file before transcribing.":
    "ট্রান্সক্রাইব করার আগে একটি অডিও ফাইল বেছে নিন।",
  "Choose an audio file under 25 MB and 10 minutes, or paste the text instead.":
    "২৫ MB ও ১০ মিনিটের কম একটি অডিও ফাইল বেছে নিন, অথবা টেক্সট পেস্ট করুন।",
  "Consent needed":
    "সম্মতি প্রয়োজন",
  "Download Markdown":
    "Markdown ডাউনলোড করুন",
  "Download SRT":
    "SRT ডাউনলোড করুন",
  "Download TXT":
    "TXT ডাউনলোড করুন",
  "Download VTT":
    "VTT ডাউনলোড করুন",
  "Download source text":
    "উৎস টেক্সট ডাউনলোড করুন",
  "Extraction complete":
    "এক্সট্র্যাকশন সম্পন্ন",
  "MP3, WAV, M4A, OGG, WebM, FLAC, or AAC, up to 25 MB and 10 minutes. Machine transcripts can be wrong, especially for Bangla; check the text before using it.":
    "MP3, WAV, M4A, OGG, WebM, FLAC বা AAC, সর্বোচ্চ ২৫ MB ও ১০ মিনিট। যন্ত্রে তৈরি ট্রান্সক্রিপ্ট ভুল হতে পারে, বিশেষ করে বাংলায়; ব্যবহারের আগে টেক্সটটি যাচাই করুন।",
  "Machine transcript":
    "যন্ত্রে তৈরি ট্রান্সক্রিপ্ট",
  "Made by {model} ({device}). Check it against the audio before relying on it.":
    "{model} ({device}) দিয়ে তৈরি। ভরসা করার আগে অডিওর সঙ্গে মিলিয়ে দেখুন।",
  "No audio selected":
    "কোনো অডিও নির্বাচন করা হয়নি",
  "On-device transcription only supports English, so there is no Bangla fallback. Paste the text, or upload a PDF or image instead.":
    "ডিভাইসে ট্রান্সক্রিপশন শুধু ইংরেজি সমর্থন করে, তাই বাংলার বিকল্প নেই। টেক্সট পেস্ট করুন, অথবা PDF বা ছবি আপলোড করুন।",
  "Preferences are optional, combinable, and stored only in this browser. They are not a disability profile, and you can reset them at any time.":
    "পছন্দগুলো ঐচ্ছিক, একসঙ্গে ব্যবহারযোগ্য এবং শুধু এই ব্রাউজারে সংরক্ষিত। এগুলো কোনো প্রতিবন্ধিতা প্রোফাইল নয়, এবং যেকোনো সময় রিসেট করা যায়।",
  "Send this audio to Groq for transcription":
    "ট্রান্সক্রিপশনের জন্য এই অডিও Groq-এ পাঠান",
  "Server transcription is available (Groq). If it fails, English audio can be transcribed on your device instead.":
    "সার্ভার ট্রান্সক্রিপশন (Groq) পাওয়া যাচ্ছে। এটি ব্যর্থ হলে ইংরেজি অডিও আপনার ডিভাইসে ট্রান্সক্রাইব করা যাবে।",
  "Server transcription is not configured. English audio is transcribed on your device (experimental); Bangla audio is not supported on-device.":
    "সার্ভার ট্রান্সক্রিপশন কনফিগার করা নেই। ইংরেজি অডিও আপনার ডিভাইসে ট্রান্সক্রাইব হয় (পরীক্ষামূলক); ডিভাইসে বাংলা অডিও সমর্থিত নয়।",
  "Take a photo":
    "ছবি তুলুন",
  "The audio leaves your device and is processed by Groq, a third party whose terms apply. Shobai does not store the audio or the transcript.":
    "অডিওটি আপনার ডিভাইস থেকে Groq নামের তৃতীয় পক্ষের কাছে যায় এবং তাদের শর্ত প্রযোজ্য। Shobai অডিও বা ট্রান্সক্রিপ্ট সংরক্ষণ করে না।",
  "The transcription server could not be reached.":
    "ট্রান্সক্রিপশন সার্ভারে পৌঁছানো যায়নি।",
  "This deployment has no server transcription, and on-device transcription only supports English. Paste the text, or upload a PDF or image instead.":
    "এই ডিপ্লয়মেন্টে সার্ভার ট্রান্সক্রিপশন নেই, আর ডিভাইসে ট্রান্সক্রিপশন শুধু ইংরেজি সমর্থন করে। টেক্সট পেস্ট করুন, অথবা PDF বা ছবি আপলোড করুন।",
  "Tick the box to confirm you agree to send this audio to Groq for transcription.":
    "ট্রান্সক্রিপশনের জন্য অডিও Groq-এ পাঠাতে সম্মত হলে বক্সে টিক দিন।",
  "Timestamped segments":
    "সময়চিহ্নিত অংশ",
  "Transcribe audio":
    "অডিও ট্রান্সক্রাইব করুন",
  "Transcribing audio. This can take a minute.":
    "অডিও ট্রান্সক্রাইব হচ্ছে। এক মিনিট লাগতে পারে।",
  "Transcribing…":
    "ট্রান্সক্রাইব হচ্ছে…",
  "Transcript (you can correct it)":
    "ট্রান্সক্রিপ্ট (আপনি সংশোধন করতে পারেন)",
  "Transcription did not complete":
    "ট্রান্সক্রিপশন সম্পন্ন হয়নি",
  "Transcription failed. Try pasting the text instead.":
    "ট্রান্সক্রিপশন ব্যর্থ হয়েছে। টেক্সট পেস্ট করে চেষ্টা করুন।",
  "Upload audio":
    "অডিও আপলোড করুন",
  "Use transcript as source text":
    "ট্রান্সক্রিপ্টকে উৎস টেক্সট হিসেবে ব্যবহার করুন",
  "Audio transcription.":
    "অডিও ট্রান্সক্রিপশন।",
  "If you upload audio, tick the consent box, and Groq is configured, the audio file is sent to Groq for speech-to-text. Groq may process it under its own terms. Shobai does not store the audio or the transcript. Without Groq, English audio is transcribed on your device and is not uploaded; the speech model is downloaded once and cached by your browser.":
    "আপনি অডিও আপলোড করে সম্মতির বক্সে টিক দিলে এবং Groq কনফিগার করা থাকলে, অডিও ফাইলটি স্পিচ-টু-টেক্সটের জন্য Groq-এ পাঠানো হয়। Groq নিজস্ব শর্তে এটি প্রক্রিয়া করতে পারে। Shobai অডিও বা ট্রান্সক্রিপ্ট সংরক্ষণ করে না। Groq না থাকলে ইংরেজি অডিও আপনার ডিভাইসেই ট্রান্সক্রাইব হয় এবং আপলোড হয় না; স্পিচ মডেলটি একবার ডাউনলোড হয়ে ব্রাউজারে ক্যাশ থাকে।",
  "These controls are disabled because AI image descriptions and editable synchronized captions are not implemented. Audio transcription is available from the reader's Upload audio option. Server speech is optional; browser speech is available when the device has a matching voice.":
    "এই নিয়ন্ত্রণগুলো নিষ্ক্রিয় কারণ AI ছবির বর্ণনা এবং সম্পাদনাযোগ্য সিঙ্ক্রোনাইজড ক্যাপশন এখনো তৈরি হয়নি। রিডারের \"অডিও আপলোড করুন\" অপশন থেকে অডিও ট্রান্সক্রিপশন পাওয়া যায়। সার্ভার স্পিচ ঐচ্ছিক; ডিভাইসে মিলে যাওয়া ভয়েস থাকলে ব্রাউজার স্পিচ ব্যবহার করা যায়।",
  "Attach technical details": "টেকনিক্যাল ডিটেইলস জড়ানো",
  "Change input": "ইনপুট تغییر করুন",
  "Check your connection and try again.": "সংযোগ পরীক্ষা করুন আবার চেষ্টা করুন",
  "Nothing is stored. No account needed. Privacy details.": "কোনো কিছু সংরক্ষিত হয় না। অ্যাকাউন্ট প্রয়োজন নেই। গোপনীয়তা বিবরণ",
  "Nothing is stored. No account needed. Privacy details": "কোনো কিছু সংরক্ষিত হয় না। অ্যাকাউন্ট প্রয়োজন নেই। গোপনীয়তা বিবরণ",
  "Add a short description before sending.": "পাঠানmadan আগে সংক্ষিপ্ত বর্ণনা যোগ করুন",
  "Add your content": "আপনার contenido যোগ করুন",
  "Audio": "অডিও",
  "Choose a clarity rating from 1 to 5 before sending.": "পাঠানmadan আগে স্পষ্টতা রেটিং ১ থেকে ৫ নির্বাচন করুন",
  "Choose how easy Shobai was to use.": "Shobai কতটা সহজ ব্যবহার দরিয়াছে?",
  "Could not send feedback right now. You can still download it as a file.": "এখন feedback পাঠানো সম্ভব না। আপনি কেউ ডাউনলোড করতে পারেন এটি ফাইল হিসেবে",
  "Do not include names, contact details, or document text.": "নাম, যোগাযোগের বিবরণ বা নথির টেক্সট অন্তর্ভুক্ত না করুন",
  "Don't ask again": " আবার জিজ্ঞেস করুন না",
  "Download or print": "ডাউনলোড বা প্রিন্ট করুন",
  "Downloaded feedback file to your device.": "ডিভাইসে ডাউনলোডされた feedback ফাইল",
  "Feedback": "ফিডব্যাক",
  "Give feedback": "ফিডব্যাক দিন",
  "Help improve Shobai": "Shobai উন্নত সহ",
  "Hide input": "ইনপুট লুকান",
  "How easy was Shobai to use?": "Shobai কি কিনে কিনে ব্যবহার কিন?",
  "Menu": "মেনু",
  "Options": "অপশন",
  "PDF or photo": "PDF বা ছবি",
  "Page {page}, browser {browser}, screen {viewport}, interface {lang}. Nothing else is attached.": "{page}, {browser}, স্কreen {viewport}, ইন্টারফেস {lang}. কিছু অadded নাহি",
  "Processing took longer than 45 seconds. Try a smaller file or a shorter passage.": "45 সেকেন্ডের প schleppen। ছোট ফাইল বা ছোট পSSAGE চেষ্টা করুন",
  "Rate clarity, suggest an idea, or report a problem. It takes under a minute.": "স্পষ্টতা রেট করুন, ötademia সুজgestion, ya রپور্ট a probleem। It takes under a minute.",
  "Read from here": "এখান থেকে পড়ুন",
  "Report a problem": "সমস্যা রিপোর্ট করুন",
  "Request a feature": "feature অনুরোধ করুন",
  "Section {n}": "সেকশন {n}",
  "Send answers": "জবাব sends",
  "Short note (optional)": "সংক্ষিপ্ত নোট (অনselected)",
  "Showing: {name}": "সেটিং: {name}",
  "Suggestion": "সুজgestion",
  "Thank you for answering.": "আপনারanswered করার জন্য ধন্যবাদ",
  "Thank you. This build has no feedback store configured, so nothing was saved. Download the file if you want a copy.": "ধন্যবাদ। এই সংস্করণে কোনো মতামত সংরক্ষণের ব্যবস্থা নেই, তাই কিছু সংরক্ষিত হয়নি। কপি চাইলে ফাইলটি ডাউনলোড করুন।",
  "Thank you. Your feedback was sent to the team.": "ধন্যবাদ। আপনার মতামত দলের কাছে পাঠানো হয়েছে।",
  "Thank you. Your rating and area were counted. Notes are not stored in this setup.": "ধন্যবাদ। আপনার রেটিং ও বিষয় গণনা করা হয়েছে। এই ব্যবস্থায় মন্তব্য সংরক্ষণ করা হয় না।",
  "The file is larger than the {size} limit. Choose a smaller file, or paste the important text instead.": "ফাইলটি {size} সীমার চেয়ে বড়। ছোট ফাইল বেছে নিন, অথবা জরুরি টেক্সটটুকু পেস্ট করুন।",
  "The server returned an unexpected response.": "সার্ভার থেকে অপ্রত্যাশিত উত্তর এসেছে।",
  "The text is longer than the {count}-character limit. Shorten it, or split it into smaller parts.": "টেক্সটটি {count} অক্ষরের সীমার চেয়ে লম্বা। ছোট করুন, অথবা কয়েক ভাগে ভাগ করুন।",
  "Try again. If the problem continues, paste the text instead.": "আবার চেষ্টা করুন। সমস্যা থাকলে টেক্সট পেস্ট করুন।",
  "Two quick questions?": "ছোট্ট দুটি প্রশ্ন?",
  "Type of feedback": "মতামতের ধরন",
  "Very easy": "খুব সহজ",
  "Very hard": "খুব কঠিন",
  "What almost stopped you? (optional)": "কোন বিষয়টি আপনাকে প্রায় থামিয়ে দিয়েছিল? (ঐচ্ছিক)",
  "What do you have?": "আপনার কাছে কী আছে?",
  "What went wrong? What did you expect?": "কী ভুল হয়েছে? আপনি কী আশা করেছিলেন?",
  "What would you like Shobai to do?": "আপনি Shobai-কে দিয়ে কী করাতে চান?",
  "Your suggestion": "আপনার পরামর্শ",
  "Processing with AI adaptation took longer than a minute. Try a shorter passage, or turn off AI adaptation.":
    "AI রূপান্তরসহ প্রক্রিয়াকরণে এক মিনিটের বেশি সময় লেগেছে। ছোট অংশ দিয়ে চেষ্টা করুন, অথবা AI রূপান্তর বন্ধ করুন।",
  "Saved on this device.":
    "এই ডিভাইসে সংরক্ষিত হয়েছে।",
  "Coming later":
    "পরে আসছে",
  "How the reader works":
    "রিডার কীভাবে কাজ করে",
  "Choose what you have: text, a PDF or photo, or audio.":
    "আপনার কাছে যা আছে তা বেছে নিন: টেক্সট, PDF বা ছবি, অথবা অডিও।",
  "Add it and press the button. Nothing is stored.":
    "সেটি যোগ করে বোতাম চাপুন। কিছুই সংরক্ষণ করা হয় না।",
  "Switch between Source, Reading, Cards, and Audio-first views.":
    "উৎস, পাঠ, কার্ড ও অডিও-প্রথম ভিউয়ের মধ্যে বদলান।",
  "Got it":
    "বুঝেছি",
  "In short":
    "সংক্ষেপে",
  "No account. Documents and audio are processed in memory and not stored.":
    "কোনো অ্যাকাউন্ট লাগে না। ডকুমেন্ট ও অডিও মেমরিতে প্রক্রিয়া করা হয়, সংরক্ষণ করা হয় না।",
  "AI, server speech, and server transcription only run if you turn them on.":
    "AI, সার্ভার স্পিচ ও সার্ভার ট্রান্সক্রিপশন কেবল আপনি চালু করলে চলে।",
  "On this page":
    "এই পৃষ্ঠায়",
  "AI reading level":
    "AI পাঠের স্তর",
  "Used only when you turn on AI adaptation in the reader. The original source is always shown as well.":
    "রিডারে AI রূপান্তর চালু করলেই কেবল এটি ব্যবহার হয়। মূল উৎসও সবসময় দেখানো হয়।",
  "Simple":
    "সহজ",
  "Very simple":
    "খুব সহজ",
  "Short sentences and everyday words.":
    "ছোট বাক্য ও দৈনন্দিন শব্দ।",
  "One idea per sentence, about 8 to 10 words each.":
    "প্রতি বাক্যে একটি ভাবনা, প্রায় ৮ থেকে ১০টি শব্দ।",
  "Reduce motion":
    "গতি কমান",
  "Turns off animations and transitions. Your device's reduce-motion setting is always respected.":
    "অ্যানিমেশন ও ট্রানজিশন বন্ধ করে। আপনার ডিভাইসের গতি-কমানোর সেটিং সবসময় মানা হয়।",
  "Nothing was recorded. Check your microphone and try again.":
    "কিছুই রেকর্ড হয়নি। মাইক্রোফোন পরীক্ষা করে আবার চেষ্টা করুন।",
  "Microphone access was blocked. Allow it in your browser's site settings, or upload a file instead.":
    "মাইক্রোফোন ব্যবহারের অনুমতি বন্ধ আছে। ব্রাউজারের সাইট সেটিংসে অনুমতি দিন, অথবা ফাইল আপলোড করুন।",
  "No microphone was found. Connect one, or upload a file instead.":
    "কোনো মাইক্রোফোন পাওয়া যায়নি। একটি সংযুক্ত করুন, অথবা ফাইল আপলোড করুন।",
  "Recording could not start. Upload a file instead.":
    "রেকর্ডিং শুরু করা যায়নি। ফাইল আপলোড করুন।",
  "Recording is not available in this browser. Upload an audio file instead.":
    "এই ব্রাউজারে রেকর্ডিং করা যায় না। অডিও ফাইল আপলোড করুন।",
  "Stop recording":
    "রেকর্ডিং থামান",
  "Waiting for microphone…":
    "মাইক্রোফোনের অপেক্ষায়…",
  "Record with microphone":
    "মাইক্রোফোনে রেকর্ড করুন",
  "Recording":
    "রেকর্ড হচ্ছে",
  "Sharing did not work. Use Copy source instead.":
    "শেয়ার করা যায়নি। এর বদলে উৎস কপি করুন।",
  "Share":
    "শেয়ার করুন",
  "You can also paste a screenshot with Ctrl+V or ⌘V.":
    "Ctrl+V বা ⌘V চেপে স্ক্রিনশট পেস্টও করতে পারেন।",
  "Transcription is not available":
    "ট্রান্সক্রিপশন পাওয়া যাচ্ছে না",
  "This deployment has no audio transcription. Paste the text, or upload a PDF or image instead.":
    "এই সংস্করণে অডিও ট্রান্সক্রিপশন নেই। টেক্সট পেস্ট করুন, অথবা PDF বা ছবি আপলোড করুন।",
  "Microphone recordings stay in your browser until you choose to transcribe them. The microphone is released when you press Stop.":
    "মাইক্রোফোনের রেকর্ডিং আপনি ট্রান্সক্রাইব করতে না চাওয়া পর্যন্ত আপনার ব্রাউজারেই থাকে। Stop চাপলেই মাইক্রোফোন ছেড়ে দেওয়া হয়।",
  "A local notebook, not accounting software.":
    "এটি একটি লোকাল খাতা, অ্যাকাউন্টিং সফটওয়্যার নয়।",
  "AI image description":
    "AI ছবির বর্ণনা",
  "AI image description is not configured on this deployment. Text extraction and the other views are still available.":
    "এই ডিপ্লয়মেন্টে AI ছবির বর্ণনা কনফিগার করা নেই। টেক্সট এক্সট্র্যাকশন ও অন্য ভিউগুলো এখনো ব্যবহার করা যাবে।",
  "Add the amount in taka before saving.":
    "সেভ করার আগে টাকার পরিমাণ যোগ করুন।",
  "Add the item name before saving.":
    "সেভ করার আগে পণ্যের নাম যোগ করুন।",
  "All ledger entries deleted from this browser.":
    "এই ব্রাউজার থেকে খাতার সব এন্ট্রি মুছে ফেলা হয়েছে।",
  "Amount in taka":
    "টাকায় পরিমাণ",
  "Audio is sent to Groq for transcription and is not stored by Shobai. Groq's terms apply. On-device English transcription needs no consent.":
    "ট্রান্সক্রিপশনের জন্য অডিও Groq-এ পাঠানো হয় এবং Shobai এটি সংরক্ষণ করে না। Groq-এর শর্ত প্রযোজ্য। ডিভাইসেই ইংরেজি ট্রান্সক্রিপশনে সম্মতির প্রয়োজন নেই।",
  "AI-Generated Demo · AI can make mistakes — verify sign on Ishaara.ai":
    "AI দ্বারা তৈরি ডেমো · AI ভুল করতে পারে — Ishaara.ai-এ আসল ইশারা যাচাই করুন",
  "Audio is sent to Groq for transcription and is not stored by Shobai. Groq's terms apply. Without consent, type the command instead.":
    "ট্রান্সক্রিপশনের জন্য অডিও Groq-এ পাঠানো হয় এবং Shobai এটি সংরক্ষণ করে না। Groq-এর শর্ত প্রযোজ্য। সম্মতি না দিলে কমান্ডটি টাইপ করুন।",
  "Bangla Sign Language video for {phrase}":
    "{phrase}-এর বাংলা ইশারা ভাষার ভিডিও",
  "Bangla transcription needs a configured Groq key. Live captions may work in Chrome if bn-BD is supported.":
    "বাংলা ট্রান্সক্রিপশনের জন্য Groq কী কনফিগার করা থাকতে হবে। Chrome-এ bn-BD সমর্থিত হলে লাইভ ক্যাপশন কাজ করতে পারে।",
  "Bangla voice input needs a configured Groq key in this build. Type the command below instead.":
    "এই বিল্ডে বাংলা ভয়েস ইনপুটের জন্য Groq কী কনফিগার করা থাকতে হবে। এর বদলে নিচে কমান্ডটি টাইপ করুন।",
  "BdSL clip not included in this build.":
    "এই বিল্ডে BdSL ক্লিপ অন্তর্ভুক্ত নেই।",
  "BdSL clip pending review; showing pictogram.":
    "BdSL ক্লিপ পর্যালোচনার অপেক্ষায়; পিক্টোগ্রাম দেখানো হচ্ছে।",
  "BdSL clip reviewed.":
    "BdSL ক্লিপ পর্যালোচনা করা হয়েছে।",
  "BdSL video could not load. Showing pictogram instead.":
    "BdSL ভিডিও লোড করা যায়নি। এর বদলে পিক্টোগ্রাম দেখানো হচ্ছে।",
  "Browser storage is unavailable, so this entry is only in the current tab.":
    "ব্রাউজার স্টোরেজ পাওয়া যাচ্ছে না, তাই এই এন্ট্রি শুধু বর্তমান ট্যাবে আছে।",
  "Caption transcript copied.":
    "ক্যাপশনের ট্রান্সক্রিপ্ট কপি হয়েছে।",
  "Captions are produced by the browser's speech service and may use a network connection. Accuracy varies with accent, noise, and language support. Nothing is stored by Shobai. Captions are not a sign-language translation.":
    "ক্যাপশন ব্রাউজারের স্পিচ সার্ভিস তৈরি করে এবং নেটওয়ার্ক সংযোগ ব্যবহার করতে পারে। উচ্চারণ, শব্দ ও ভাষা-সমর্থনভেদে নির্ভুলতা বদলায়। Shobai কিছুই সংরক্ষণ করে না। ক্যাপশন সাইন-ল্যাঙ্গুয়েজ অনুবাদ নয়।",
  "Captions stopped":
    "ক্যাপশন বন্ধ হয়েছে",
  "Category":
    "বিভাগ",
  "Check before saving":
    "সেভ করার আগে যাচাই করুন",
  "Check the command":
    "কমান্ডটি যাচাই করুন",
  "Checking transcription availability":
    "ট্রান্সক্রিপশন সুবিধা যাচাই করা হচ্ছে",
  "Checking transcription availability. Please wait a moment.":
    "ট্রান্সক্রিপশন সুবিধা আছে কি না দেখা হচ্ছে। অনুগ্রহ করে একটু অপেক্ষা করুন।",
  "Checking whether AI image description is available…":
    "AI ছবির বর্ণনা পাওয়া যায় কি না দেখা হচ্ছে…",
  "Checking whether this browser supports live captions…":
    "এই ব্রাউজার লাইভ ক্যাপশন সমর্থন করে কি না দেখা হচ্ছে…",
  "Clear":
    "মুছুন",
  "Clear ledger":
    "খাতা মুছুন",
  "Clear transcript":
    "ট্রান্সক্রিপ্ট মুছুন",
  "Command":
    "কমান্ড",
  "Consent to send audio to Groq":
    "Groq-এ অডিও পাঠাতে সম্মতি",
  "Copy transcript":
    "ট্রান্সক্রিপ্ট কপি করুন",
  "Could not access the clipboard. Select the transcript instead.":
    "ক্লিপবোর্ড ব্যবহার করা যায়নি। এর বদলে ট্রান্সক্রিপ্ট নির্বাচন করুন।",
  "Custom card added and saved in this browser.":
    "কাস্টম কার্ড যোগ করা হয়েছে এবং এই ব্রাউজারে সেভ করা হয়েছে।",
  "Custom card added for this session. Browser storage is unavailable, so it will not be saved.":
    "এই সেশনের জন্য কাস্টম কার্ড যোগ করা হয়েছে। ব্রাউজার স্টোরেজ নেই, তাই এটি সেভ হবে না।",
  "Custom card deleted for this session. Browser storage is unavailable, so other saved cards could not be updated.":
    "এই সেশনের জন্য কাস্টম কার্ড মুছে ফেলা হয়েছে। ব্রাউজার স্টোরেজ না থাকায় অন্য সেভ করা কার্ড আপডেট করা যায়নি।",
  "Custom card deleted from this browser.":
    "এই ব্রাউজার থেকে কাস্টম কার্ড মুছে ফেলা হয়েছে।",
  "Deaf and hard-of-hearing support":
    "বধির ও কম শোনার সহায়তা",
  "Delete entry for {item}":
    "{item}-এর এন্ট্রি মুছুন",
  "Enter card text under {count} characters.":
    "{count} অক্ষরের মধ্যে কার্ডের লেখা দিন।",
  "Finished reading the card.":
    "কার্ড পড়া শেষ হয়েছে।",
  "Ishaara.ai dictionary (external)":
    "Ishaara.ai অভিধান (বাইরের সাইট)",
  "Look up {phrase} on Ishaara.ai (external site)":
    "Ishaara.ai-তে {phrase} দেখুন (বাইরের সাইট)",
  "Offline — showing pictogram.":
    "অফলাইন — পিক্টোগ্রাম দেখানো হচ্ছে।",
  "Reading card aloud: {text}":
    "কার্ড পড়ে শোনানো হচ্ছে: {text}",
  "Reviewed by {reviewer} · Licence: {license}":
    "পর্যালোচক: {reviewer} · লাইসেন্স: {license}",
  "Reviewed by {reviewer} · Source: YouTube ({channel}) · Online stream":
    "পর্যালোচক: {reviewer} · উৎস: YouTube ({channel}) · অনলাইন স্ট্রিম",
  "Sign captions":
    "ইশারার ক্যাপশন",
  "Sign description: {text}":
    "ইশারার বিবরণ: {text}",
  "Speech playback failed. The card text is still available.":
    "স্পিচ প্লেব্যাক ব্যর্থ হয়েছে। কার্ডের লেখা এখনো দেখা যাচ্ছে।",
  "You can save up to {count} custom cards in this browser.":
    "এই ব্রাউজারে সর্বোচ্চ {count}টি কাস্টম কার্ড সেভ করা যাবে।",
  "Delete every entry from this browser? This cannot be undone.":
    "এই ব্রাউজার থেকে সব এন্ট্রি মুছবেন? এটি ফেরানো যাবে না।",
  "Describe this image with AI":
    "AI দিয়ে এই ছবির বর্ণনা নিন",
  "Describing image…":
    "ছবির বর্ণনা তৈরি হচ্ছে…",
  "Download transcript":
    "ট্রান্সক্রিপ্ট ডাউনলোড করুন",
  "Entry deleted from this browser.":
    "এই ব্রাউজার থেকে এন্ট্রি মুছে ফেলা হয়েছে।",
  "Equations":
    "সমীকরণ",
  "Example: “দুই কেজি চাল একশো বিশ টাকা বিক্রি করলাম” (sold 2 kg of rice for 120 taka). Numbers can be Bangla digits or words.":
    "উদাহরণ: “দুই কেজি চাল একশো বিশ টাকা বিক্রি করলাম”। সংখ্যা বাংলা অঙ্ক বা কথায় লেখা যাবে।",
  "Find a large pictogram and phrase for a common need, then show it or read it aloud. This is a lookup, not a sign-language translator.":
    "সাধারণ প্রয়োজনের জন্য বড় পিক্টোগ্রাম ও বাক্য খুঁজুন, তারপর দেখান বা জোরে পড়ুন। এটি একটি লুকআপ, সাইন-ল্যাঙ্গুয়েজ অনুবাদক নয়।",
  "Find a phrase":
    "বাক্য খুঁজুন",
  "Finished reading the phrase.":
    "বাক্যটি পড়া শেষ হয়েছে।",
  "High confidence":
    "উচ্চ আস্থা",
  "Image description (AI-generated)":
    "ছবির বর্ণনা (AI-তৈরি)",
  "Image descriptions (AI-generated)":
    "ছবির বর্ণনাসমূহ (AI-তৈরি)",
  "Image description did not complete":
    "ছবির বর্ণনা সম্পূর্ণ হয়নি",
  "Item":
    "পণ্য",
  "Keep":
    "রাখুন",
  "Layout and relationships":
    "বিন্যাস ও সম্পর্ক",
  "Live captions":
    "লাইভ ক্যাপশন",
  "Live recognition could not start. Try again or record instead.":
    "লাইভ রিকগনিশন শুরু করা যায়নি। আবার চেষ্টা করুন বা রেকর্ড করুন।",
  "Live recognition needs a network connection in this browser.":
    "এই ব্রাউজারে লাইভ রিকগনিশনের জন্য নেটওয়ার্ক সংযোগ দরকার।",
  "Live recognition stopped because of a browser error.":
    "ব্রাউজারের ত্রুটির কারণে লাইভ রিকগনিশন বন্ধ হয়েছে।",
  "Local ledger":
    "লোকাল খাতা",
  "Low confidence":
    "কম আস্থা",
  "Microphone permission was blocked. Allow microphone access and try again.":
    "মাইক্রোফোনের অনুমতি বন্ধ আছে। অনুমতি দিন এবং আবার চেষ্টা করুন।",
  "Near-live captions":
    "প্রায়-লাইভ ক্যাপশন",
  "Near-live, not certified real-time.":
    "প্রায়-লাইভ, প্রত্যয়িত রিয়েল-টাইম নয়।",
  "Net":
    "নিট",
  "No Bangla voice is installed in this browser.":
    "এই ব্রাউজারে কোনো বাংলা ভয়েস ইনস্টল নেই।",
  "No Bangla voice is installed on this device, so the entry was saved without read-back.":
    "এই ডিভাইসে বাংলা ভয়েস নেই, তাই এন্ট্রি পড়ে শোনানো ছাড়াই সেভ হয়েছে।",
  "No English voice is installed on this device, so the entry was saved without read-back.":
    "এই ডিভাইসে ইংরেজি ভয়েস নেই, তাই এন্ট্রি পড়ে শোনানো ছাড়াই সেভ হয়েছে।",
  "The amount came from a number without a currency word. Check it.":
    "টাকার শব্দ ছাড়া একটি সংখ্যা থেকে পরিমাণটি নেওয়া হয়েছে। এটি যাচাই করুন।",
  "The unit for this quantity is missing.":
    "এই পরিমাণের একক দেওয়া হয়নি।",
  "The command did not say whether this is a sale, purchase, stock check, or price.":
    "কমান্ডে বলা হয়নি এটি বিক্রি, কেনা, স্টক যাচাই, নাকি দাম যাচাই।",
  "Choose a unit before saving.":
    "সেভ করার আগে একটি একক বেছে নিন।",
  "No English voice is installed in this browser.":
    "এই ব্রাউজারে কোনো ইংরেজি ভয়েস ইনস্টল নেই।",
  "No amount":
    "পরিমাণ নেই",
  "No captions yet. Choose Start captions and begin speaking.":
    "এখনো ক্যাপশন নেই। Start captions চাপুন এবং বলা শুরু করুন।",
  "No entries yet. Say or type a sale or purchase.":
    "এখনো কোনো এন্ট্রি নেই। একটি বিক্রি বা কেনা বলুন বা টাইপ করুন।",
  "No phrase matches that search.":
    "এই খোঁজে কোনো বাক্য মেলেনি।",
  "Pictograms, not sign language.":
    "পিক্টোগ্রাম, সাইন ল্যাঙ্গুয়েজ নয়।",
  "Purchase":
    "কেনা",
  "Purchases":
    "কেনাকাটা",
  "Quantity":
    "পরিমাণ",
  "Read command":
    "কমান্ড পড়ুন",
  "Read this phrase aloud":
    "এই বাক্যটি জোরে পড়ুন",
  "Read-back started.":
    "পড়ে শোনানো শুরু হয়েছে।",
  "Reading the phrase aloud.":
    "বাক্যটি জোরে পড়া হচ্ছে।",
  "Record and transcribe":
    "রেকর্ড করে ট্রান্সক্রাইব করুন",
  "Record or choose audio first.":
    "আগে অডিও রেকর্ড করুন বা বেছে নিন।",
  "Sale":
    "বিক্রি",
  "Sales":
    "বিক্রি",
  "Sales and purchases are stored only in this browser. They are not sent to Shobai, are not a tax record, and can be lost if browser data is cleared. Always check the amount before saving.":
    "বিক্রি ও কেনাকাটা শুধু এই ব্রাউজারে সংরক্ষিত হয়। Shobai-তে পাঠানো হয় না, এটি কর রেকর্ড নয়, এবং ব্রাউজার ডেটা মুছলে হারিয়ে যেতে পারে। সেভ করার আগে টাকার পরিমাণ যাচাই করুন।",
  "Save to ledger":
    "খাতায় সেভ করুন",
  "Saved {intent} of {item} for {amount}.":
    "{item}-এর {intent} {amount} সেভ হয়েছে।",
  "Say a sale or purchase in everyday Bangla or English, check the parsed fields, and save it to a ledger that never leaves this browser. No typing-heavy menu is required.":
    "সাধারণ বাংলা বা ইংরেজিতে একটি বিক্রি বা কেনা বলুন, পার্স করা ঘরগুলো যাচাই করুন, এবং এমন খাতায় সেভ করুন যা এই ব্রাউজার ছাড়ে না। টাইপবহুল মেনু লাগবে না।",
  "Search Bangla or English":
    "বাংলা বা ইংরেজিতে খুঁজুন",
  "Send this image to the configured vision model to get a structured description for the Audio-first and Cards views. The extracted text is not replaced.":
    "Audio-first ও Cards ভিউয়ের জন্য কাঠামোবদ্ধ বর্ণনা পেতে এই ছবিটি কনফিগার করা ভিশন মডেলে পাঠান। এক্সট্র্যাক্ট করা টেক্সট প্রতিস্থাপিত হয় না।",
  "Server transcription is not configured. English can use on-device transcription; Bangla voice input needs a Groq key.":
    "সার্ভার ট্রান্সক্রিপশন কনফিগার করা নেই। ইংরেজি ডিভাইসেই ট্রান্সক্রাইব করা যায়; বাংলা ভয়েস ইনপুটের জন্য Groq কী দরকার।",
  "Show spoken Bangla or English as large on-screen text while someone talks. Live recognition depends on this browser; recording and transcription is the fallback.":
    "কেউ কথা বললে বলা বাংলা বা ইংরেজি বড় লেখায় দেখান। লাইভ রিকগনিশন এই ব্রাউজারের ওপর নির্ভরশীল; রেকর্ড করে ট্রান্সক্রিপশনই বিকল্প।",
  "Sign and pictogram lookup":
    "সাইন ও পিক্টোগ্রাম লুকআপ",
  "Some fields are missing":
    "কিছু ঘর এখনো খালি",
  "Speak or type an entry":
    "এন্ট্রি বলুন বা টাইপ করুন",
  "Speech playback failed. The phrase is still shown.":
    "স্পিচ চালানো যায়নি। বাক্যটি এখনো দেখানো হচ্ছে।",
  "Spoken language":
    "কথার ভাষা",
  "Start captions":
    "ক্যাপশন শুরু করুন",
  "Start captions, then speak near the microphone. Text appears as the browser recognises it; final phrases are kept.":
    "ক্যাপশন শুরু করুন, তারপর মাইক্রোফোনের কাছে কথা বলুন। ব্রাউজার যা চিনতে পারে তা লেখা হিসেবে আসে; সম্পূর্ণ বাক্য ধরে রাখা হয়।",
  "Stop":
    "থামুন",
  "Stored in this browser only. Nothing here is uploaded.":
    "শুধু এই ব্রাউজারে সংরক্ষিত। এখান থেকে কিছুই আপলোড হয় না।",
  "Summary":
    "সারসংক্ষেপ",
  "The image could not be described. The extracted text is still available.":
    "ছবিটির বর্ণনা তৈরি করা যায়নি। এক্সট্র্যাক্ট করা টেক্সট এখনো পাওয়া যাচ্ছে।",
  "The image description request could not reach the server. Try again.":
    "ছবির বর্ণনার অনুরোধ সার্ভারে পৌঁছায়নি। আবার চেষ্টা করুন।",
  "The image is being described. This can take a few seconds.":
    "ছবির বর্ণনা তৈরি হচ্ছে। কয়েক সেকেন্ড লাগতে পারে।",
  "These cards show a picture and a short phrase for quick communication. They are not Bangla Sign Language signs, not a sign-language translation, and not a substitute for a qualified interpreter. Sign clips are not bundled because they need review and a licence.":
    "এই কার্ডগুলো দ্রুত যোগাযোগের জন্য একটি ছবি ও ছোট বাক্য দেখায়। এগুলো বাংলা সাইন ল্যাঙ্গুয়েজ নয়, সাইন-ল্যাঙ্গুয়েজ অনুবাদ নয়, এবং যোগ্য দোভাষীর বিকল্প নয়। সাইন ক্লিপ পর্যালোচনা ও লাইসেন্স প্রয়োজন হওয়ায় অন্তর্ভুক্ত করা হয়নি।",
  "This browser does not provide live speech recognition.":
    "এই ব্রাউজার লাইভ স্পিচ রিকগনিশন দেয় না।",
  "This browser does not support live recognition for the chosen language. Try English, or record and transcribe instead.":
    "এই ব্রাউজার নির্বাচিত ভাষার লাইভ রিকগনিশন সমর্থন করে না। ইংরেজি চেষ্টা করুন, বা রেকর্ড করে ট্রান্সক্রাইব করুন।",
  "This browser has no Web Speech recognition. You can still record a phrase below and transcribe it after recording.":
    "এই ব্রাউজারে Web Speech রিকগনিশন নেই। নিচে একটি বাক্য রেকর্ড করে পরে ট্রান্সক্রাইব করতে পারেন।",
  "This browser has no speech synthesis, so the entry was saved silently.":
    "এই ব্রাউজারে স্পিচ সিন্থেসিস নেই, তাই এন্ট্রি নিঃশব্দে সেভ হয়েছে।",
  "This browser has no speech synthesis.":
    "এই ব্রাউজারে স্পিচ সিন্থেসিস নেই।",
  "This browser has no speech synthesis. Show the pictogram instead.":
    "এই ব্রাউজারে স্পিচ সিন্থেসিস নেই। এর বদলে পিক্টোগ্রামটি দেখান।",
  "Related tools":
    "সম্পর্কিত টুল",
  "Available on their own pages":
    "নিজস্ব পাতায় পাওয়া যায়",
  "AI image description is opt-in in the reader after a PNG/JPEG upload. Near-live captions and the voice ledger have their own pages. These are not preferences and have no toggle here.":
    "PNG/JPEG আপলোডের পর রিডারে AI ছবির বর্ণনা ঐচ্ছিকভাবে নেওয়া যায়। প্রায়-লাইভ ক্যাপশন ও ভয়েস খাতার নিজস্ব পাতা আছে। এগুলো পছন্দ নয়, এখানে কোনো টগল নেই।",
  "Open the reader":
    "রিডার খুলুন",
  "Open captions":
    "ক্যাপশন খুলুন",
  "This description was generated by an AI model from the uploaded image. It is not source text. Check it against the image before relying on it.":
    "এই বর্ণনা আপলোড করা ছবি থেকে একটি AI মডেল তৈরি করেছে। এটি উৎস টেক্সট নয়। নির্ভর করার আগে ছবির সাথে মিলিয়ে দেখুন।",
  "This is a stock or price check, not a transaction, so it is not saved to the ledger.":
    "এটি স্টক বা দাম যাচাই, কোনো লেনদেন নয়, তাই খাতায় সেভ করা হয় না।",
  "Tick the consent box before sending audio to Groq.":
    "Groq-এ অডিও পাঠানোর আগে সম্মতির ঘরে টিক দিন।",
  "Tick the consent box to enable server transcription.":
    "সার্ভার ট্রান্সক্রিপশন চালু করতে সম্মতির ঘরে টিক দিন।",
  "Transcribe recording":
    "রেকর্ডিং ট্রান্সক্রাইব করুন",
  "Transcript ready. Check the fields before saving.":
    "ট্রান্সক্রিপ্ট প্রস্তুত। সেভ করার আগে ঘরগুলো যাচাই করুন।",
  "Transcription failed. Try again or type the text.":
    "ট্রান্সক্রিপশন ব্যর্থ হয়েছে। আবার চেষ্টা করুন বা লেখাটি টাইপ করুন।",
  "Type or say a command first.":
    "আগে একটি কমান্ড বলুন বা টাইপ করুন।",
  "Unit":
    "একক",
  "Use this when live captions are unavailable. Recording stops before transcription; audio is sent only when you choose Transcribe and consent.":
    "লাইভ ক্যাপশন না পাওয়া গেলে এটি ব্যবহার করুন। ট্রান্সক্রিপশনের আগে রেকর্ডিং থামে; Transcribe চেপে সম্মতি দিলেই অডিও পাঠানো হয়।",
  "Visible labels":
    "দৃশ্যমান লেবেল",
  "Visual phrase lookup":
    "দৃশ্যমান বাক্য লুকআপ",
  "Voice input did not complete":
    "ভয়েস ইনপুট সম্পূর্ণ হয়নি",
  "Voice input failed. Type the command below instead.":
    "ভয়েস ইনপুট ব্যর্থ হয়েছে। এর বদলে নিচে কমান্ডটি টাইপ করুন।",
  "Voice ledger":
    "ভয়েস খাতা",
  "Voice-first business notebook":
    "ভয়েস-প্রথম ব্যবসার খাতা",
  "What happened?":
    "কী ঘটেছে?",
  "What the model could not read":
    "মডেল যা পড়তে পারেনি",
  "Choose one":
    "একটি বেছে নিন",
  "Stock check":
    "স্টক যাচাই",
  "Price check":
    "দাম যাচাই",
  "No unit":
    "কোনো একক নেই",
  "purchase":
    "কেনা",
  "sale":
    "বিক্রি",
  "{count} entries":
    "{count}টি এন্ট্রি",
  "{count} phrases shown.":
    "{count}টি বাক্য দেখানো হচ্ছে।",
  "দুই কেজি চাল একশো বিশ টাকা বিক্রি করলাম":
    "দুই কেজি চাল একশো বিশ টাকা বিক্রি করলাম",
  "No account. Documents, images, and audio are processed in memory and not stored.":
    "কোনো অ্যাকাউন্ট নেই। নথি, ছবি ও অডিও মেমরিতে প্রক্রিয়া হয় এবং সংরক্ষণ করা হয় না।",
  "Preferences, communication cards, and the voice ledger stay in your browser.":
    "পছন্দসমূহ, যোগাযোগ কার্ড ও ভয়েস খাতা আপনার ব্রাউজারেই থাকে।",
  "AI, image description, server speech, and server transcription only run if you turn them on.":
    "AI, ছবির বর্ণনা, সার্ভার স্পিচ ও সার্ভার ট্রান্সক্রিপশন আপনি চালু না করলে চলে না।",
  "You choose the content: pasted text, a PDF, a PNG/JPEG image, or recorded audio. The server also receives ordinary request metadata needed to respond, such as a request ID, content type, size, and a client address or forwarded address for rate limiting.":
    "আপনি বিষয়বস্তু বেছে নেন: পেস্ট করা লেখা, PDF, PNG/JPEG ছবি বা রেকর্ড করা অডিও। উত্তর দেওয়ার জন্য প্রয়োজনীয় সাধারণ অনুরোধ-তথ্যও সার্ভার পায়, যেমন অনুরোধ আইডি, কনটেন্ট টাইপ, আকার, এবং রেট লিমিটের জন্য ক্লায়েন্ট ঠিকানা বা ফরওয়ার্ড করা ঠিকানা।",
  "They use local storage and are not sent to Shobai. Clearing site data removes them. Communication cards are user-created, and voice-ledger entries are saved only after you confirm them; Shobai does not save either on the server.":
    "এগুলো লোকাল স্টোরেজে থাকে এবং Shobai-তে পাঠানো হয় না। সাইট ডেটা মুছলে এগুলোও মুছে যায়। যোগাযোগ কার্ড ব্যবহারকারী তৈরি করেন এবং ভয়েস খাতার এন্ট্রি আপনি নিশ্চিত করার পরেই সেভ হয়; Shobai কোনোটিই সার্ভারে সংরক্ষণ করে না।",
  "AI image description.":
    "AI ছবির বর্ণনা।",
  "If you press Describe this image with AI and the server has a vision model configured, that one image is sent to the provider. The extracted text and other files are not sent. The provider may retain or process the image under its own terms. The app does not store the image or the description.":
    "আপনি ‘AI দিয়ে এই ছবির বর্ণনা নিন’ চাপলে এবং সার্ভারে ভিশন মডেল কনফিগার থাকলে শুধু ওই ছবিটি প্রদানকারীর কাছে পাঠানো হয়। এক্সট্র্যাক্ট করা টেক্সট বা অন্য ফাইল পাঠানো হয় না। প্রদানকারী নিজের শর্তে ছবিটি সংরক্ষণ বা প্রক্রিয়া করতে পারে। অ্যাপ ছবি বা বর্ণনা সংরক্ষণ করে না।",
  "Live captions.":
    "লাইভ ক্যাপশন।",
  "Live captions use your browser's speech-recognition service. Depending on the browser, microphone audio may be sent to the browser vendor. Shobai does not receive or store that audio or the caption text.":
    "লাইভ ক্যাপশন আপনার ব্রাউজারের স্পিচ-রিকগনিশন সেবা ব্যবহার করে। ব্রাউজারভেদে মাইক্রোফোনের অডিও ব্রাউজার প্রস্তুতকারকের কাছে যেতে পারে। Shobai ওই অডিও বা ক্যাপশনের লেখা পায় না বা সংরক্ষণ করে না।",
  "The current public build may have no AI, vision, or server-speech provider configured. Check the status text in the reader, captions, or voice pages before using those options.":
    "বর্তমান পাবলিক বিল্ডে AI, ভিশন বা সার্ভার-স্পিচ প্রদানকারী কনফিগার না-ও থাকতে পারে। এসব সুবিধা ব্যবহারের আগে রিডার, ক্যাপশন বা ভয়েস পাতার স্ট্যাটাস দেখুন।",
  "You can avoid optional AI, image description, and server speech by leaving those controls off. You can clear browser-stored preferences, custom communication cards, and voice-ledger entries through your browser's site-data controls. Because the app does not keep documents, there is no stored document to delete after a request finishes.":
    "AI, ছবির বর্ণনা ও সার্ভার স্পিচ বন্ধ রেখে আপনি ঐচ্ছিক সুবিধাগুলো এড়াতে পারেন। ব্রাউজারের সাইট-ডেটা নিয়ন্ত্রণে পছন্দসমূহ, নিজের তৈরি যোগাযোগ কার্ড ও ভয়েস খাতার এন্ট্রি মুছে ফেলতে পারেন। অ্যাপ নথি সংরক্ষণ না করায় অনুরোধ শেষ হলে মুছে ফেলার মতো কোনো সংরক্ষিত নথি থাকে না।",
};

export function translateUi(language: UiLanguage, text: string): string {
  if (language !== "bn") return text;
  return BN_STRINGS[text] ?? text;
}

export type UiMessages = {
  skipToMain: string;
  brandTagline: string;
  nav: {
    reader: string;
    voice: string;
    captions: string;
    signs: string;
    communication: string;
    preferences: string;
    privacy: string;
    languageToggleLabel: string;
    switchToBn: string;
    switchToEn: string;
  };
  footer: {
    principle: string;
    note: string;
    privacyLink: string;
  };
  home: {
    eyebrow: string;
    title: string;
    lede: string;
    logoAlt: string;
    statusTitle: string;
    statusBody: string;
    ctaPrimary: string;
    ctaCommunication: string;
    ctaSettings: string;
    ctaVoice: string;
    ctaCaptions: string;
    ctaSigns: string;
    workflowTitle: string;
    workflowSteps: Array<{ step: string; title: string; detail: string }>;
    formatsTitle: string;
    formatsList: Array<{ label: string; detail: string }>;
    pillars: Array<{ title: string; body: string; decorative?: boolean }>;
  };
};

export const UI_MESSAGES: Record<UiLanguage, UiMessages> = {
  en: {
    skipToMain: "Skip to main content",
    brandTagline: "One world. Different ways to access it.",
    nav: {
      reader: "Reader",
      voice: "Voice ledger",
      captions: "Captions",
      signs: "Sign lookup",
      communication: "Communication",
      preferences: "Preferences",
      privacy: "Privacy",
      languageToggleLabel: "Interface language",
      switchToBn: "বাংলা",
      switchToEn: "EN",
    },
    footer: {
      principle: "Shobai adapts information to people—not the other way around.",
      note: "No accounts. Reader content is processed in memory and is not stored.",
      privacyLink: "Read the privacy notice",
    },
    home: {
      eyebrow: "Accessibility, shaped around you",
      title: "One world. Different ways to access it.",
      logoAlt:
        "Shobai logo: an open book with a sound wave, three people, and the words Shobai and সবাই.",
      lede: "Shobai (সবাই) turns supported text, PDFs, images, and recorded speech into alternative presentations chosen by you—while keeping the original source visible and never hiding limits.",
      statusTitle: "Source-first reader, voice ledger, near-live captions, and local cards are ready",
      statusBody:
        "Paste text, upload a text-layer or scanned PDF (up to 10 OCR'd pages), use a PNG/JPEG image, or record speech. Inspect Source, Reading, Cards, and Audio-first views; describe an uploaded image with AI when a vision model is configured; keep a local voice ledger; try near-live browser captions; or open the pictogram lookup. AI adaptation, image description, server speech, and server transcription are optional and off unless this deployment configures them. Captions and pictograms are not sign-language translation.",
      ctaPrimary: "Extract source text",
      ctaCommunication: "Open communication cards",
      ctaSettings: "Choose preferences",
      ctaVoice: "Open voice ledger",
      ctaCaptions: "Try near-live captions",
      ctaSigns: "Open pictogram lookup",
      workflowTitle: "How Shobai works",
      workflowSteps: [
        {
          step: "1",
          title: "Provide your content",
          detail: "Paste Bangla or English text, or upload a supported PDF or image.",
        },
        {
          step: "2",
          title: "Keep the source anchored",
          detail: "Every section retains page, text, or image references and clear warnings.",
        },
        {
          step: "3",
          title: "Read, hear, or study your way",
          detail: "Switch between Source, Reading, Cards, and Audio-first without re-uploading.",
        },
      ],
      formatsTitle: "Supported inputs",
      formatsList: [
        { label: "Text", detail: "Up to 60,000 characters" },
        { label: "PDF", detail: "Text-layer & scanned (10 MB, 50 pages)" },
        { label: "Images", detail: "PNG & JPEG with Bangla/English OCR" },
        { label: "Audio", detail: "Upload or record, up to 10 minutes" },
      ],
      pillars: [
        {
          title: "Keep the source visible",
          body: "Extracted text stays separate from any generated adaptation. Page and section references are retained where the format allows.",
        },
        {
          title: "Report the limits",
          body: "Empty PDF pages, low-confidence image OCR, language mismatches, and size limits are stated instead of hidden.",
        },
        {
          title: "Show what is missing",
          body: "AI image descriptions, server speech, Bangla voice input, and near-live captions depend on configuration and the browser; each surface says when it is unavailable. The pictogram board is not Bangla Sign Language, and nothing here claims WCAG conformance or sign-language translation.",
          decorative: true,
        },
      ],
    },
  },
  bn: {
    skipToMain: "মূল বিষয়বস্তুতে যান",
    brandTagline: "একই পৃথিবী। প্রবেশের ভিন্ন ভিন্ন পথ।",
    nav: {
      reader: "রিডার",
      voice: "ভয়েস খাতা",
      captions: "ক্যাপশন",
      signs: "সাইন লুকআপ",
      communication: "যোগাযোগ কার্ড",
      preferences: "পছন্দসমূহ",
      privacy: "গোপনীয়তা",
      languageToggleLabel: "ইন্টারফেসের ভাষা",
      switchToBn: "বাংলা",
      switchToEn: "EN",
    },
    footer: {
      principle: "সবাই তথ্যকে মানুষের উপযোগী করে—মানুষকে তথ্যের সাথে মানিয়ে নিতে বাধ্য করে না।",
      note: "কোনো অ্যাকাউন্ট নেই। রিডারের তথ্য শুধু মেমোরিতে প্রক্রিয়াকরণ হয় এবং সংরক্ষণ করা হয় না।",
      privacyLink: "গোপনীয়তা বিজ্ঞপ্তি পড়ুন",
    },
    home: {
      eyebrow: "আপনার প্রয়োজন অনুযায়ী প্রবেশযোগ্যতা",
      title: "একই পৃথিবী। প্রবেশের ভিন্ন ভিন্ন পথ।",
      logoAlt:
        "শোবাই লোগো: শব্দতরঙ্গসহ একটি খোলা বই, তিনজন মানুষ এবং Shobai ও সবাই লেখা।",
      lede: "সবাই (Shobai) লেখা, পিডিএফ, ছবি ও রেকর্ড করা কথাকে আপনার পছন্দের উপস্থাপনায় রূপান্তর করে—মূল উৎস স্পষ্টভাবে আলাদা রেখে এবং সীমাবদ্ধতা না লুকিয়ে।",
      statusTitle: "উৎস-প্রথম রিডার, ভয়েস খাতা, প্রায়-লাইভ ক্যাপশন ও লোকাল কার্ড প্রস্তুত",
      statusBody:
        "বাংলা বা ইংরেজি লেখা পেস্ট করুন, পিডিএফ (স্ক্যান করা সর্বোচ্চ ১০ পাতার ওসিআরসহ) বা PNG/JPEG ছবি আপলোড করুন, অথবা কথা রেকর্ড করুন। Source, Reading, Cards ও Audio-first ভিউ দেখুন; ভিশন মডেল কনফিগার থাকলে ছবির AI বর্ণনা নিন; এই ব্রাউজারেই ভয়েস খাতা রাখুন; প্রায়-লাইভ ক্যাপশন চেষ্টা করুন; অথবা পিক্টোগ্রাম লুকআপ খুলুন। AI রূপান্তর, ছবির বর্ণনা, সার্ভার স্পিচ ও সার্ভার ট্রান্সক্রিপশন ঐচ্ছিক এবং কনফিগার না করলে বন্ধ থাকে। ক্যাপশন ও পিক্টোগ্রাম সাইন-ল্যাঙ্গুয়েজ অনুবাদ নয়।",
      ctaPrimary: "উৎস টেক্সট বের করুন",
      ctaCommunication: "যোগাযোগ কার্ড খুলুন",
      ctaSettings: "পছন্দ নির্ধারণ করুন",
      ctaVoice: "ভয়েস খাতা খুলুন",
      ctaCaptions: "প্রায়-লাইভ ক্যাপশন দেখুন",
      ctaSigns: "পিক্টোগ্রাম লুকআপ খুলুন",
      workflowTitle: "সবাই যেভাবে কাজ করে",
      workflowSteps: [
        {
          step: "১",
          title: "বিষয়বস্তু দিন",
          detail: "বাংলা বা ইংরেজি লেখা পেস্ট করুন, অথবা পিডিএফ বা ছবি আপলোড করুন।",
        },
        {
          step: "২",
          title: "মূল উৎস সুরক্ষিত রাখুন",
          detail: "প্রতিটি অংশে পৃষ্ঠা, টেক্সট বা ছবির রেফারেন্স এবং সতর্কতা যুক্ত থাকে।",
        },
        {
          step: "৩",
          title: "নিজের মতো করে পড়ুন বা শুনুন",
          detail: "পুনরায় আপলোড ছাড়াই Source, Reading, Cards ও Audio-first ভিউ পরিবর্তন করুন।",
        },
      ],
      formatsTitle: "সমর্থিত ফরম্যাট",
      formatsList: [
        { label: "টেক্সট", detail: "সর্বোচ্চ ৬০,০০০ অক্ষর" },
        { label: "পিডিএফ", detail: "টেক্সট ও স্ক্যান (১০ মেগাবাইট, ৫০ পাতা)" },
        { label: "ছবি", detail: "বাংলা/ইংরেজি ওসিআরসহ PNG ও JPEG" },
        { label: "অডিও", detail: "আপলোড বা রেকর্ড, সর্বোচ্চ ১০ মিনিট" },
      ],
      pillars: [
        {
          title: "মূল উৎস আলাদা রাখুন",
          body: "উৎস থেকে পাওয়া লেখা যেকোনো AI রূপান্তর থেকে আলাদা থাকে এবং পৃষ্ঠা ও অনুচ্ছেদের সূত্র বজায় থাকে।",
        },
        {
          title: "সীমাবদ্ধতা স্পষ্টভাবে জানান",
          body: "ফাঁকা পিডিএফ পাতা, কম আত্মবিশ্বাসের ওসিআর, ভাষার অমিল এবং আকারের সীমা স্পষ্টভাবে দেখানো হয়।",
        },
        {
          title: "যা নেই তা পরিষ্কার রাখুন",
          body: "AI ছবির বর্ণনা, সার্ভার স্পিচ, বাংলা ভয়েস ইনপুট ও প্রায়-লাইভ ক্যাপশন কনফিগারেশন ও ব্রাউজারের ওপর নির্ভরশীল; কোনো সুবিধা না থাকলে সেটি স্পষ্টভাবে জানানো হয়। পিক্টোগ্রাম বোর্ড বাংলা সাইন ল্যাঙ্গুয়েজ নয়, এবং এখানে WCAG সম্মতি বা সাইন-ল্যাঙ্গুয়েজ অনুবাদের দাবি করা হয় না।",
          decorative: true,
        },
      ],
    },
  },
};
