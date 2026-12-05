export type UiLanguage = "en" | "bn";

export type UiMessages = {
  skipToMain: string;
  brandTagline: string;
  nav: {
    reader: string;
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
    statusTitle: string;
    statusBody: string;
    ctaPrimary: string;
    ctaCommunication: string;
    ctaSettings: string;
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
      lede: "Shobai (সবাই) turns supported text, PDFs, and images into alternative presentations chosen by you—while keeping the original source visible and never hiding limits.",
      statusTitle: "Extraction, adaptive views, and local cards are ready",
      statusBody:
        "Paste text, upload a text-layer or scanned PDF (up to 10 OCR'd pages), or upload a PNG/JPEG image. Inspect Source, Reading, Cards, and Audio-first views, or use local Communication cards. AI image descriptions are not implemented, and live server speech quality has not been validated.",
      ctaPrimary: "Extract source text",
      ctaCommunication: "Open communication cards",
      ctaSettings: "Choose preferences",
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
          body: "AI image descriptions are not implemented. Server speech is optional and has not been validated with a live Bangla voice here. Browser speech depends on installed device voices.",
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
      lede: "সবাই (Shobai) লেখা, পিডিএফ এবং ছবিকে আপনার পছন্দের উপস্থাপনায় রূপান্তর করে—মূল উৎস স্পষ্টভাবে আলাদা রেখে এবং সীমাবদ্ধতা না লুকিয়ে।",
      statusTitle: "টেক্সট এক্সট্র্যাকশন, বিকল্প ভিউ এবং লোকাল কার্ড প্রস্তুত",
      statusBody:
        "বাংলা বা ইংরেজি লেখা পেস্ট করুন, পিডিএফ (স্ক্যান করা সর্বোচ্চ ১০ পাতার ওসিআরসহ) বা PNG/JPEG ছবি আপলোড করুন। Source, Reading, Cards ও Audio-first ভিউ ব্যবহার করুন অথবা লোকাল যোগাযোগ কার্ড খুলুন। AI ছবির বর্ণনা এখনো যুক্ত হয়নি এবং লাইভ সার্ভার ভয়েস যাচাইকৃত নয়।",
      ctaPrimary: "উৎস টেক্সট বের করুন",
      ctaCommunication: "যোগাযোগ কার্ড খুলুন",
      ctaSettings: "পছন্দ নির্ধারণ করুন",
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
          body: "AI ছবির বর্ণনা এখনো তৈরি হয়নি। সার্ভার স্পিচ ঐচ্ছিক এবং লাইভ বাংলা কণ্ঠ এখানে পরীক্ষিত নয়। ব্রাউজার স্পিচ ডিভাইসের ভয়েসের ওপর নির্ভরশীল।",
          decorative: true,
        },
      ],
    },
  },
};
