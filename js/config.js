/* =========================================================================
   대신탁송 사이트 설정 — js/config.js
   -------------------------------------------------------------------------
   이 파일의 값만 바꾸면 사이트 전체(전화번호·요금·보험표·접수 설정)에
   자동으로 반영됩니다. (js/app.js 가 [data-cfg] 요소에 채워 넣습니다.)

   * 기존 사이트(maehaeng/index.html)에서 확인한 실제 값
   * [추후 확인] 이라고 표시한 값은 아직 확인되지 않은 항목입니다.
     비워 두면 "상담 시 안내 / 상담 시 증권 안내" 로 표시됩니다.
   ========================================================================= */
window.DAESHIN_CONFIG = {
  /* 상호 · 브랜드 */
  brand: {
    name: "대신탁송",
    nameFull: "주식회사 대신탁송",
    english: "DAESHIN TAKSONG",
    tagline: "전국 차량탁송, 믿고 맡기는 대신탁송"
  },

  /* 연락처 — 기존 사이트(maehaeng) 푸터의 실제 값 */
  contact: {
    phoneDisplay: "010-7759-0652",   // 화면 표시용
    phoneDial: "+821077590652",       // tel: 링크용
    smsNumber: "01077590652",         // sms: 링크용
    fax: "031-319-0630",
    email: "sdsksdsf@naver.com",
    kakaoChannel: ""                  // [추후 확인] 카카오톡 채널 ID (예: "daeshin")
  },

  /* 사업자 정보 — 기존 사이트(maehaeng) 푸터의 실제 값 */
  company: {
    ceo: "신동혁",
    bizNumber: "302-87-00590",
    address: "경기도 시흥시 중심상가로 146, 502호(정왕동 한일프라자)",
    copyrightYear: "2025",
    foundedYear: ""                   // [추후 확인] 예: "2015" — 넣으면 푸터에 "SINCE 2015" 표시
  },

  /* 견적 안내 — 요금은 차종·구간별 맞춤 상담으로 안내 */
  pricing: {
    note: "실제 요금은 차종·차량 상태·도로 상황에 따라 달라질 수 있습니다."
  },

  /* 보험 보상 한도 — [추후 확인]
     rows[i].limit 에 확인된 한도를 적으면 그대로 표에 표시됩니다.
     비어 있으면 insurance.emptyText 가 표시됩니다. */
  insurance: {
    emptyText: "상담 시 증권 안내",
    rows: [
      { coverage: "대인배상", limit: "" },
      { coverage: "대물배상", limit: "" },
      { coverage: "자기차량손해", limit: "" },
      { coverage: "자기신체사고", limit: "" }
    ],
    notice: "보험 가입 내역과 보상 한도는 상담 시 보험 증권으로 확인하실 수 있습니다."
  },

  /* 과태료 · 범칙금 처리 원칙 — [추후 확인]
     rows[i].detail 을 채우면 표에 표시되고, 비어 있으면 fines.emptyText 가 표시됩니다. */
  fines: {
    emptyText: "상담 시 안내",
    rows: [
      { item: "과태료·범칙금 발생 시", detail: "" },
      { item: "선지급(보전) 여부", detail: "" }
    ],
    notice: "과태료·범칙금 처리 기준은 상담 시 안내해 드립니다."
  },

  /* 온라인 접수 자동 전송 (선택) — 비워 두면 문자·전화·복사로만 동작
     [추후 확인] Google Apps Script 웹앱 URL / Google Form 응답 URL */
  form: {
    gasEndpoint: "",
    googleFormUrl: ""
  },

  /* 카카오맵 경로 검색 URL 템플릿 (참고용 — 현 사이트 화면에는 미사용) */
  kakaoMapUrl: "https://map.kakao.com/?sName={start}&eName={end}"
};
