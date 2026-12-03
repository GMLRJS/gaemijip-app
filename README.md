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
- **시세**: 한국거래소(KRX) 오픈 API로 코스피·코스닥 2,500여 종목 종가를 매일 받아 와요.
- **로그인 없이**: 별명 하나로 시작해요. 별명은 중복 불가, 한 번 정하면 못 바꿔요. 내 기기에서 만든 토큰으로 본인 확인을 해요.
- **개인정보 최소화**: 서버에는 총손익만 저장하고, 화면에는 층과 등수만 보여요. 글꼴도 앱에 넣어서 외부(Google)로 요청이 나가지 않게 했어요.
- **웹 하나로 두 앱**: 모바일 웹 화면을 Capacitor로 감싸 iOS·Android 앱을 만들고, Android APK는 GitHub Actions가 push마다 빌드해요.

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
