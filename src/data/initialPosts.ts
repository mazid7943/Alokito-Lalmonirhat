import type { GalleryPost } from '../types';

export const HERO_IMAGE_URL =
  '/src/assets/images/hero_teesta_lalmonirhat_1797152744353.jpg';

export const INITIAL_POSTS: GalleryPost[] = [
  {
    id: 'post-teesta-sunset',
    title: 'তিস্তা নদীর গোধূলি বেলা ও মাঝিদের নৌকা',
    category: 'প্রকৃতি ও সংস্কৃতি',
    mediaType: 'image',
    mediaUrl: '/src/assets/images/gallery_teesta_sunset_1797152744933.jpg',
    author: 'রাশেদুল ইসলাম',
    area: 'হাতীবান্ধা',
    description:
      'পড়ন্ত বিকেলে তিস্তার শান্ত জলে সূর্যের সোনালি প্রতিফলন আর পাড়ে বাঁধা সারি সারি নৌকা—লালমনিরহাটের প্রকৃতির এক অনন্য দৃশ্য।',
    createdAt: '2026-12-10T11:30:00.000Z',
    likes: 42,
    isLiked: false,
    comments: [
      {
        id: 'cmt-1',
        author: 'তানজিনা আক্তার',
        text: 'খুবই স্নিগ্ধ একটি ছবি! তিস্তা পাড়ে বিকেল কাটানোর স্মৃতি মনে পড়ে গেল।',
        createdAt: '2026-12-10T14:15:00.000Z',
      },
      {
        id: 'cmt-2',
        author: 'মাহমুদুল হাসান',
        text: 'আলো আর নদীর রঙটা অসাধারণ এসেছে।',
        createdAt: '2026-12-11T08:40:00.000Z',
      },
    ],
  },
  {
    id: 'post-harano-masjid',
    title: 'পঞ্চগ্রামের ঐতিহাসিক মসজিদ ও সবুজ প্রাঙ্গণ',
    category: 'ছবি',
    mediaType: 'image',
    mediaUrl: '/src/assets/images/gallery_harano_masjid_1797152743705.jpg',
    author: 'ফারহানা ইয়াসমিন',
    area: 'পঞ্চগ্রাম, লালমনিরহাট সদর',
    description:
      'শতবর্ষী লাল ইটের স্থাপত্য আর চারপাশে ছায়াঘেরা আম-বটগাছ। ভোরের নরম রোদে ঐতিহ্যবাহী এই স্থাপনা যেন ইতিহাসের গল্প বলে।',
    createdAt: '2026-12-09T06:20:00.000Z',
    likes: 58,
    isLiked: false,
    comments: [
      {
        id: 'cmt-3',
        author: 'আব্দুর রহমান',
        text: 'আমাদের জেলার গর্বের ঐতিহ্য। নতুন প্রজন্মের কাছে এসব স্থাপনা তুলে ধরা খুব জরুরি।',
        createdAt: '2026-12-09T10:05:00.000Z',
      },
    ],
  },
  {
    id: 'post-tushbhandar-fair',
    title: 'তুষভান্ডারে গ্রামীণ মেলা ও মৃৎশিল্পের সমাহার',
    category: 'স্থানীয় অনুষ্ঠান',
    mediaType: 'image',
    mediaUrl: '/src/assets/images/gallery_tushbhandar_fair_1797152747099.jpg',
    author: 'সোহেল রানা',
    area: 'তুষভান্ডার, কালীগঞ্জ',
    description:
      'মাটির হাঁড়ি-পাতিল, বাঁশ-বেতের কাজ আর মানুষের প্রাণবন্ত উপস্থিতিতে মুখরিত তুষভান্ডারের ঐতিহ্যবাহী গ্রামীণ মেলা।',
    createdAt: '2026-12-08T10:45:00.000Z',
    likes: 37,
    isLiked: false,
    comments: [
      {
        id: 'cmt-4',
        author: 'নুসরাত জাহান',
        text: 'মেলায় মাটির জিনিসপত্র দেখতে খুব ভালো লাগে। চমৎকার ফ্রেম!',
        createdAt: '2026-12-08T16:20:00.000Z',
      },
    ],
  },
  {
    id: 'post-burimari-mustard',
    title: 'পাটগ্রামের কুয়াশাচ্ছন্ন সকালে হলুদ সরিষা ক্ষেত',
    category: 'প্রকৃতি ও সংস্কৃতি',
    mediaType: 'image',
    mediaUrl: '/src/assets/images/gallery_burimari_mustard_1797152747201.jpg',
    author: 'মেহেদী হাসান',
    area: 'পাটগ্রাম',
    description:
      'শীতের ভোরে দিগন্তজোড়া সরিষা ফুলের মাঠ আর মাঝ দিয়ে চলে যাওয়া মেঠোপথ। উত্তরের এই সৌন্দর্য যে কারও মন ভরিয়ে দেয়।',
    createdAt: '2026-12-07T02:15:00.000Z',
    likes: 64,
    isLiked: false,
    comments: [
      {
        id: 'cmt-5',
        author: 'অতিথি',
        text: 'শীতের সকালে পাটগ্রামের দৃশ্য আসলেই মনোরম।',
        createdAt: '2026-12-07T09:10:00.000Z',
      },
    ],
  },
  {
    id: 'post-railway-station',
    title: 'লালমনিরহাট রেলস্টেশনের শান্ত সকাল',
    category: 'ছবি',
    mediaType: 'image',
    mediaUrl: '/src/assets/images/gallery_railway_station_1797152748006.jpg',
    author: 'কামরুল আহসান',
    area: 'লালমনিরহাট সদর',
    description:
      'ব্রিটিশ আমলের লাল ইটের স্টেশন ভবন, ছায়াদানকারী শতবর্ষী গাছ আর সকালের ট্রেনের আগমন—লালমনিরহাট শহরের চিরচেনা ছবি।',
    createdAt: '2026-12-06T03:00:00.000Z',
    likes: 51,
    isLiked: false,
    comments: [],
  },
];
