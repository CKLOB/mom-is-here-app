# 스토어 출시 준비

App Store(iOS)와 Google Play(Android) 제출에 필요한 것을 모았다. 상태 표기: ✅ 끝남 · ⬜ 해야 함 · ❓ 확인 필요. 콘솔에 붙여 넣을 값은 [console-input.md](console-input.md)에 화면 순서대로 있다. 버전별 릴리즈 노트는 [release-notes/](release-notes/)에 있다.

**출시 상태 (2026-12-24)**

- ✅ **App Store**: 1.0.0 출시. https://apps.apple.com/kr/app/id6850436886 (판매자 광주소프트웨어마이스터고등학교). 한국 스토어에서만 조회를 확인했다. 미국·일본은 아직 조회되지 않아 App Store Connect의 "사용 가능 여부"를 확인한다
- ⬜ **Google Play**: 아직 출시 전

## 1. 식별자·계정

| 항목                         | 값                                                   |
| ---------------------------- | ---------------------------------------------------- |
| iOS 번들 ID / Android 패키지 | `com.cklob.momishere`                                |
| 앱 이름                      | 엄마왔다                                             |
| URL 스킴                     | `ummawatda`                                          |
| 링크 도메인                  | `mom-is-here-web.vercel.app` (초대 `/invite/{code}`) |
| EAS 프로젝트                 | `@koreahghg/ummawatda` (팀 조직으로 옮길지 검토)     |
| 개인정보처리방침 URL         | https://mom-is-here-web.vercel.app/privacy           |
| 이용약관 URL                 | https://mom-is-here-web.vercel.app/terms             |
| 지원 URL                     | https://mom-is-here-web.vercel.app/support           |
| 계정 삭제 안내 URL           | https://mom-is-here-web.vercel.app/delete-account    |

## 2. 공통 준비물

- ✅ **지원 이메일**: teamcklob@gmail.com (웹 지원·방침 페이지에 반영)
- ⬜ **약관·개인정보처리방침 법무 검토** 후 시행일 확정
- ✅ **심사용 로그인 계정**: Google 테스트 계정을 심사 메모에 적었다 (2단계 인증 꺼 둠). 처음 보는 기기에서 Google이 본인 확인을 요구할 수 있어, 메모에 Sign in with Apple로 새 계정을 만들어도 된다고 함께 적었다
- ✅ **앱 아이콘·스플래시**: 엄마 마스코트 1024px 원본으로 교체했다 (2026-12-22). 배경은 `blue50`(`#E8F3FF`). iOS 아이콘은 불투명, Android 적응형 아이콘은 안전 영역 안에 얼굴이 오게 두고, 테마 아이콘(단색)은 선만 남겼다. 실기기 홈 화면에서 잘림만 확인한다
- 🔶 **스크린샷**: iOS는 6.3"(1206×2622) 한 벌을 한국어·영어로 올렸다(2026-12-23). 1.2.0까지는 iPhone 전용이라 iPad는 없었다. `supportsTablet`을 켠 버전부터는 13" iPad 스크린샷도 올려야 한다(⬜). 웹 화면에 예시 데이터를 넣어 찍었다. Android 휴대폰 최소 2장(권장 4~8장)은 남았다
- ✅ **로그인 버튼 로고**: `src/shared/ui/icon/brand-mark.tsx`. Google은 공식 4색 G, 카카오는 말풍선 심볼, Apple은 사과 로고로 각 브랜드 가이드 모양과 같다 (2026-12-22 대조)
- ✅ 계정 삭제: 앱 마이 페이지 "회원 탈퇴" + 웹 안내 페이지
- ✅ Sign in with Apple 지원 (소셜 로그인을 제공하므로 Apple 요구사항 충족)
- ✅ 권한 문구: 마이크, 카메라·사진 보관함(`app.json`, 냉장고 사진으로 재료 찾기), 캘린더 읽기(`app.config.ts`의 `expo-calendar` 플러그인). iOS `NSCalendarsUsageDescription`과 Android `READ_CALENDAR`만 쓰고, 쓰기 권한(`WRITE_CALENDAR`)은 막아 두었다. 연락처 읽기(`expo-contacts`)는 마이 > 설정 > 폰에서 대신 해주기에서 문자·전화·AI가 대신 전화하기를 켤 때만 묻고, 연락처 목록은 폰 밖으로 보내지 않는다. AI가 대신 전화할 때만 고른 사람의 번호 하나를 보낸다(아래 "AI가 대신 전화하기"). `WRITE_CONTACTS`는 막아 두었다. 위치는 쓰지 않는다. 배달 메뉴 담기(접근성 서비스, `BIND_ACCESSIBILITY_SERVICE`)는 시연용 빌드(`eas.json`의 `demo` 프로필)에만 들어간다. 스토어용 빌드에는 코드와 서비스 선언이 모두 없으므로 Play 접근성 API 신고 대상이 아니다. 문자 바로 보내기(`SEND_SMS`)도 시연용 빌드에만 들어간다. 스토어용 빌드는 문자 앱을 열기만 하므로 Play SMS 권한 신고 대상이 아니다
- ⬜ **Android 알람 권한 (깨워주기, #189)**: `modules/alarm`이 `SCHEDULE_EXACT_ALARM`, `USE_FULL_SCREEN_INTENT`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`, `VIBRATE`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SYSTEM_EXEMPTED`를 더한다. 사용자가 마이 > 맞춘 알람(또는 채팅의 [허용하러 가기])에서 허용해야 `ALARM`을 서버에 보낸다. Play Console에서 (1) 정확한 알람 선언: 사용자가 말로 맞춘 알람을 제시간에 울리는 기능, (2) 전체 화면 인텐트 선언: 잠긴 화면에서 알람 화면을 띄움, (3) 포그라운드 서비스 유형 `systemExempted` 선언: 알람이 울리는 동안 소리를 내는 서비스와 시연 영상이 필요하다. 심사에서 핵심 기능이 아니라고 보면 정확한 알람·전체 화면이 거절될 수 있어, 그때는 `SCHEDULE_EXACT_ALARM` 없이 일반 알림으로 낮추는 안을 정한다. 알람 내용과 시각은 폰에만 저장하고 서버로 보내지 않는다
- ⚠️ 백그라운드 모드 `voip`·`audio`·`remote-notification`(`app.json`): `voip`는 안부 전화 수신(PushKit VoIP + CallKit), `audio`는 통화 중 화면이 꺼져도 대화가 이어지게 할 때 쓴다. iOS 1.0은 안부 전화를 빼고 냈고(2026-12-22 결정), 그다음 버전부터 다시 넣는다. Apple은 VoIP 푸시를 받으면 반드시 CallKit 수신 화면을 띄우게 하고, 통화 기능이 없는 앱의 `voip` 모드를 반려할 수 있다. 앱을 완전히 끄고 잠근 실기기에서 받기 → 대화가 되는지 확인한 뒤에만 제출하고, 5-2의 데모 영상을 심사 메모에 붙인다
- ✅ 수출 규정: `ITSAppUsesNonExemptEncryption: false`

## 3. 스토어 등록 정보 초안 (한국어)

- **이름**: 엄마왔다
- **부제(iOS 30자)**: 혼자 사는 일상을 챙겨 주는 AI (영어: AI life helper for solo living)
- **짧은 설명(Android 80자)**: 집안일·장보기·요리까지, 혼자 사는 일상을 챙겨 주는 AI 생활 도우미
- **카테고리**: 라이프스타일
- **키워드(iOS 100자)**: 자취,1인가구,집안일,장보기,레시피,생활팁,AI,가족,루틴,독립
- **상세 설명**:
  > 혼자 살아도, 모든 것을 혼자 감당할 필요는 없으니까.
  > 엄마왔다는 독립생활을 시작한 사람의 일상을 챙겨 주는 AI 생활 도우미예요.
  >
  > · 오늘 할 일: 집안일 루틴과 일정을 모아 오늘 필요한 일만 보여줘요
  > · 장보기·요리: 냉장고 재료로 만들 수 있는 요리를 추천하고, 부족한 재료는 장보기 목록에 담아요
  > · 엄빠 AI: 빨래, 청소, 요리처럼 막히는 순간에 물어보면 차근차근 알려줘요. 말로도 물어볼 수 있어요
  > · 가족 연결(선택): 부모님이나 가까운 사람을 초대해 레시피와 생활 팁을 주고받아요
  > · 부모님 목소리(선택): 부모님이 직접 동의하고 등록한 목소리로만 답변을 들려줘요
  >
  > 엄빠 AI는 AI예요. 실제 부모님을 대신하지 않고 틀릴 수 있어요. 건강·응급 상황은 119나 전문 기관에 먼저 연락해 주세요.
- **연령 등급**: App Store 설문 결과 16+ (한국 스토어 표시는 15+). 만 14세 이상 가입. 설문에서 사용자 생성 콘텐츠(가족 공유 글, 노하우)와 AI 생성 콘텐츠를 "있음"으로 답한다. 폭력·성적·도박 콘텐츠는 없음

## 4. 개인정보 신고 답변 (Apple 개인정보 라벨 / Google 데이터 보안)

웹 개인정보처리방침과 같아야 한다. 아래 항목이 바뀌면 방침과 함께 고친다.

| 수집 데이터                                                 | 이유               | 사용자와 연결                                      | 제3자 전달                                                    | 선택 여부       |
| ----------------------------------------------------------- | ------------------ | -------------------------------------------------- | ------------------------------------------------------------- | --------------- |
| 이름, 소셜 회원 번호, (선택) 이메일                         | 계정·앱 기능       | 예                                                 | 아니요                                                        | 필수            |
| 사용자 콘텐츠: 장보기·공과금·루틴·일정·가족 공유 글·AI 대화 | 앱 기능            | 예                                                 | 예: OpenGateway·OpenAI(미국, AI 답변과 정리), 실패하면 AI Hub | 필수            |
| 사진: AI 엄마 프로필 사진, 가족 소식 사진                   | 앱 기능            | 예 (프로필은 본인만, 소식 사진은 고른 가족만 조회) | 아니요                                                        | 선택            |
| 사진: 냉장고 사진(재료 찾기)                                | 앱 기능            | 저장하지 않음(분석 후 버림)                        | 예: AI Hub(재료 인식)                                         | 선택            |
| 오디오: 음성 질문, 부모님 목소리 샘플                       | 앱 기능            | 질문과 원본 샘플은 저장 안 함, 음색 식별값만 보관  | 예: ElevenLabs(변환·목소리)                                   | 선택            |
| 기기 푸시 토큰                                              | 알림               | 예                                                 | 예: Google Firebase                                           | 선택            |
| 대략적 위치(선택한 지역, GPS 아님)                          | 날씨               | 예                                                 | 기상청                                                        | 선택            |
| 생년월일                                                    | 연령 확인(만 19세) | 저장하지 않음                                      | 아니요                                                        | 목소리 등록 시  |
| 통화 요약과 정한 일                                         | 앱 기능            | 예 (90일 보관, 마이 > AI가 기억하는 것에서 삭제)   | 예: OpenGateway·OpenAI(미국, 다음 대화 답변)                  | 필수            |
| 오래 기억하기: 못 먹는 음식(알레르기 포함)·좋아하는 음식·집 | 앱 기능            | 예 (끄거나 탈퇴할 때까지, 하나씩 삭제 가능)        | 예: OpenGateway·OpenAI(미국, 다음 대화 답변)                  | 선택(별도 동의) |

- 캘린더: 사용자가 연동을 켠 경우에만 기기 일정의 **제목·시작·종료 시각**을 오늘부터 30일 치 서버에 전달한다(장소·참석자·메모는 읽지 않음). 연동을 끄면 서버가 지운다. 위 "사용자 콘텐츠: 일정"에 해당한다.
- AI 엄마 사진: 사용자가 직접 고른 한 장을 서버(본인 계정)에 저장한다. 본인만 볼 수 있고(인증 필요, 캐시 금지), 사진을 지우거나 AI 엄마를 지우거나 탈퇴하면 함께 삭제된다. 얼굴 인식·분석은 하지 않는다. 서버 명세 `docs/spec/ai-persona.md` 기준.
- 통화 요약·오래 기억하기(#176): 서버 설정을 켠 뒤부터 저장한다. 켜기 전에 아래 Play·Apple 라벨과 웹 개인정보처리방침을 함께 바꾼다. 알레르기는 민감정보로 볼 수 있어 다른 동의와 묶지 않고 `AI_MEMORY` 동의를 따로 받는다. 서버 명세 `docs/spec/ai-memory.md`.
- ⚠️ AI가 대신 전화하기(#219): 이 기능이 든 버전을 제출하기 전에 아래를 함께 바꾼다. 고른 사람의 **전화번호 하나, 이름, 전할 말, 통화 내용**이 서버를 거쳐 전화 업체(한국AI통신)로 간다. 서버는 번호와 전할 말을 전화가 끝나면 지우고 상대가 한 말은 24시간 뒤 지운다(알림 목록에는 남는다). 녹음은 하지 않고 업체가 받아 적은 글을 30일 보관한다. 폰에는 번호를 저장하지 않는다. 기본은 꺼짐이다.
  - 웹 개인정보처리방침에 업체와 항목, 보관 기간을 적는다.
  - Apple 라벨에 "연락처 정보 › 전화번호", Play 데이터 보안에 "개인 정보 › 전화번호"를 선택·앱 기능으로 더한다. 라벨 문항의 뜻은 제출할 때 콘솔에서 다시 확인한다.
- 추적(광고) 없음, 광고 SDK 없음. Apple "추적" 질문은 "아니요".
- 전송 중 암호화: 예(HTTPS). 삭제 요청: 예(앱 탈퇴, 웹 안내).
- 서버 명세(`docs/spec/voice-clone.md`) 기준으로 원본 샘플과 생년월일은 저장하지 않는다. 확인 완료.
- AI 답변·요약·정리는 서버가 OpenGateway(운영사 Sionic AI Inc.)를 거쳐 OpenAI(미국)로 보낸다. 질문·대화뿐 아니라 일정·할 일·루틴·장보기·집에 있는 재료·가족 레시피 제목·날씨 같은 생활 정보와, 부모님 인터뷰를 정리할 때는 인터뷰 답변 원문 전체(승인 전 포함)도 보낸다. 통화 음성·사진·계정 번호는 보내지 않는다. 웹 개인정보처리방침 6·7장과 같다.
- OpenGateway는 요청·답변 본문을 저장하지 않고, OpenAI는 악용 방지를 위해 보통 30일까지 보관하며 기본적으로 학습에 쓰지 않는다고 안내한다(웹 방침 7장).
- AI Hub(국내)는 냉장고 사진 재료 찾기, 노하우·레시피 검색, OpenAI가 실패했을 때의 대체로만 쓴다. ❓ AI Hub의 데이터 처리 방침(보관·학습 사용 여부)은 아직 확인하지 못했다. 8장 위험 2번 참고.

## 5. 심사 메모에 적을 것

- 로그인: 카카오·구글·애플. 심사용 계정 안내(2번 항목)
- 부모님 연결은 두 계정이 필요한 기능이다. 단독 사용 가능한 핵심 기능(할 일, 장보기, AI 질문)부터 보면 된다고 안내하고, 가능하면 연결된 두 번째 테스트 계정도 준비한다
- AI 합성 음성은 본인이 동의하고 등록한 목소리만 쓰며 응답에 합성 음성 표시 헤더(`X-Synthetic-Voice`)가 붙는다. 앱 안 고지도 있다 (AI 답변 안내 웹 페이지)
- ⬜ **알람 목소리 (깨워주기, #189)**: 말로 맞춘 알람은 깨우는 말을 합성한 음성을 받아 **그 폰에만** 저장한다. 기기 백업에서 빼고, 울리거나 알람을 지우거나 로그아웃·탈퇴하면 지운다. 등록한 목소리로 만든 음성은 앱을 열 때마다 아직 쓸 수 있는지 확인해 철회했으면 지운다. 철회한 뒤 자녀가 앱을 열지 않으면 그 전에 한 번 울릴 수 있다. 목소리 동의 문구와 개인정보처리방침에 이 저장을 적을지는 사람이 정한다
- ⬜ **웹에서 찾아보기 (#205)**: 서버에서 켜면 질문에서 뽑은 찾을 말이 검색 제공자로 간다. 켜기 전에 개인정보처리방침과 개인정보 라벨을 확인한다. 지금은 꺼져 있고 앱에도 보이지 않는다
- 사용자 생성 콘텐츠: 노하우 글은 운영자 검토 후 게시되고 신고 기능이 있다. AI 답변도 신고할 수 있다
- ✅ **차단**: 다른 사람 팁의 "차단"을 누르면 그 작성자의 팁이 그 기기에서 더 이상 보이지 않고, 운영자에게 신고(사유 "사용자 차단")도 함께 간다. 차단 목록은 앱 저장소(`blockedTipAuthors`)에 있고 로그아웃·탈퇴 때 지워진다. 1.0(빌드 5)에는 없고 다음 빌드부터 들어간다

### 5-1. App Store 심사 메모 초안 (App Review Information → Notes)

심사관이 읽으므로 영어로 쓴다. `<…>`는 제출 직전에 채운다.

```text
Sign-in
- The app supports Sign in with Apple, Google and Kakao only (no email/password).
- Demo account (Google): <cklobtest@gmail.com> / <password>. 2-step verification is off.
- If Google sign-in asks for extra verification, you can also use "Sign in with Apple" to create a new account. All features except family connection work with a single account.
- After sign-in, accept the terms and finish the short onboarding.

Core features that work with one account
- Today: chores, routines and schedule. Shopping: list and recipe suggestions.
- "Mom AI": ask a question by text or voice (microphone permission).

Voice call
- "Call Mom & Dad AI" (Mom & Dad tab > call) is a live two-way voice conversation with the AI.
  The "audio" background mode keeps that conversation going when the screen locks.

Background mode "voip" (PushKit + CallKit)
- Feature: "Check-in call". When the user turns it on (My tab > 엄마 안부 전화, OFF by default),
  the AI "mom" calls the user at most once a day, inside the time window the user chooses.
- Every VoIP push immediately reports an incoming call to CallKit. Answering opens a live
  voice conversation with the AI; declining or not answering within 60 seconds ends it.
- Demo video: <link>. To try it, turn the feature on and set the time window to the current hour.

Family features (need two accounts)
- A parent account can be invited by link to share recipes and tips and to record an
  interview. Second demo account (already connected): <id> / <password>.
- A parent's voice is cloned only after the parent consents, confirms they are 19 or older,
  and signs in again. Synthetic voice answers are labeled in the app.

User-generated content
- Public tips are reviewed by an operator before they are published.
- Tips and AI answers have a Report button. Tips also have a Block button that hides all tips from that author and notifies moderators. Reported content is removed and repeat
  offenders are restricted (Terms, section 6).

Account deletion: My tab > 설정 (Settings) > 회원 탈퇴 (Delete account) (also https://mom-is-here-web.vercel.app/delete-account).
Data sent to third-party AI: questions, conversations and related life info (schedule, tasks,
shopping list, ingredients at home, weather) go to OpenAI (USA) through OpenGateway, with AI Hub
(Korea) as a fallback and for fridge photos. Parent interview answers go to OpenAI when they are
summarized. Voice goes to ElevenLabs (USA). Users agree to this on the sign-up consent screen,
parents see it again before agreeing to an AI clone, and it is listed in the privacy policy.
```

### 5-2. 안부 전화 데모 영상 (30~60초, 실기기 화면 녹화)

iOS 1.0에는 필요 없다. 안부 전화가 들어가는 다음 버전부터 붙인다.

1. 마이 → 엄마 안부 전화: 켜기, 주기 "매일", 시간대를 지금 시각이 들어가게 설정
2. 앱을 완전히 종료하고 잠금 화면으로 간다
3. CallKit 수신 화면이 뜨면 받기 → AI 엄마와 두세 마디 대화 → 끊기
4. 다시 걸려 오게 한 뒤 거절 (부재중 처리 확인)
5. 안부 전화 끄기를 보여 주며 끝낸다

Play Console 앱 액세스에도 같은 데모 계정과 "로그인 → 약관 동의 → 온보딩" 순서를 적는다.

## 6. 코드 쪽 남은 점검

- ✅ `preview`·`production` EAS 환경변수 6개(`EXPO_PUBLIC_API_URL`, 구글 클라이언트 ID 2개, `GOOGLE_IOS_URL_SCHEME`, `KAKAO_NATIVE_APP_KEY`, `GOOGLE_SERVICES_JSON`)를 넣었다. 운영 빌드 로그에서 로드를 확인했다 (2026-12-22)
- ✅ 운영 API 주소: 지금 서버(`cklob-api.https.gsmsv.site`)를 운영에도 쓰기로 했다 (2026-12-22 결정)
- ⬜ 운영용 Firebase 프로젝트 + APNs 키 + `GoogleService-Info.plist`
- ⬜ Android: Play 앱 서명 SHA-1·SHA-256을 구글·카카오 콘솔과 서버 `APP_LINK_ANDROID_SHA256_FINGERPRINTS`에 등록 (유니버설 링크 `autoVerify`). 개발 키스토어 SHA-256은 2026-12-22 개발 서버에 넣어 `assetlinks.json` 200을 확인했다. Play 지문은 쉼표로 이어 붙인다
- ✅ iOS: AASA 200(서버·웹). Apple 로그인 탈퇴 철회용 `APPLE_TEAM_ID`·`APPLE_KEY_ID`·`APPLE_PRIVATE_KEY`·`APPLE_REFRESH_TOKEN_KEY`를 2026-12-22 개발 서버에 넣었다. 운영 서버를 따로 띄우면 `APPLE_REFRESH_TOKEN_KEY`는 새로 만든다
- ⬜ APNs: 개발 서버는 VoIP 발송기 초기화를 확인했다(`production=false`). TestFlight·App Store 빌드와 EAS `preview`(ad hoc) 빌드는 운영 APNs로 서명되므로 그 빌드를 받는 서버는 `APNS_PRODUCTION=true`여야 한다
- ⬜ Google OAuth 동의 화면 "테스트" → 게시 (개인정보처리방침 URL 필요)
- ⬜ 로컬 `.jks` 삭제, 프로필별 키스토어 지문 확인
- ⬜ 서버 `APP_LINK_IOS_STORE_URL`: `https://apps.apple.com/kr/app/id6850436886` 입력 (서버 이슈 #294). `APP_LINK_ANDROID_STORE_URL`은 Play 출시 후 입력
- ✅ 웹 홈의 App Store 버튼을 스토어 링크로 교체했다 (2026-12-24, 웹 PR #24)
- ⬜ 웹 홈의 Google Play "출시 준비 중"은 Play 출시 후 교체
- ⬜ Play 제출 전 AAB에 접근성 서비스와 문자 권한이 없는지 확인: `bundletool dump manifest --bundle app.aab | grep -iE "accessibility|SEND_SMS"` 결과가 비어 있어야 한다. 시연용 모듈(`native-demo/delivery-cart`, `native-demo/direct-sms`)은 `EXPO_PUBLIC_DEMO_BUILD=1`일 때만 `plugins/with-delivery-cart-demo.js`가 자동 연결 경로에 넣는다

- ✅ iOS 운영 배포 인증서 재사용·App Store 프로비저닝 프로필 생성 (2026-12-22, 팀 `UB2797YAAH`)
- ✅ 주석 제거 때 잘린 `CheckInCall.podspec`의 homepage를 복구했다(PR #96). iOS 운영 빌드 첫 시도가 pod install에서 실패한 원인이었다

## 7. 제출 순서

1. 내부 배포 빌드로 실기기 검증 (`eas build --profile preview`). Android preview APK는 `arm64-v8a`만 담아서 32비트 폰과 x86 에뮬레이터에는 설치되지 않는다. 운영 빌드는 `armeabi-v7a`와 `arm64-v8a`를 담는다 (`app.config.ts`의 `ANDROID_ARCHS_BY_PROFILE`)
2. 위 ⬜ 항목 정리, 지원 이메일·법무 검토 반영
3. 운영 빌드: `eas build --platform all --profile production` (버전 번호는 EAS가 자동 증가)
4. 업로드: `eas submit --platform ios` / `--platform android` (Android 첫 제출은 Play Console에서 앱을 먼저 만들고 내부 테스트 트랙에 수동 업로드가 필요할 수 있다)
5. App Store Connect / Play Console에서 등록 정보·개인정보 라벨·스크린샷·심사 메모 입력 후 심사 제출

손으로 돌리는 빌드와 제출은 EAS 쿼터와 계정에 영향을 주므로 실행 전에 사용자에게 확인한다.

### iOS 자동 빌드

`main`에 푸시되면 GitHub Actions(`.github/workflows/ios-store-build.yml`)가 EAS Workflow(`.eas/workflows/ios-store-build.yml`)를 시작하고, EAS가 iOS 운영 빌드를 만들어 App Store Connect에 올린다(3·4번의 iOS 부분). 문서, `.github`, `native-demo`만 바뀐 푸시는 건너뛴다.

- **심사 제출과 출시는 자동으로 하지 않는다.** App Store Connect에서 빌드를 골라 직접 제출한다
- GitHub 저장소 시크릿 `EXPO_TOKEN`(Expo 개인 액세스 토큰)을 쓴다. 토큰을 지우거나 바꾸면 시크릿도 바꾼다
- Expo의 GitHub 연결은 쓰지 않는다. GitHub 조직 저장소는 Expo 조직 계정에만 연결할 수 있는데, 이 프로젝트는 개인 계정에 있다
- GitHub Actions의 성공은 빌드를 시작했다는 뜻이다. 빌드와 업로드 결과는 expo.dev의 Workflows에서 본다
- 손으로 돌리려면 GitHub Actions의 "iOS 앱스토어 빌드 시작"에서 Run workflow를 누르고 `main`을 고른다
- 이미 출시한 버전 번호로는 올릴 수 없다. 출시한 뒤 다음 `main` 반영 전에 `app.json`과 `package.json`의 `version`을 올린다. 빌드 번호는 EAS가 자동으로 올린다

## 8. 위험 정리 (2026-12-22)

심각도 순. "막힘"은 이것이 풀려야 다음 단계로 갈 수 있다는 뜻이다.

| #   | 위험                                  | 심각도 | 내용과 대응                                                                                                                                                                                                                                                                                                                                               |
| --- | ------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 앱 아이콘·스플래시                    | 해결   | 마스코트로 교체했다 (2026-12-22). 새 빌드에서 홈 화면 아이콘과 스플래시만 확인한다. 옛 1번(개발 서버 옛 이미지)은 서버 PR #154 배포로 해결                                                                                                                                                                                                                |
| 2   | AI Hub 데이터 처리 방침 미검토        | 중간   | AI 답변은 이제 OpenGateway를 거쳐 OpenAI로 가고(보관·학습 안내는 웹 방침 7장), AI Hub는 냉장고 사진과 실패 시 대체로만 쓴다. AI Hub로 실제 사용자 데이터가 가기 전에 보관 기간·학습 사용·재전송 여부를 확인하고 위탁 목록에 맞춘다                                                                                                                        |
| 3   | 제3자 AI 데이터 공유 고지             | 높음   | 최근 Apple 심사 지침(5.1.2(i))이 제3자 AI에 개인정보를 보낼 때 명시 고지와 동의를 요구하는 것으로 알고 있다. 제출 전 최신 지침으로 확인하고, 가입 약관의 개인정보·AI 안내에 업체 이름(OpenGateway·OpenAI·AI Hub·ElevenLabs), 미국으로 나가는 것, 함께 나가는 생활 정보를 적었다. 부모님 AI 클론 동의와 인터뷰 화면에도 답변 원문이 OpenAI로 간다고 적었다 |
| 4   | 음성 기능 미검증                      | 높음   | 앱 녹음·재생과 서버 ElevenLabs 경로(STT·TTS·클로닝·통화)가 모두 실기기·실계정으로 검증되지 않았다. 서버 보고서도 이 부분을 미검증으로 적었다. 실기기 검증의 첫 항목                                                                                                                                                                                       |
| 5   | 사용자 차단 기능                      | 낮음   | 노하우 팁 작성자 차단을 추가했다(다음 빌드). 1.0 심사에서 지적되면 이 빌드를 올린다                                                                                                                                                                                                                                                                       |
| 6   | Google 개인 계정의 비공개 테스트 요건 | 중간   | 2023-11 이후 만든 **개인** 개발자 계정은 프로덕션 출시 전에 테스터 12명 이상이 14일 이상 비공개 테스트를 해야 한다. 조직 계정이면 해당 없음. 계정 종류를 확인하고, 개인이면 테스터 모집을 지금 시작한다                                                                                                                                                   |
| 7   | 소셜 로그인 외부 승인                 | 중간   | 구글 OAuth 동의 화면 "테스트" → 게시, 카카오 동의항목(이메일 등)·앱 검수. 심사관이 쓸 계정이 로그인 가능해야 한다 (테스트 사용자 등록 또는 게시)                                                                                                                                                                                                          |
| 8   | Apple 탈퇴 시 토큰 철회               | 낮음   | 개발 서버에 Apple 키 4개를 넣었다(2026-12-22). iPhone에서 Apple 로그인 → 탈퇴 → 설정의 "Apple로 로그인" 목록에서 앱이 사라지는지만 확인하면 된다                                                                                                                                                                                                          |
| 9   | 운영 환경 미구성                      | 중간   | 운영 API 주소, 운영 Firebase·APNs, EAS `production` 환경변수가 없다. 현재는 개발 서버 기준                                                                                                                                                                                                                                                                |
| 10  | 약관·방침 법무 검토                   | 중간   | 초안 상태. 시행일과 위탁 업체, 국외 이전(ElevenLabs, Google) 문구 확정 필요                                                                                                                                                                                                                                                                               |
| 11  | 푸시·유니버설 링크 미검증             | 낮음   | 설정만 끝났다. 서버 #129, #130 해결 후 새 빌드로 검증                                                                                                                                                                                                                                                                                                     |
| 12  | 로그인 로고 공식 리소스 대조          | 해결   | 공식 모양과 같음을 확인했다 (2026-12-22)                                                                                                                                                                                                                                                                                                                  |
| 13  | EAS 소유자가 개인 계정                | 낮음   | `@koreahghg/ummawatda`. 팀 조직으로 옮기면 빌드·제출 권한 관리가 쉽다                                                                                                                                                                                                                                                                                     |
| 14  | 링크 도메인이 `.vercel.app`           | 낮음   | 심사에는 문제없다. 도메인을 바꾸면 앱을 다시 빌드해야 하므로 바꿀 계획이면 출시 전에 바꾼다                                                                                                                                                                                                                                                               |
