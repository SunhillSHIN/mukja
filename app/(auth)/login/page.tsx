'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import Image from 'next/image';
import { IconEye, IconEyeOff, IconChevronDown } from '@tabler/icons-react';

// 배경 흐림 조절: BG_BLUR (px) / BG_DIM (0~1, 클수록 어둡게)
const BG_BLUR = 2
const BG_DIM = 0.1

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  const [ssoLoading, setSsoLoading] = useState(false);
  const [showCredentials, setShowCredentials] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [credLoading, setCredLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const errorMessages: Record<string, string> = {
    CredentialsSignin: '이메일 또는 비밀번호가 올바르지 않습니다.',
    OAuthSignin: 'mmm SSO 연결에 실패했습니다. 다시 시도해 주세요.',
    OAuthCallback: 'mmm SSO 응답 처리 중 오류가 발생했습니다.',
    Default: '로그인 중 오류가 발생했습니다.',
  };
  const urlError = error ? (errorMessages[error] ?? errorMessages.Default) : null;
  const displayError = formError ?? urlError;

  // mmm SSO 로그인
  const handleSsoLogin = async () => {
    setSsoLoading(true);
    await signIn('mmm', { callbackUrl: '/' });
    setSsoLoading(false);
  };

  // Credentials 로그인 (개발/비상용)
  const handleCredSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!email || !password) {
      setFormError('이메일과 비밀번호를 입력해 주세요.');
      return;
    }
    setCredLoading(true);
    const res = await signIn('credentials', { email, password, redirect: false });
    setCredLoading(false);
    if (res?.error) {
      setFormError('이메일 또는 비밀번호가 올바르지 않습니다.');
    } else {
      router.push('/');
      router.refresh();
    }
  };

  return (
    <div
      className="relative flex min-h-screen items-center justify-center px-4"
      style={{
        backgroundImage: "url('/bob_bg.png')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* 흐림 + 어둠 오버레이 */}
      <div
        className="absolute inset-0"
        style={{
          backdropFilter: `blur(${BG_BLUR}px)`,
          WebkitBackdropFilter: `blur(${BG_BLUR}px)`,
          backgroundColor: `rgba(0, 0, 0, ${BG_DIM})`,
        }}
      />

      <div
        className="relative z-10 w-full"
        style={{
          maxWidth: 400,
          backgroundColor: '#FFFFFF',
          border: '1px solid #D9E1E5',
          borderRadius: 12,
          padding: '40px 32px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.18)',
        }}
      >
        {/* 로고 */}
        <div className="flex flex-col items-center mb-8">
          <Image src="/bob2.png" alt="밥묵자" width={100} height={100} className="mb-2" priority />
          <div style={{ fontSize: 40 }}>
            <span style={{ color: '#036DB7', fontWeight: 700 }}>밥묵자</span>
          </div>
          <p style={{ fontSize: 20, color: '#667085', marginTop: 6 }}>
            무스마 점심 도시락 신청
          </p>
        </div>

        {/* 에러 메시지 */}
        {displayError && (
          <div
            className="mb-4"
            style={{
              padding: '10px 14px',
              borderRadius: 6,
              backgroundColor: '#FFF0F0',
              border: '1px solid #FFC5C5',
              fontSize: 13,
              color: '#D61D21',
            }}
          >
            {displayError}
          </div>
        )}

        {/* mmm SSO 버튼 */}
        <button
          onClick={handleSsoLogin}
          disabled={ssoLoading}
          className="w-full flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          style={{
            height: 52,
            backgroundColor: '#036DB7',
            color: '#FFFFFF',
            borderRadius: 8,
            fontSize: 16,
            fontWeight: 700,
            border: 'none',
            cursor: ssoLoading ? 'not-allowed' : 'pointer',
          }}
          onMouseEnter={(e) => !ssoLoading && (e.currentTarget.style.backgroundColor = '#02549D')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#036DB7')}
        >
          {ssoLoading ? (
            <span>로그인 중…</span>
          ) : (
            <>
              <Image src="/bob2.png" alt="" width={22} height={22} />
              mmm SSO로 로그인
            </>
          )}
        </button>

        <p className="text-center mt-4" style={{ fontSize: 12, color: '#9CA3AF' }}>
          musma 임직원 전용 서비스입니다
        </p>

        {/* 개발자 로그인 (접기/펼치기) */}
        <div className="mt-6">
          <button
            type="button"
            onClick={() => setShowCredentials((v) => !v)}
            className="w-full flex items-center justify-center gap-1 transition-colors"
            style={{ fontSize: 12, color: '#9CA3AF', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <span>개발자 로그인</span>
            <IconChevronDown
              size={14}
              style={{
                transform: showCredentials ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s',
              }}
            />
          </button>

          {showCredentials && (
            <form onSubmit={handleCredSubmit} className="flex flex-col gap-3 mt-3">
              <div
                style={{
                  padding: '12px',
                  borderRadius: 6,
                  backgroundColor: '#FFF8E1',
                  border: '1px solid #FFE082',
                  fontSize: 11,
                  color: '#92650A',
                }}
              >
                ⚠ 개발/비상용 로그인입니다. 운영에서는 mmm SSO를 사용하세요.
              </div>

              <div className="flex flex-col gap-1">
                <label style={{ fontSize: 12, fontWeight: 500, color: '#667085' }}>이메일</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="이메일을 입력하세요"
                  autoComplete="email"
                  className="w-full outline-none transition-colors"
                  style={{
                    height: 38,
                    padding: '0 12px',
                    border: '1px solid #D0D5DD',
                    borderRadius: 6,
                    fontSize: 13,
                    color: '#242E40',
                    backgroundColor: '#FFFFFF',
                  }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = '#036DB7')}
                  onBlur={(e) => (e.currentTarget.style.borderColor = '#D0D5DD')}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label style={{ fontSize: 12, fontWeight: 500, color: '#667085' }}>비밀번호</label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="비밀번호를 입력하세요"
                    autoComplete="current-password"
                    className="w-full outline-none transition-colors"
                    style={{
                      height: 38,
                      padding: '0 40px 0 12px',
                      border: '1px solid #D0D5DD',
                      borderRadius: 6,
                      fontSize: 13,
                      color: '#242E40',
                      backgroundColor: '#FFFFFF',
                    }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = '#036DB7')}
                    onBlur={(e) => (e.currentTarget.style.borderColor = '#D0D5DD')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ color: '#9CA3AF' }}
                    tabIndex={-1}
                  >
                    {showPw ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={credLoading}
                className="w-full flex items-center justify-center transition-colors disabled:opacity-60"
                style={{
                  height: 40,
                  backgroundColor: '#475467',
                  color: '#FFFFFF',
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  border: 'none',
                }}
                onMouseEnter={(e) => !credLoading && (e.currentTarget.style.backgroundColor = '#344054')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#475467')}
              >
                {credLoading ? '로그인 중…' : '로그인'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
