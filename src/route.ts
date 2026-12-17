// 모든 값은 예시입니다. 실제 서울역의 구조·거리·엘리베이터 위치·시간표가 아닙니다.
// 실제 역 데이터 연동은 이번 범위에서 일부러 뺐습니다 (README 참고).

export type Step = {
  id: string
  floor: string
  title: string
  meters: number
  elevator: boolean
  look: string[]
  trap?: string
  seat?: string
  /** 엘리베이터가 멈췄을 때 돌아가는 길 (예시). 없으면 역무원 도움으로 넘긴다. */
  alt?: { title: string; extraSec: number }
}

/** 지팡이를 짚고 천천히 걷는 속도 가정 (예시). 기존 길찾기 앱의 보행 가정보다 느리게 잡았다. */
export const PACE_M_PER_SEC = 0.6
/** 엘리베이터 한 번에 기다리고 타고 내리는 시간 가정 (예시). */
export const ELEVATOR_SEC = 90
/** 예시 시나리오: 화면을 연 순간 열차 출발까지 남은 시간. */
export const START_MINUTES_TO_DEPARTURE = 20

export const TRAIN = { name: "KTX 부산행 (예시)", platform: "7번", car: "8호차" }

export const STEPS: Step[] = [
  {
    id: "s1",
    floor: "지하 2층 · 1호선 승강장",
    title: "승강장 가운데로 걸어가 엘리베이터 ①을 찾으세요",
    meters: 50,
    elevator: false,
    look: ["파란 바탕에 엘리베이터 그림 표지", "노란 기둥 번호 5-2"],
    trap: "내리자마자 계단이 보여도 올라가지 마세요. 엘리베이터는 승강장 가운데에 있어요.",
    seat: "엘리베이터 옆 의자",
  },
  {
    id: "s2",
    floor: "엘리베이터 ①",
    title: "엘리베이터 ①을 타고 ‘B1 대합실’ 버튼을 누르세요",
    meters: 0,
    elevator: true,
    look: ["버튼 옆 ‘B1 대합실 · 기차 타는 곳’ 글자"],
    trap: "‘1층 · 출구’ 버튼을 누르면 역 밖으로 나가요.",
    alt: { title: "승강장 끝(10-4 기둥 쪽) 엘리베이터 ①-2를 타세요", extraSec: 180 },
  },
  {
    id: "s3",
    floor: "지하 1층 · 대합실",
    title: "‘기차 타는 곳’ 표지를 따라 곧장 걸으세요",
    meters: 150,
    elevator: false,
    look: ["오른쪽 편의점", "개찰구 (교통카드를 찍고 나가요)"],
    trap: "갈림길에서 ‘에스컬레이터’ 표지가 먼저 보여요. 따라가지 말고 오른쪽 엘리베이터 ②로 가세요.",
    seat: "편의점 앞 의자",
  },
  {
    id: "s4",
    floor: "엘리베이터 ②",
    title: "엘리베이터 ②를 타고 ‘2층 맞이방’ 버튼을 누르세요",
    meters: 0,
    elevator: true,
    look: ["엘리베이터 앞 ‘맞이방 · KTX’ 안내"],
    alt: { title: "개찰구 왼쪽 끝 장애인 화장실 옆 엘리베이터 ②-2를 타세요", extraSec: 240 },
  },
  {
    id: "s5",
    floor: "2층 · 맞이방",
    title: "큰 전광판에서 내 열차의 타는 곳 번호를 확인하세요",
    meters: 30,
    elevator: false,
    look: ["천장 쪽 큰 전광판", `예시 열차는 타는 곳 ${"7번"}`],
    trap: "전광판 아래 에스컬레이터로 내려가지 마세요. 타는 곳마다 엘리베이터 ③이 따로 있어요.",
    seat: "전광판 맞은편 대기 의자",
  },
  {
    id: "s6",
    floor: "엘리베이터 ③ → 7번 타는 곳",
    title: "타는 곳 7번 엘리베이터 ③으로 내려가 8호차 표시를 찾으세요",
    meters: 80,
    elevator: true,
    look: ["바닥의 호차 번호 표시", "열차 옆면의 ‘8’"],
  },
]

/** 지금 눈에 보이는 것 → 몇 번째 단계에 있는지. 길을 잃었을 때 스스로 자리를 찾는 데 쓴다. */
// 매칭 규칙: 한 장소에서만 보이는 것을 고르게 하고, 헷갈릴 수 있는 것(엘리베이터 문)은
// 함께 보이는 ‘구별 단서’로 나눈다. 고르면 그 단계의 처음으로 자리를 옮긴다.
export const LANDMARKS: { label: string; clue: string; stepIndex: number }[] = [
  { label: "선로와 지하철, 노란 기둥", clue: "바닥에 ‘1호선’ 글자. 지하 2층 승강장이에요.", stepIndex: 0 },
  { label: "엘리베이터 문, 옆에 ‘B2’ 층 표시", clue: "지하 승강장의 엘리베이터 ①이에요.", stepIndex: 1 },
  { label: "편의점과 개찰구", clue: "지하 1층 대합실에만 있어요.", stepIndex: 2 },
  { label: "엘리베이터 문, 앞에 ‘맞이방 · KTX’ 안내", clue: "대합실 끝의 엘리베이터 ②예요.", stepIndex: 3 },
  { label: "천장에 매달린 큰 전광판", clue: "2층 맞이방에만 있어요.", stepIndex: 4 },
  { label: "기차가 서 있는 승강장", clue: "KTX 타는 곳이에요. 바닥의 호차 번호를 찾으세요.", stepIndex: 5 },
]

export function stepSeconds(s: Step, broken: ReadonlySet<string> = new Set()) {
  const base = s.meters / PACE_M_PER_SEC + (s.elevator ? ELEVATOR_SEC : 0)
  return base + (broken.has(s.id) && s.alt ? s.alt.extraSec : 0)
}

export function remainingRouteSeconds(fromIndex: number, broken: ReadonlySet<string> = new Set()) {
  return STEPS.slice(fromIndex).reduce((sum, s) => sum + stepSeconds(s, broken), 0)
}

export function fmtMin(sec: number) {
  return Math.max(0, Math.ceil(sec / 60))
}
