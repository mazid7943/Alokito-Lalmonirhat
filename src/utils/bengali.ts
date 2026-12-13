const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

const BENGALI_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export function toBengaliNumber(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => BENGALI_DIGITS[Number(digit)] ?? digit);
}

export function formatBengaliDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'সাম্প্রতিক';
  }

  const now = Date.now();
  const diffSeconds = Math.floor((now - date.getTime()) / 1000);

  if (diffSeconds >= 0 && diffSeconds < 60) {
    return 'এইমাত্র';
  }
  if (diffSeconds >= 60 && diffSeconds < 3600) {
    const mins = Math.floor(diffSeconds / 60);
    return `${toBengaliNumber(mins)} মিনিট আগে`;
  }
  if (diffSeconds >= 3600 && diffSeconds < 86400) {
    const hours = Math.floor(diffSeconds / 3600);
    return `${toBengaliNumber(hours)} ঘণ্টা আগে`;
  }
  if (diffSeconds >= 86400 && diffSeconds < 86400 * 7) {
    const days = Math.floor(diffSeconds / 86400);
    return `${toBengaliNumber(days)} দিন আগে`;
  }

  const day = toBengaliNumber(date.getDate());
  const month = BENGALI_MONTHS[date.getMonth()];
  const year = toBengaliNumber(date.getFullYear());
  return `${day} ${month} ${year}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${toBengaliNumber(bytes)} বাইট`;
  }
  if (bytes < 1024 * 1024) {
    const kb = (bytes / 1024).toFixed(1);
    return `${toBengaliNumber(kb)} কেবি`;
  }
  const mb = (bytes / (1024 * 1024)).toFixed(1);
  return `${toBengaliNumber(mb)} এমবি`;
}

export const LALMONIRHAT_AREAS = [
  'লালমনিরহাট সদর',
  'আদিতমারী',
  'কালীগঞ্জ',
  'হাতীবান্ধা',
  'পাটগ্রাম',
  'তিস্তা ব্যারাজ',
  'তুষভান্ডার',
  'বুড়িমারী',
  'পঞ্চগ্রাম',
  'মোগলহাট',
  'বড়বাড়ী',
  'দহগ্রাম-আঙ্গরপোতা',
];
