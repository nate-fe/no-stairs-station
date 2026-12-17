import { useEffect, useMemo, useState } from "react"
import {
  AlertTriangle,
  ArrowDownUp,
  Armchair,
  CheckCircle2,
  Clock,
  Construction,
  Eye,
  HelpCircle,
  MapPin,
  TrainFront,
  Undo2,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import {
  LANDMARKS,
  STEPS,
  START_MINUTES_TO_DEPARTURE,
  TRAIN,
  fmtMin,
  remainingRouteSeconds,
  stepSeconds,
} from "@/route"

type Level = "ok" | "hurry" | "late"

function levelOf(slackSec: number): Level {
  if (slackSec < 0) return "late"
  if (slackSec < 5 * 60) return "hurry"
  return "ok"
}

const LEVEL_STYLE: Record<Level, string> = {
  ok: "border-amber-600 bg-amber-50 text-amber-950",
  hurry: "border-orange-700 bg-orange-50 text-orange-950",
  late: "border-red-700 bg-red-50 text-red-950",
}

export default function App() {
  // 예시 시계: 실제 시각이 아니라 '출발까지 남은 초'를 줄여 간다.
  const [toDeparture, setToDeparture] = useState(START_MINUTES_TO_DEPARTURE * 60)
  const [current, setCurrent] = useState(0) // 지금 하고 있는 단계. STEPS.length 면 도착.
  const [open, setOpen] = useState<string[]>([STEPS[0].id])
  const [lostOpen, setLostOpen] = useState(false)
  const [helpCard, setHelpCard] = useState(false)
  // 멈춘 엘리베이터가 있는 단계. 대안 길이 있으면 그 시간만큼 남은 길이 늘어난다.
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set())
  // 길을 잃었을 때 고른 것. 어떤 단서로 어느 단계라고 판단했는지 보여 준다.
  const [located, setLocated] = useState<(typeof LANDMARKS)[number] | null>(null)

  const arrived = current >= STEPS.length

  useEffect(() => {
    if (arrived) return
    const t = setInterval(() => setToDeparture((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [arrived])

  const routeSec = remainingRouteSeconds(current, broken)
  const slack = toDeparture - routeSec
  const level = levelOf(slack)
  const step = STEPS[current]
  const progress = Math.round((current / STEPS.length) * 100)

  const firstTrap = useMemo(
    () => STEPS.slice(current).find((s) => s.trap),
    [current],
  )

  function toggleBroken(id: string) {
    setBroken((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function goTo(index: number) {
    setLocated(null)
    setCurrent(index)
    if (index < STEPS.length) setOpen([STEPS[index].id])
  }

  return (
    <div className="min-h-svh bg-neutral-100 text-neutral-950">
      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pt-4 pb-28">
        {/* 1. 처음 3초: 놓치면 안 되는 경고 */}
        {arrived ? (
          <Alert className="border-2 border-emerald-700 bg-emerald-50 px-4 py-4 text-emerald-950">
            <CheckCircle2 className="size-6!" />
            <AlertTitle className="text-xl font-bold">
              {TRAIN.platform} 타는 곳, {TRAIN.car} 앞에 도착했어요
            </AlertTitle>
            <AlertDescription className="text-base text-pretty text-emerald-950">
              계단 없이 왔어요. 출발까지 약 {fmtMin(toDeparture)}분 남았어요.
            </AlertDescription>
          </Alert>
        ) : (
          <Alert
            aria-live="polite"
            className={`border-2 px-4 py-4 ${LEVEL_STYLE[level]}`}
          >
            <AlertTriangle className="size-6!" />
            <AlertTitle className="text-xl leading-snug font-bold">
              {level === "late"
                ? "계단 없는 길로는 이 열차를 놓쳐요"
                : firstTrap?.trap ?? "계단·에스컬레이터 표지를 따라가지 마세요"}
            </AlertTitle>
            <AlertDescription className="mt-2 text-base text-pretty text-current">
              {level === "late" ? (
                <>
                  남은 길은 약 {fmtMin(routeSec)}분, 출발은 {fmtMin(toDeparture)}분 뒤예요.
                  아래 <b>‘역무원에게 보이기’</b>를 눌러 도움을 받으세요.
                </>
              ) : (
                <>
                  계단 없는 길 약 <b>{fmtMin(routeSec)}분</b> · 출발까지{" "}
                  <b>{fmtMin(toDeparture)}분</b> ·{" "}
                  {level === "hurry"
                    ? `여유 ${fmtMin(slack)}분뿐이에요. 쉬지 말고 가세요.`
                    : `여유 ${fmtMin(slack)}분. 의자에서 쉬어 가도 돼요.`}
                </>
              )}
            </AlertDescription>
          </Alert>
        )}

        <header className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="h-6 px-2.5 text-sm">
              <TrainFront /> {TRAIN.name}
            </Badge>
            <Badge variant="outline" className="h-6 border-neutral-500 px-2.5 text-sm text-neutral-800">
              예시 역 · 가상 데이터
            </Badge>
          </div>
          <h1 className="text-2xl leading-tight font-bold tracking-tight">
            계단 없이 KTX 타는 곳까지
          </h1>
          <p className="text-base text-neutral-700">
            1호선에서 내린 지금부터, 엘리베이터만 타고 가는 길이에요.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <Progress value={progress} className="flex-1 [&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-track]]:bg-neutral-300 [&_[data-slot=progress-indicator]]:bg-emerald-700" aria-label="진행" />
            <span className="text-sm font-medium text-neutral-800 tabular-nums">
              {Math.min(current, STEPS.length)}/{STEPS.length}
            </span>
          </div>
        </header>

        {located && !arrived && (
          <Alert className="border-2 border-sky-700 bg-sky-50 px-4 py-3 text-sky-950">
            <MapPin className="size-5!" />
            <AlertTitle className="text-base font-bold">
              ‘{located.label}’이 보인다면 {located.stepIndex + 1}단계예요
            </AlertTitle>
            <AlertDescription className="text-base text-pretty text-sky-950">
              구별 단서: {located.clue} 아래 ‘지금 할 일’부터 이어 가세요.
            </AlertDescription>
          </Alert>
        )}

        {/* 2. 지금 할 일 */}
        {!arrived && (
          <Card className="border-2 border-neutral-900 py-5">
            <CardHeader className="px-5">
              <CardDescription className="flex items-center gap-1.5 text-sm font-medium text-neutral-700">
                <MapPin className="size-4" /> 지금 할 일 · {step.floor}
              </CardDescription>
              <CardTitle className="text-xl leading-snug font-bold">
                {broken.has(step.id) && step.alt ? step.alt.title : step.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 px-5 text-base">
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-neutral-800">
                <span className="flex items-center gap-1">
                  <Clock className="size-4" /> 약 {fmtMin(stepSeconds(step, broken))}분
                </span>
                {step.meters > 0 && <span>{step.meters}m</span>}
                {step.elevator && (
                  <span className="flex items-center gap-1">
                    <ArrowDownUp className="size-4" /> 엘리베이터
                  </span>
                )}
              </div>
              <div>
                <p className="flex items-center gap-1.5 font-semibold">
                  <Eye className="size-4" /> 이게 보이면 맞게 온 거예요
                </p>
                <ul className="mt-1 list-disc pl-6 text-neutral-800">
                  {step.look.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </div>
              {step.seat && (
                <p className="flex items-center gap-1.5 text-neutral-800">
                  <Armchair className="size-4" /> 쉬어 갈 곳: {step.seat}
                </p>
              )}
              {step.elevator && broken.has(step.id) && (
                <Alert className="border-red-700 bg-red-50 px-3 py-3 text-red-950">
                  <Construction className="size-5!" />
                  <AlertTitle className="text-base font-bold">
                    {step.alt
                      ? `멈춘 엘리베이터 대신 돌아가는 길: 약 ${fmtMin(step.alt.extraSec)}분 더 걸려요`
                      : "돌아갈 엘리베이터가 없어요"}
                  </AlertTitle>
                  <AlertDescription className="text-base text-pretty text-red-950">
                    {step.alt
                      ? "맨 위 경고의 남은 시간도 다시 계산했어요. 계단·에스컬레이터로 가지 마세요."
                      : "아래 ‘역무원에게 보이기’를 눌러 도움을 받으세요. 계단·에스컬레이터로 가지 마세요."}
                  </AlertDescription>
                </Alert>
              )}
              {step.elevator && (
                <Button
                  variant="outline"
                  className="h-11 self-start border-red-700 text-base text-red-800"
                  onClick={() => toggleBroken(step.id)}
                  aria-pressed={broken.has(step.id)}
                >
                  <Construction />
                  {broken.has(step.id) ? "엘리베이터가 다시 움직여요" : "엘리베이터가 멈춰 있어요"}
                </Button>
              )}
            </CardContent>
            <CardFooter className="flex gap-2 border-t-0 bg-transparent px-5">
              <Button size="lg" className="h-12 flex-1 text-base" onClick={() => goTo(current + 1)}>
                여기까지 왔어요
              </Button>
              {current > 0 && (
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 text-base"
                  onClick={() => goTo(current - 1)}
                  aria-label="이전 단계로"
                >
                  <Undo2 />
                </Button>
              )}
            </CardFooter>
          </Card>
        )}

        {/* 3. 둘러보기: 남은 길 전체 */}
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">길 전체 둘러보기</h2>
          <p className="text-sm text-neutral-700">
            단계를 눌러 미리 보세요. 함정(계단·에스컬레이터로 빠지는 곳)은 빨간 글자예요.
          </p>
          <Card className="py-1">
            <CardContent className="px-4">
              <Accordion value={open} onValueChange={(v) => setOpen(v as string[])}>
                {STEPS.map((s, i) => {
                  const done = i < current
                  const now = i === current
                  return (
                    <AccordionItem key={s.id} value={s.id}>
                      <AccordionTrigger className="py-3 text-base">
                        <span className="flex items-start gap-3 text-left">
                          <span
                            className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                              done
                                ? "bg-emerald-700 text-white"
                                : now
                                  ? "bg-neutral-900 text-white"
                                  : "bg-neutral-200 text-neutral-800"
                            }`}
                          >
                            {done ? "✓" : i + 1}
                          </span>
                          <span className={done ? "text-neutral-600 line-through" : ""}>
                            {s.title}
                          </span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="flex flex-col gap-2 pl-9 text-base">
                        <p className="text-neutral-700">
                          {s.floor} · 약 {fmtMin(stepSeconds(s, broken))}분
                        </p>
                        <p>
                          <span className="font-semibold">보이는 것:</span> {s.look.join(", ")}
                        </p>
                        {s.trap && (
                          <p className="font-medium text-red-800">
                            <AlertTriangle className="mr-1 inline size-4 align-[-2px]" />
                            {s.trap}
                          </p>
                        )}
                        {s.elevator && (
                          <p className="text-neutral-800">
                            <span className="font-semibold">멈췄을 때:</span>{" "}
                            {s.alt ? `${s.alt.title} (약 ${fmtMin(s.alt.extraSec)}분 더)` : "대안 엘리베이터 없음 → 역무원 도움"}
                          </p>
                        )}
                        {!now && !arrived && (
                          <Button
                            variant="outline"
                            className="h-10 self-start text-sm"
                            onClick={() => goTo(i)}
                          >
                            지금 여기 있어요
                          </Button>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  )
                })}
              </Accordion>
            </CardContent>
          </Card>
        </section>

        {/* 4. 화면에 대한 설명과 범위 */}
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">이 화면에 대해</h2>
          <Card className="py-1">
            <CardContent className="px-4">
              <Accordion>
                <AccordionItem value="who">
                  <AccordionTrigger className="text-base">누구의 어떤 순간인가요</AccordionTrigger>
                  <AccordionContent className="text-base text-neutral-800">
                    지팡이를 짚어 계단을 못 오르는 70대 어르신이, KTX 출발 20분 전 서울역
                    같은 큰 환승역의 1호선 승강장에 처음 내린 순간입니다. 가장 먼저 보이는
                    계단·에스컬레이터를 따라가다 되돌아오는 사이 열차를 놓칩니다.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="diff">
                  <AccordionTrigger className="text-base">지도 앱과 무엇이 다른가요</AccordionTrigger>
                  <AccordionContent className="text-base text-neutral-800">
                    지도 앱은 가장 빠른 길(대개 계단·에스컬레이터)과 성인 보행 속도로 시간을
                    잽니다. 엘리베이터는 따로 표시만 될 뿐 이어진 길이 아닙니다. 이 화면은
                    엘리베이터만 잇는 길 하나를 느린 걸음(초당 0.6m, 가정)과 엘리베이터
                    대기(1회 90초, 가정)로 재고, 남은 시간과 비교해 경고를 바꿉니다. 지도
                    대신 ‘이게 보이면 맞게 온 것’과 ‘빠지기 쉬운 함정’을 보여 줍니다.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="fail">
                  <AccordionTrigger className="text-base">일이 틀어졌을 때</AccordionTrigger>
                  <AccordionContent className="text-base text-neutral-800">
                    <b>엘리베이터가 멈추면</b> 그 단계에서 ‘엘리베이터가 멈춰 있어요’를 누르세요.
                    돌아가는 엘리베이터(예시)와 늘어난 시간을 보여 주고 맨 위 경고를 다시 계산합니다.
                    대안이 없으면 역무원에게 보일 카드로 넘깁니다. <b>시간이 모자라면</b> 경고가
                    ‘놓쳐요’로 바뀌고 같은 카드를 안내합니다. <b>느린 회선·저사양 폰</b>: 길 정보는
                    모두 앱 안에 들어 있어(약 120KB) 한 번 열린 뒤에는 역 안에서 전파가 끊겨도
                    그대로 동작하고, 애니메이션·지도 그림 없이 글자로만 안내합니다.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="verify">
                  <AccordionTrigger className="text-base">실제로 덜 헤매는지 어떻게 확인하나요</AccordionTrigger>
                  <AccordionContent className="flex flex-col gap-2 text-base text-neutral-800">
                    <p>
                      아직 검증하지 않은 <b>가설</b>입니다. 예시 데이터라 실제 역에서 쓴 결과는 없습니다.
                    </p>
                    <p>
                      <b>방법:</b> 보행 보조기를 쓰는 65세 이상 5명이 같은 경로를 (가) 지도 앱
                      (나) 이 화면으로 걷습니다. 잘못 든 횟수, 타는 곳 도착까지 걸린 시간, 도움을
                      청한 횟수를 잽니다.
                    </p>
                    <p>
                      <b>실패 판정:</b> (나)에서 5명 중 2명 이상이 계단·에스컬레이터 쪽으로 한 번
                      이상 잘못 들거나, (가)보다 도착이 빨라지지 않으면 실패로 봅니다. 경고가
                      ‘여유 있음’이라 했는데 출발 뒤 도착한 사람이 1명이라도 있으면 시간 가정(초당
                      0.6m, 엘리베이터 90초)을 고칩니다.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="scope">
                  <AccordionTrigger className="text-base">하지 않는 것 · 한계</AccordionTrigger>
                  <AccordionContent className="text-base text-neutral-800">
                    실제 역 데이터는 연동하지 않았습니다. 역 구조·거리·엘리베이터 번호·타는 곳·
                    시간은 모두 <b>예시</b>이며 실제 서울역과 다릅니다. 엘리베이터 고장 정보,
                    다른 노선·다른 역, 실내 위치 측정도 다루지 않습니다. 남은 시간은 화면을
                    연 순간을 ‘출발 20분 전’으로 두고 줄어듭니다.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
          <Button
            variant="ghost"
            className="h-10 self-start text-sm text-neutral-700"
            onClick={() => setToDeparture((s) => Math.max(0, s - 180))}
          >
            <Clock /> 데모: 시간 3분 지나게 하기
          </Button>
        </section>
      </main>

      {/* 5. 길을 잃었을 때: 늘 손이 닿는 아래쪽 */}
      <div className="fixed inset-x-0 bottom-0 border-t bg-white/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-md gap-2">
          <Dialog open={lostOpen} onOpenChange={setLostOpen}>
            <DialogTrigger
              render={
                <Button size="lg" variant="secondary" className="h-12 flex-1 text-base" />
              }
            >
              <HelpCircle /> 여기가 어디죠?
            </DialogTrigger>
            <DialogContent className="max-h-[85svh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-lg">지금 무엇이 보이세요?</DialogTitle>
                <DialogDescription className="text-base">
                  고르면 그 자리에서 할 일을 알려 드려요.
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-2">
                {LANDMARKS.map((l) => (
                  <Button
                    key={l.label}
                    variant="outline"
                    className="h-auto min-h-12 flex-col items-start gap-0.5 py-2 text-left text-base whitespace-normal"
                    onClick={() => {
                      goTo(l.stepIndex)
                      setLocated(l)
                      setLostOpen(false)
                    }}
                  >
                    <span className="font-semibold">{l.label}</span>
                    <span className="text-sm font-normal text-neutral-700">{l.clue}</span>
                  </Button>
                ))}
                <Separator className="my-1" />
                <Button
                  variant="outline"
                  className="h-12 justify-start text-base"
                  onClick={() => {
                    setLostOpen(false)
                    setHelpCard(true)
                  }}
                >
                  이 중에 없어요
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={helpCard} onOpenChange={setHelpCard}>
            <DialogTrigger
              render={<Button size="lg" variant="outline" className="h-12 flex-1 text-base" />}
            >
              역무원에게 보이기
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="text-lg">이 화면을 역무원에게 보여 주세요</DialogTitle>
              </DialogHeader>
              <p className="rounded-lg bg-neutral-900 p-4 text-2xl leading-snug font-bold text-white">
                계단을 못 올라요. 엘리베이터로 {TRAIN.platform} 타는 곳({TRAIN.car})까지
                가는 길을 알려 주세요.
              </p>
              <p className="text-base text-neutral-800">
                열차: {TRAIN.name} · 출발까지 약 {fmtMin(toDeparture)}분
              </p>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  )
}
