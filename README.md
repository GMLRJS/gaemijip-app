<p align="center">
  <img src="icon1024.png" width="120" alt="개미집 아이콘">
</p>

<h1 align="center">개미집</h1>

<p align="center">
  주식으로 잃은 돈을 치킨·국밥·마라탕으로 바꿔 보여 주고,<br>
  잃은 만큼 땅속 깊이 내려가는 개미들의 커뮤니티 앱
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Capacitor-iOS%20%7C%20Android-119EFF?logo=capacitor&logoColor=white">
  <img src="https://img.shields.io/badge/Vanilla%20JS-HTML%2FCSS-F7DF1E?logo=javascript&logoColor=black">
  <img src="https://img.shields.io/badge/Python-서버%20%C2%B7%20시세%20수집-3776AB?logo=python&logoColor=white">
  <img src="https://img.shields.io/badge/GitHub%20Actions-APK%20빌드-2088FF?logo=githubactions&logoColor=white">
</p>

<p align="center"><sub>진짜 투자 앱이 아니라 웃기려고 만든 앱이에요. 투자 판단에 쓰지 마세요.</sub></p>

---

> 만들면서 내린 기술 결정과 문제 해결 과정은 [개미집 기술 결정 정리](https://indigo-comte-2bb.notion.site/42c8b946e39881c69232ea895d258eb8)에 따로 정리했어요.

## 만화로 보는 개미집

<p align="center"><img src="docs/comic/comic.gif" width="360" alt="소개 만화 (2.5초마다 다음 장으로 넘어가요)"></p>

<details>
<summary>한 장씩 크게 보기</summary>

<table>
  <tr><td width="33%"><img src="docs/comic/01.png" alt="소개 만화 1/11"></td><td width="33%"><img src="docs/comic/02.png" alt="소개 만화 2/11"></td><td width="33%"><img src="docs/comic/03.png" alt="소개 만화 3/11"></td></tr>
  <tr><td width="33%"><img src="docs/comic/04.png" alt="소개 만화 4/11"></td><td width="33%"><img src="docs/comic/05.png" alt="소개 만화 5/11"></td><td width="33%"><img src="docs/comic/06.png" alt="소개 만화 6/11"></td></tr>
  <tr><td width="33%"><img src="docs/comic/07.png" alt="소개 만화 7/11"></td><td width="33%"><img src="docs/comic/08.png" alt="소개 만화 8/11"></td><td width="33%"><img src="docs/comic/09.png" alt="소개 만화 9/11"></td></tr>
  <tr><td width="33%"><img src="docs/comic/10.png" alt="소개 만화 10/11"></td><td width="33%"><img src="docs/comic/11.png" alt="소개 만화 11/11"></td></tr>
</table>

</details>

## 무엇을 하나요

- **환산**: 평단가와 수량을 넣으면 현재가 기준 손익을 치킨, 소주, 국밥, 마라탕, 택시, 왕복 항공권… 으로 바꿔서 보여 줘요. 금액 숫자는 안 보여요.
- **개미집**: 땅 위아래로 이어진 개미집에 내 개미가 살아요. 많이 잃을수록 깊은 층으로 내려가고, 번 사람은 지상으로 탈출해요.
  - 같은 층에서 마주치면 손실이 큰 개미가 위풍당당, 작은 개미는 기가 죽어요.
  - 제일 많이 잃은 개미는 맨 아래 **여왕의 방**에 살고, 다른 개미가 알현하면 납작 엎드려요.
- **랭킹**: 제일 많이 잃은 사람이 1등. 금액은 없이 층수만 보여요.
- **장국추천**: 오늘의 국내 이슈(구글 트렌드)에 이름만 닮은 종목을 근거 없이 추천해요.<br>
  예: 태풍 노루 → 노루페인트, 샘 올트먼 → 샘표
- **공유**: 내 개미와 환산표를 이미지로 만들어 카카오톡·인스타 스토리로 공유

## 만들면서 신경 쓴 것

- **말장난 엔진** (`www/match.js`): 첫 글자만 맞추면 뻔해서, 연상·초성·운율·거꾸로 읽기·납치·점괘 같은 방식을 섞어 예측할 수 없게 했어요.
- **시세**: 공공데이터포털(금융위원회 주식시세정보)로 코스피·코스닥 종가를 받아 와요. 키가 없으면 한국거래소(KRX) 오픈 API로 대신 받아요.
- **로그인 없이**: 별명 하나로 시작해요. 별명은 중복 불가, 한 번 정하면 못 바꿔요. 내 기기에서 만든 토큰으로 본인 확인을 해요.
- **개인정보 최소화**: 서버에는 총손익만 저장하고, 화면에는 층과 등수만 보여요. 글꼴도 앱에 넣어서 외부(Google)로 요청이 나가지 않게 했어요.
- **웹 하나로 두 앱**: 모바일 웹 화면을 Capacitor로 감싸 iOS·Android 앱을 만들고, Android APK는 GitHub Actions가 push마다 빌드해요.

## 겪은 문제와 해결

### 1. 말장난 추천이 금방 뻔해졌어요
- **문제**: 처음엔 이슈 단어와 **첫 글자가 같은** 종목을 골랐는데, 몇 번 보면 패턴이 보여서 재미가 없었어요.
- **해결**: `match.js`에 여러 방식을 섞었어요. 연상(나비효과), 초성, 운율, 거꾸로 읽기, 다른 단어 끼워 넣기, 점괘. 그리고 “논리 있는 이유”를 오히려 빼고, 글자 겉모양만 보고 확신하는 개미식 무논리로 바꿨어요. ### 2. 받아 온 시세를 그대로 공개해도 되는지
- **문제**: 한국거래소(KRX) 오픈 API로 2,594종목 종가는 받았지만, KRX 데이터는 **발급받은 본인만** 볼 수 있어서 앱 이용자 모두에게 보여 줄 수 없었어요.
- **해결**: 누구에게나 제공할 수 있는 **공공데이터포털(금융위원회 주식시세정보)**을 기본 출처로 바꿨어요. `prices.py`는 공공데이터포털 키가 있으면 그걸 쓰고, 없으면 KRX로 받되 서버가 출처를 구분해 KRX 시세는 운영자에게만 보여요. 화면의 출처 문구도 출처에 맞게 바뀌어요.

터포털 시세로도 바꿀 수 있게 준비했어요.

### 3. 손실 금액은 민감한 정보예요
- **해결**: 서버에는 **총손익 하나만** 저장하고, 랭킹과 개미집에는 금액 없이 **층과 등수만** 보여 줘요. 환산도 퍼센트나 금액이 아니라 음식·물건 개수로만 보여요. 랭킹은 손실 10억, 깊이 500층에서 멈춰서 장난 입력이 판을 망치지 않게 했어요.

### 4. 외부 글꼴이 접속 정보를 보내요
- **문제**: Google Fonts 링크를 쓰면 앱을 열 때마다 사용자 IP가 Google로 가요. 그러면 처리방침에 그 내용을 적어야 해요.
- **해결**: `make.py`가 `@fontsource`에서 필요한 글꼴(woff2)만 골라 **앱 안에 넣고**, Google Fonts 링크와 관련 안내 문구를 지워요.

### 5. 웹 화면을 앱으로 감쌌더니 웹처럼 굴었어요
- **문제**: 두 번 탭하면 화면이 확대되고, 길게 누르면 글자가 선택되고, 노치 아래로 화면이 들어갔어요.
- **해결**: 앱 빌드에서만 확대 막기(`user-scalable=no`, `touch-action: manipulation`), 글자 선택 막기(입력칸 제외), `safe-area-inset` 여백을 넣었어요. 앱에서 서버를 부를 때는 `CapacitorHttp`를 켜서 네이티브 요청으로 보내요.

### 6. 서버가 자동 실행에서만 파일을 못 읽었어요
- **문제**: 터미널에서는 잘 돌던 서버가 `launchd` 자동 실행으로 돌리자 파일을 못 읽었어요.
- **원인**: macOS 보호 정책 때문에 `launchd`로 뜬 프로세스는 **문서(Documents) 폴더**에 접근할 수 없어요.
- **해결**: 소스는 그대로 두고, 실행용 폴더를 따로 만들어 `배포.sh`로 복사해서 돌려요. 이후 서버는 집 리눅스 노트북으로 옮겼어요.

### 7. 아이폰 없이 갤럭시 앱도 필요했어요
- **해결**: Android Studio 없이도 받을 수 있게 GitHub Actions가 main에 push할 때마다 **APK를 빌드해 아티팩트로 올려요** (`.github/workflows/android.yml`).

## 구조

```
gaemijip-app/
├── www/                 # 앱 화면 (make.py가 웹 소스에서 만들어 냄)
│   ├── index.html
│   ├── match.js         # 장국추천 말장난 엔진
│   └── fonts/           # Do Hyeon, IBM Plex Sans KR (OFL)
├── ios/  android/       # Capacitor 네이티브 프로젝트
├── make.py              # 웹 소스 → www/ (인증키·초대 코드·시세는 넣지 않음)
└── .github/workflows/   # Android APK 자동 빌드
```

서버(Python + SQLite, 시세 수집·랭킹 API)는 운영 데이터가 있어서 따로 비공개로 관리해요.

## 빌드

```bash
npm ci
npx cap sync
npx cap open ios        # 또는 android
```
