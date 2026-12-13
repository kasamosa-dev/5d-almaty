# 5D-Almaty 멤버십 신청

신청 페이지 `/`, 관리자 페이지 `/admin.html`. WhatsApp 문의는 독립된 링크입니다. 신청 정보는 WhatsApp에 포함되지 않습니다.

## 배포

- Vercel: Framework Other, Build Command `npm run build`, Output Directory `dist`, Node 22 이상.
- `api/`는 Vercel Functions, `lib/`는 서버 전용 코드입니다. 정적 배포 파일에는 비밀 키가 포함되지 않습니다.
- Supabase 프로젝트에 `supabase/migrations/202612130001_membership.sql`을 적용합니다.
- Vercel 환경 변수: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `OPERATOR_NAME`, `RETENTION_POLICY`.
- 비밀 키는 Vercel의 Sensitive 환경 변수로만 설정하고 파일이나 저장소에 기록하지 않습니다.
- 개인정보 운영자명·보유 기간과 DB 연결이 준비되지 않으면 접수를 차단합니다.
- Supabase Auth에 관리자 사용자를 생성하고, 신뢰할 수 있는 관리 도구에서 해당 사용자의 `app_metadata.role`을 `membership_admin`으로 설정합니다. 사용자 본인이 수정 가능한 user_metadata는 권한 판단에 사용하지 않습니다.
- 관리자 계정 비밀번호는 사용자가 설정합니다. 로그인 토큰은 브라우저 메모리에만 보관하며 새로고침 시 재로그인합니다.

## 검증

`npm test`, `npm run build`. 실제 DB 연결 후 신청 접수 → 관리자 로그인 → 조회 → 상태 변경을 추가 검증해야 합니다.

이름·연락처·이메일·동의와 개인정보 안내 버전을 저장합니다. 관리자는 신청 목록을 50건 단위로 조회하고 상태 변경·삭제할 수 있습니다. 개인정보 보유 기간에 맞춰 관리자가 삭제해야 하며 자동 삭제 작업은 포함되지 않습니다.

외부 런타임 라이브러리 없음. 서버는 Supabase REST/Auth API를 사용합니다.
참고: https://supabase.com/docs/guides/database/postgres/row-level-security , https://vercel.com/docs/functions/runtimes/node-js
