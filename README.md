# 5D-Almaty 멤버십 신청

신청 페이지 `/`, 관리자 페이지 `/admin.html`. WhatsApp 문의는 독립된 링크입니다. 신청 정보는 WhatsApp에 포함되지 않습니다.

## 배포

- Vercel: Framework Other, Build Command `npm run build`, Output Directory `dist`, Node 22 이상.
- `api/`는 Vercel Functions, `lib/`는 서버 전용 코드입니다. 별도 비밀 키 없이 공개 키와 데이터베이스 접근 정책을 사용합니다.
- Supabase 프로젝트에 `supabase/migrations/202612130001_membership.sql`을 적용합니다.
- Vercel 환경 변수: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`.
- 공개 신청은 제한된 `submit_membership` DB 함수로만 저장됩니다. 익명 사용자의 테이블 직접 조회·입력은 허용하지 않습니다. 개인정보 안내는 `membership_private.settings`에서 관리합니다.
- 개인정보 운영자명·보유 기간과 DB 연결이 준비되지 않으면 접수를 차단합니다. 보유 기간 확정 후 `membership_private.settings.retention`을 갱신합니다. 안내 내용 변경 시 version도 올려 주세요.
- Supabase Auth에 관리자 사용자를 생성하고, 신뢰할 수 있는 관리 도구에서 해당 사용자의 `app_metadata.role`을 `membership_admin`으로 설정합니다. 사용자 본인이 수정 가능한 user_metadata는 권한 판단에 사용하지 않습니다.
- 관리자 계정 비밀번호는 사용자가 설정합니다. 로그인 토큰은 브라우저 메모리에만 보관하며 새로고침 시 재로그인합니다.

## 검증

`npm test`, `npm run build`. 실제 DB 연결 후 신청 접수 → 관리자 로그인 → 조회 → 상태 변경을 추가 검증해야 합니다.

이름·연락처·이메일·동의와 개인정보 안내 버전을 저장합니다. 관리자는 신청 목록을 50건 단위로 조회하고 상태 변경·삭제할 수 있습니다. 개인정보 보유 기간에 맞춰 관리자가 삭제해야 하며 자동 삭제 작업은 포함되지 않습니다.

외부 런타임 라이브러리 없음. 서버는 Supabase REST/Auth API를 사용합니다.
참고: https://supabase.com/docs/guides/database/postgres/row-level-security , https://vercel.com/docs/functions/runtimes/node-js

## 관리자 PWA
관리자 페이지를 홈 화면에 추가할 수 있습니다. Android Chrome은 설치 버튼 또는 메뉴의 앱 설치, iPhone Safari는 공유 → 홈 화면에 추가를 사용합니다. 앱 실행 주소는 /admin.html입니다. 최초 온라인 방문 이후 오프라인에서는 로그인 화면 틀만 열 수 있고 신청자 조회·로그인·변경은 인터넷 연결이 필요합니다. 신청자 정보·API·인증 토큰은 Service Worker 캐시에 저장하지 않습니다. 재실행 시 관리자 로그인은 기존과 동일하게 필요합니다.

