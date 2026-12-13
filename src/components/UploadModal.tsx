import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Film,
  ImagePlus,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  ShieldCheck,
  Trash2,
  UploadCloud,
  UserPlus,
  X,
} from 'lucide-react';
import type { AuthUser, MediaType, PostCategory } from '../types';
import {
  apiForgotGetQuestion,
  apiForgotResetPassword,
  RECOVERY_QUESTIONS,
} from '../utils/api';
import { formatFileSize, LALMONIRHAT_AREAS } from '../utils/bengali';

const UPLOAD_CATEGORIES: PostCategory[] = [
  'ছবি',
  'ভিডিও',
  'স্থানীয় অনুষ্ঠান',
  'প্রকৃতি ও সংস্কৃতি',
];

export interface UploadFormPayload {
  file: File;
  title: string;
  category: PostCategory;
  area: string;
  description: string;
}

interface UploadModalProps {
  isOpen: boolean;
  user: AuthUser | null;
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (
    name: string,
    email: string,
    password: string,
    area: string,
    recoveryQuestion: string,
    recoveryAnswer: string,
  ) => Promise<void>;
  onSetupRecovery: (recoveryQuestion: string, recoveryAnswer: string) => Promise<void>;
  onLogout: () => Promise<void>;
  onUpload: (payload: UploadFormPayload) => Promise<void>;
}

export function UploadModal({
  isOpen,
  user,
  onClose,
  onLogin,
  onRegister,
  onSetupRecovery,
  onLogout,
  onUpload,
}: UploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Auth gate state
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authArea, setAuthArea] = useState('লালমনিরহাট সদর');
  const [regRecoveryQuestion, setRegRecoveryQuestion] = useState<string>(RECOVERY_QUESTIONS[0]);
  const [regRecoveryAnswer, setRegRecoveryAnswer] = useState('');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Forgot-password 2-step state
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotQuestion, setForgotQuestion] = useState('');
  const [forgotAnswer, setForgotAnswer] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');

  // Legacy logged-in user recovery setup state
  const [showRecoverySetup, setShowRecoverySetup] = useState(false);
  const [setupQuestion, setSetupQuestion] = useState<string>(RECOVERY_QUESTIONS[0]);
  const [setupAnswer, setSetupAnswer] = useState('');
  const [setupSaving, setSetupSaving] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [setupSavedMsg, setSetupSavedMsg] = useState('');

  // Upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mediaType, setMediaType] = useState<MediaType>('image');
  const [previewUrl, setPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PostCategory>('ছবি');
  const [area, setArea] = useState(user?.area || 'লালমনিরহাট সদর');
  const [description, setDescription] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploadSubmitting, setUploadSubmitting] = useState(false);

  useEffect(() => {
    if (user?.area) {
      setArea(user.area);
    }
  }, [user?.area]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!isOpen) {
    return null;
  }

  const switchAuthMode = (nextMode: 'login' | 'register' | 'forgot') => {
    setAuthMode(nextMode);
    setAuthError('');
    if (nextMode !== 'login') {
      setAuthNotice('');
    }
    if (nextMode === 'forgot') {
      setForgotStep(1);
      setForgotEmail(authEmail);
      setForgotQuestion('');
      setForgotAnswer('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
    }
  };

  const handleClearFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChosen = (file: File | null) => {
    setUploadError('');
    if (!file) {
      return;
    }

    const allowedImage = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const allowedVideo = ['video/mp4', 'video/webm', 'video/quicktime'];
    const isImage = allowedImage.includes(file.type);
    const isVideo = allowedVideo.includes(file.type);

    if (!isImage && !isVideo) {
      setUploadError(
        'শুধুমাত্র JPG, PNG, WebP, GIF ছবি অথবা MP4, WebM, MOV ভিডিও নির্বাচন করুন।',
      );
      return;
    }

    const maxBytes = 50 * 1024 * 1024;
    if (file.size > maxBytes) {
      setUploadError('ফাইলের আকার ৫০ এমবির কম হতে হবে।');
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const nextMediaType: MediaType = isVideo ? 'video' : 'image';
    setSelectedFile(file);
    setMediaType(nextMediaType);
    setPreviewUrl(URL.createObjectURL(file));

    if (nextMediaType === 'video' && category === 'ছবি') {
      setCategory('ভিডিও');
    } else if (nextMediaType === 'image' && category === 'ভিডিও') {
      setCategory('ছবি');
    }
  };

  const handleAuthSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthSubmitting(true);

    try {
      if (authMode === 'login') {
        await onLogin(authEmail.trim(), authPassword);
      } else if (authMode === 'register') {
        await onRegister(
          authName.trim(),
          authEmail.trim(),
          authPassword,
          authArea.trim() || 'লালমনিরহাট সদর',
          regRecoveryQuestion,
          regRecoveryAnswer.trim(),
        );
      }
      setAuthPassword('');
      setRegRecoveryAnswer('');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'লগইন প্রক্রিয়ায় সমস্যা হয়েছে।',
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleForgotSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);

    try {
      if (forgotStep === 1) {
        const res = await apiForgotGetQuestion(forgotEmail.trim());
        setForgotQuestion(res.recoveryQuestion);
        setForgotStep(2);
      } else {
        if (forgotNewPassword.length < 6) {
          setAuthError('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
          return;
        }
        if (forgotNewPassword !== forgotConfirmPassword) {
          setAuthError('দুটি পাসওয়ার্ড এক হয়নি। অনুগ্রহ করে আবার মিলিয়ে দেখুন।');
          return;
        }
        await apiForgotResetPassword({
          email: forgotEmail.trim(),
          recoveryAnswer: forgotAnswer.trim(),
          newPassword: forgotNewPassword,
        });
        setAuthEmail(forgotEmail.trim());
        setAuthPassword('');
        setAuthMode('login');
        setAuthNotice('পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে! এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।');
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'পাসওয়ার্ড রিসেট করতে সমস্যা হয়েছে।',
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSaveRecoverySetup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSetupError('');
    setSetupSaving(true);
    try {
      await onSetupRecovery(setupQuestion, setupAnswer.trim());
      setSetupAnswer('');
      setShowRecoverySetup(false);
      setSetupSavedMsg('নিরাপত্তা প্রশ্ন সফলভাবে সংরক্ষিত হয়েছে।');
    } catch (err) {
      setSetupError(
        err instanceof Error ? err.message : 'সংরক্ষণ করতে সমস্যা হয়েছে।',
      );
    } finally {
      setSetupSaving(false);
    }
  };

  const handleUploadSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUploadError('');

    if (!selectedFile) {
      setUploadError('প্রথমে একটি ছবি অথবা ভিডিও ফাইল সিলেক্ট করুন।');
      return;
    }
    if (!title.trim()) {
      setUploadError('ছবি বা ভিডিওটির একটি শিরোনাম লিখুন।');
      return;
    }
    if (!area.trim()) {
      setUploadError('লালমনিরহাটের এলাকার নাম উল্লেখ করুন।');
      return;
    }

    setUploadSubmitting(true);
    try {
      await onUpload({
        file: selectedFile,
        title: title.trim(),
        category,
        area: area.trim(),
        description: description.trim(),
      });
      handleClearFile();
      setTitle('');
      setCategory('ছবি');
      setDescription('');
      onClose();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'আপলোড করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।',
      );
    } finally {
      setUploadSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto ${
          user ? 'max-w-4xl' : 'max-w-md'
        }`}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="upload-modal-title"
              className="text-lg sm:text-xl font-bold text-slate-900 truncate"
            >
              {user
                ? 'নতুন ছবি বা ভিডিও আপলোড করুন'
                : authMode === 'forgot'
                  ? 'পাসওয়ার্ড পুনরুদ্ধার করুন'
                  : 'আপলোড করতে লগইন প্রয়োজন'}
            </h2>
            {user ? (
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                লগইনকৃত অ্যাকাউন্ট: <span className="font-medium text-slate-700">{user.name}</span> ·{' '}
                {user.email}
              </p>
            ) : (
              <p className="text-xs text-slate-500 mt-0.5">
                {authMode === 'forgot'
                  ? 'আপনার নিরাপত্তা প্রশ্নের উত্তর দিয়ে নতুন পাসওয়ার্ড সেট করুন'
                  : 'লগইন না করলে ছবি বা ভিডিও প্রকাশ করা যাবে না'}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>লগআউট</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body: Auth Gate OR Upload Form */}
        {!user ? (
          <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
            {authMode === 'forgot' ? (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => switchAuthMode('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:text-teal-900 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>লগইনে ফিরে যান</span>
                </button>

                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  {forgotStep === 1 ? (
                    <>
                      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700">
                        <KeyRound className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <p className="leading-relaxed">
                          আপনার নিবন্ধিত ইমেইল ঠিকানা লিখুন। এরপর নিরাপত্তা প্রশ্নের উত্তর যাচাই করে
                          নতুন পাসওয়ার্ড সেট করতে পারবেন।
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="forgot-email"
                          className="block text-sm font-semibold text-slate-800 mb-1"
                        >
                          নিবন্ধিত ইমেইল <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="forgot-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          placeholder="example@email.com"
                          maxLength={120}
                          className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200 text-sm">
                        <p className="text-xs text-teal-800 font-medium">আপনার নিরাপত্তা প্রশ্ন</p>
                        <p className="mt-1 font-semibold text-slate-900">{forgotQuestion}</p>
                      </div>

                      <div>
                        <label
                          htmlFor="forgot-answer"
                          className="block text-sm font-semibold text-slate-800 mb-1"
                        >
                          নিরাপত্তা প্রশ্নের উত্তর <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="forgot-answer"
                          type="text"
                          required
                          value={forgotAnswer}
                          onChange={(e) => setForgotAnswer(e.target.value)}
                          placeholder="অ্যাকাউন্ট তৈরির সময় দেওয়া উত্তর লিখুন"
                          maxLength={100}
                          className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="forgot-new-password"
                          className="block text-sm font-semibold text-slate-800 mb-1"
                        >
                          নতুন পাসওয়ার্ড <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="forgot-new-password"
                          type="password"
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={forgotNewPassword}
                          onChange={(e) => setForgotNewPassword(e.target.value)}
                          placeholder="কমপক্ষে ৬ অক্ষরের নতুন পাসওয়ার্ড"
                          maxLength={128}
                          className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="forgot-confirm-password"
                          className="block text-sm font-semibold text-slate-800 mb-1"
                        >
                          নতুন পাসওয়ার্ড নিশ্চিত করুন <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="forgot-confirm-password"
                          type="password"
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={forgotConfirmPassword}
                          onChange={(e) => setForgotConfirmPassword(e.target.value)}
                          placeholder="নতুন পাসওয়ার্ড আবার লিখুন"
                          maxLength={128}
                          className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                        />
                      </div>
                    </>
                  )}

                  {authError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{authError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {authSubmitting
                        ? 'যাচাই হচ্ছে...'
                        : forgotStep === 1
                          ? 'পরবর্তী ধাপ'
                          : 'নতুন পাসওয়ার্ড সেট করুন'}
                    </span>
                  </button>
                </form>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700">
                  <Lock className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="leading-relaxed">
                    আলোকিত লালমনিরহাটের গ্যালারিতে ছবি বা ভিডিও যুক্ত করতে অনুগ্রহ করে আপনার
                    অ্যাকাউন্টে লগইন করুন অথবা নতুন অ্যাকাউন্ট তৈরি করুন।
                  </p>
                </div>

                {/* Mode switcher */}
                <div role="tablist" className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'login'}
                    onClick={() => switchAuthMode('login')}
                    className={`py-2 px-3 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                      authMode === 'login'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    লগইন
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'register'}
                    onClick={() => switchAuthMode('register')}
                    className={`py-2 px-3 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                      authMode === 'register'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    নতুন অ্যাকাউন্ট
                  </button>
                </div>

                {authNotice && (
                  <div
                    role="status"
                    className="flex items-start gap-2 p-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-xs sm:text-sm"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-teal-700" aria-hidden="true" />
                    <span>{authNotice}</span>
                  </div>
                )}

                <form onSubmit={handleAuthSubmit} className="space-y-4">
                  {authMode === 'register' && (
                    <>
                      <div>
                        <label
                          htmlFor="auth-name"
                          className="block text-sm font-semibold text-slate-800 mb-1"
                        >
                          আপনার পূর্ণ নাম <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="auth-name"
                          type="text"
                          required
                          value={authName}
                          onChange={(e) => setAuthName(e.target.value)}
                          placeholder="যেমন: রাশেদুল ইসলাম"
                          maxLength={60}
                          className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="auth-area"
                          className="block text-sm font-semibold text-slate-800 mb-1"
                        >
                          লালমনিরহাটের এলাকা
                        </label>
                        <input
                          id="auth-area"
                          type="text"
                          list="modal-area-list"
                          value={authArea}
                          onChange={(e) => setAuthArea(e.target.value)}
                          placeholder="যেমন: হাতীবান্ধা, পাটগ্রাম"
                          maxLength={60}
                          className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                        />
                        <datalist id="modal-area-list">
                          {LALMONIRHAT_AREAS.map((item) => (
                            <option key={item} value={item} />
                          ))}
                        </datalist>
                      </div>
                    </>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      ইমেইল ঠিকানা <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="example@email.com"
                      maxLength={120}
                      className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label
                        htmlFor="auth-password"
                        className="block text-sm font-semibold text-slate-800"
                      >
                        পাসওয়ার্ড <span className="text-rose-600">*</span>
                      </label>
                      {authMode === 'login' && (
                        <button
                          type="button"
                          onClick={() => switchAuthMode('forgot')}
                          className="text-xs font-semibold text-teal-800 hover:text-teal-900 hover:underline cursor-pointer"
                        >
                          পাসওয়ার্ড ভুলে গেছেন?
                        </button>
                      )}
                    </div>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড"
                      maxLength={128}
                      className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                    />
                  </div>

                  {authMode === 'register' && (
                    <div className="pt-2 border-t border-slate-200 space-y-3">
                      <p className="text-xs text-slate-600">
                        পাসওয়ার্ড ভুলে গেলে পুনরুদ্ধার করার জন্য একটি নিরাপত্তা প্রশ্ন ও উত্তর সেট করুন:
                      </p>
                      <div>
                        <label
                          htmlFor="reg-recovery-question"
                          className="block text-sm font-semibold text-slate-800 mb-1"
                        >
                          নিরাপত্তা প্রশ্ন <span className="text-rose-600">*</span>
                        </label>
                        <select
                          id="reg-recovery-question"
                          value={regRecoveryQuestion}
                          onChange={(e) => setRegRecoveryQuestion(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                        >
                          {RECOVERY_QUESTIONS.map((q) => (
                            <option key={q} value={q}>
                              {q}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="reg-recovery-answer"
                          className="block text-sm font-semibold text-slate-800 mb-1"
                        >
                          নিরাপত্তা উত্তর <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="reg-recovery-answer"
                          type="text"
                          required
                          minLength={2}
                          value={regRecoveryAnswer}
                          onChange={(e) => setRegRecoveryAnswer(e.target.value)}
                          placeholder="আপনার মনে রাখার মতো উত্তর লিখুন"
                          maxLength={100}
                          className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                        />
                      </div>
                    </div>
                  )}

                  {authError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{authError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                  >
                    {authMode === 'login' ? (
                      <>
                        <LogIn className="w-4 h-4" aria-hidden="true" />
                        <span>{authSubmitting ? 'লগইন হচ্ছে...' : 'লগইন করে আপলোড চালু করুন'}</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" aria-hidden="true" />
                        <span>{authSubmitting ? 'অ্যাকাউন্ট তৈরি হচ্ছে...' : 'অ্যাকাউন্ট তৈরি করুন'}</span>
                      </>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        ) : (
          <div className="p-5 sm:p-7 max-h-[82vh] overflow-y-auto space-y-5">
            {/* Optional inline security-question prompt for older accounts created before recovery support */}
            {user.hasRecoveryQuestion === false && !showRecoverySetup && (
              <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>ভবিষ্যতে পাসওয়ার্ড ভুলে গেলে রিসেট করতে নিরাপত্তা প্রশ্ন যুক্ত করে রাখুন।</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRecoverySetup(true)}
                  className="font-semibold text-amber-950 underline underline-offset-2 cursor-pointer whitespace-nowrap"
                >
                  এখনই সেট করুন
                </button>
              </div>
            )}

            {setupSavedMsg && (
              <div className="px-4 py-2.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-xs sm:text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                <span>{setupSavedMsg}</span>
              </div>
            )}

            {showRecoverySetup && (
              <form
                onSubmit={handleSaveRecoverySetup}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <p className="text-sm font-semibold text-slate-900">
                  পাসওয়ার্ড পুনরুদ্ধারের নিরাপত্তা প্রশ্ন সেট করুন
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={setupQuestion}
                    onChange={(e) => setSetupQuestion(e.target.value)}
                    aria-label="নিরাপত্তা প্রশ্ন"
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                  >
                    {RECOVERY_QUESTIONS.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={setupAnswer}
                    onChange={(e) => setSetupAnswer(e.target.value)}
                    placeholder="আপনার উত্তর লিখুন"
                    maxLength={100}
                    aria-label="নিরাপত্তা উত্তর"
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                  />
                </div>
                {setupError && <p className="text-xs text-rose-700">{setupError}</p>}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRecoverySetup(false)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
                  >
                    পরে করব
                  </button>
                  <button
                    type="submit"
                    disabled={setupSaving}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    {setupSaving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                  </button>
                </div>
              </form>
            )}

            <form onSubmit={handleUploadSubmit} noValidate>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
                {/* Left: File dropzone + instant preview */}
                <div className="lg:col-span-5 flex flex-col">
                  <label className="block text-sm font-semibold text-slate-800 mb-2">
                    ছবি বা ভিডিও ফাইল <span className="text-rose-600">*</span>
                  </label>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                    onChange={(e) => handleFileChosen(e.target.files?.[0] ?? null)}
                    className="sr-only"
                  />

                  {!selectedFile ? (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        handleFileChosen(e.dataTransfer.files?.[0] ?? null);
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      className={`flex-1 min-h-[240px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-center p-5 cursor-pointer transition-colors ${
                        isDragging
                          ? 'border-teal-700 bg-teal-50/60'
                          : 'border-slate-300 bg-slate-50/80 hover:border-teal-600 hover:bg-teal-50/30'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-3">
                        <UploadCloud className="w-6 h-6" aria-hidden="true" />
                      </div>
                      <p className="text-sm font-semibold text-slate-900">
                        ফাইল সিলেক্ট করতে ক্লিক করুন
                      </p>
                      <p className="text-xs text-slate-500 mt-1">অথবা এখানে টেনে ছেড়ে দিন</p>
                      <p className="text-[11px] text-slate-500 mt-3">
                        JPG, PNG, WebP, MP4, WebM (সর্বোচ্চ ৫০ এমবি)
                      </p>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                      <div className="bg-slate-950 flex items-center justify-center min-h-[200px] max-h-[280px] overflow-hidden">
                        {mediaType === 'image' ? (
                          <img
                            src={previewUrl}
                            alt="নির্বাচিত ছবির প্রিভিউ"
                            className="w-full h-full max-h-[280px] object-contain"
                          />
                        ) : (
                          <video
                            src={previewUrl}
                            controls
                            playsInline
                            className="w-full max-h-[280px] object-contain"
                          />
                        )}
                      </div>
                      <div className="p-3 bg-white border-t border-slate-200 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex items-center gap-2">
                          {mediaType === 'video' ? (
                            <Film className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                          ) : (
                            <ImagePlus
                              className="w-4 h-4 text-teal-700 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-900 truncate">
                              {selectedFile.name}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {mediaType === 'video' ? 'ভিডিও' : 'ছবি'} ·{' '}
                              {formatFileSize(selectedFile.size)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                          >
                            পরিবর্তন
                          </button>
                          <button
                            type="button"
                            onClick={handleClearFile}
                            aria-label="ফাইল সরান"
                            className="p-1 text-slate-500 hover:text-rose-600 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right: Details */}
                <div className="lg:col-span-7 space-y-4">
                  <div>
                    <label
                      htmlFor="modal-post-title"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      শিরোনাম <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="modal-post-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="যেমন: তিস্তা পাড়ে বিকেলের সূর্যাস্ত"
                      maxLength={120}
                      className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="modal-post-category"
                        className="block text-sm font-semibold text-slate-800 mb-1"
                      >
                        ক্যাটাগরি <span className="text-rose-600">*</span>
                      </label>
                      <select
                        id="modal-post-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value as PostCategory)}
                        className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                      >
                        {UPLOAD_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="modal-post-area"
                        className="block text-sm font-semibold text-slate-800 mb-1"
                      >
                        লালমনিরহাটের এলাকা <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="modal-post-area"
                        type="text"
                        list="upload-modal-areas"
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                        placeholder="যেমন: হাতীবান্ধা, পাটগ্রাম"
                        maxLength={60}
                        className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                      />
                      <datalist id="upload-modal-areas">
                        {LALMONIRHAT_AREAS.map((item) => (
                          <option key={item} value={item} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="modal-post-description"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      সংক্ষিপ্ত বিবরণ
                    </label>
                    <textarea
                      id="modal-post-description"
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="এই ছবি বা ভিডিওটির পেছনের গল্প বা স্থান সম্পর্কে লিখুন..."
                      maxLength={400}
                      className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20 resize-none"
                    />
                  </div>

                  {uploadError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{uploadError}</span>
                    </div>
                  )}

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-500">
                      অ্যাডমিনের অনুমোদন (পারমিশন) পাওয়ার পর আপনার পোস্ট গ্যালারিতে দেখা যাবে।
                    </p>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                      >
                        বাতিল
                      </button>
                      <button
                        type="submit"
                        disabled={uploadSubmitting}
                        className="px-6 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {uploadSubmitting ? 'জমা দেওয়া হচ্ছে...' : 'অনুমোদনের জন্য জমা দিন'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
