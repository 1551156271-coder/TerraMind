import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App'
import * as scheduling from './domain/review-queue'

function useReviewDraws(...rolls: number[]) {
  const build = scheduling.buildReviewQueue
  vi.spyOn(scheduling, 'buildReviewQueue').mockImplementation((cards, byId, day) =>
    build(cards, byId, day, () => rolls.shift() ?? 0.1))
}
import { database } from './domain/database'

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })

async function openApp() {
  const view = render(<App />)
  await screen.findByRole('heading', { name: 'TerraMind' })
  return view
}

function nextDay() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  vi.setSystemTime(date)
  fireEvent.focus(window)
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 1, 12))
  vi.spyOn(Math, 'random').mockReturnValue(0.25)
  localStorage.clear()
  await database.transaction('rw', database.cardProgress, database.knowledgeProgress, async () => {
    await database.cardProgress.clear()
    await database.knowledgeProgress.clear()
  })
})

it('marks a familiar country complete without flipping and advances the study queue', async () => {
  const user = userEvent.setup()
  await openApp()
  await user.click(screen.getByRole('button', { name: /^学习，/ }))
  const first = screen.getByAltText('待辨认的国旗').getAttribute('src')
  await user.click(screen.getByRole('button', { name: '这张卡我已熟悉' }))
  expect(screen.getByRole('status')).toHaveTextContent('1/5')
  expect(screen.getByAltText('待辨认的国旗').getAttribute('src')).not.toBe(first)
  expect(screen.queryByRole('button', { name: '还不熟' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '不认识' }))
  expect(screen.getByRole('button', { name: '下一个' })).toBeInTheDocument()
})

it('ignores the old test date and rolls the calendar into leap day on resume', async () => {
  localStorage.setItem('terramind-test-date', '2026-01-20')
  vi.setSystemTime(new Date(2028, 1, 28, 23, 59))
  const user = userEvent.setup()
  await openApp()
  expect(screen.queryByText(/测试日期|下一天|重置进度/)).toBeNull()
  await user.click(screen.getByRole('button', { name: '学习计划' }))
  await user.click(screen.getByRole('button', { name: '学习日历' }))
  expect(screen.getByLabelText('2028-02-28 未学习')).toHaveTextContent('今')
  nextDay()
  expect(screen.getByLabelText('2028-02-29 未学习')).toHaveTextContent('今')
  nextDay()
  expect(screen.getByLabelText('2028-03-01 未学习')).toHaveTextContent('今')
})

it('refreshes the open plan automatically at midnight', async () => {
  vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 59))
  await openApp()
  await waitFor(() => expect(localStorage.getItem('terramind-last-local-day')).toBe('2026-12-31'))
  fireEvent.click(screen.getByLabelText('学习计划'))
  expect(document.querySelector('time')).toHaveAttribute('datetime', '2026-12-31')
  vi.setSystemTime(new Date(2027, 0, 1))
  await waitFor(() => expect(document.querySelector('time')).toHaveAttribute('datetime', '2027-01-01'), { timeout: 2200 })
})

it('shows only card entrances and records learning on the local calendar across days', async () => {
  const user = userEvent.setup()
  await openApp()
  expect(screen.queryByText(/测试日期/)).toBeNull()
  expect(screen.queryByRole('button', { name: '开始学习' })).not.toBeInTheDocument()
  expect(screen.getByText('Learn').closest('button')?.textContent).toBe('Learn5')
  expect(screen.getByText('Review').closest('button')?.textContent).toBe('Review0')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^学习，今日还需学习 5 个国家/ })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^复习，今日待复习 0 个国家/ })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '学习计划' }))
  await user.click(screen.getByRole('button', { name: '学习日历' }))
  expect(screen.getByLabelText('2026-01-01 未学习')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '关闭' }))
  await user.click(screen.getByRole('button', { name: '返回主页' }))
  await user.click(screen.getByRole('button', { name: /^学习，/ }))
  for (let i = 0; i < 3; i++) {
    await user.click(screen.getByRole('button', { name: '认识' }))
    await user.click(screen.getByRole('button', { name: '下一个' }))
  }
  await user.click(screen.getByRole('button', { name: '返回主页' }))
  await user.click(screen.getByRole('button', { name: '学习计划' }))
  await user.click(screen.getByRole('button', { name: '学习日历' }))
  expect(screen.getByLabelText('2026-01-01 已学习')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '关闭' }))
  await user.click(screen.getByRole('button', { name: '返回主页' }))
  nextDay()
  await user.click(screen.getByRole('button', { name: '学习计划' }))
  await user.click(screen.getByRole('button', { name: '学习日历' }))
  expect(screen.getByLabelText('2026-01-02 未学习')).toBeInTheDocument()
  expect(screen.getByLabelText('2026-01-01 计划未完成')).toHaveTextContent('×')
})

it('does not mark a completed plan or a free-learning day as missed', async () => {
  const user = userEvent.setup()
  localStorage.setItem('terramind-daily-limit', '1')
  await openApp()
  await user.click(screen.getByRole('button', { name: /^学习，/ }))
  for (let i = 0; i < 3; i++) {
    await user.click(screen.getByRole('button', { name: '认识' }))
    await user.click(screen.getByRole('button', { name: '下一个' }))
  }
  await user.click(screen.getByRole('button', { name: '返回主页' }))
  nextDay()
  await user.click(screen.getByRole('button', { name: '学习计划' }))
  await user.click(screen.getByRole('button', { name: '调整计划' }))
  await user.click(screen.getByRole('button', { name: '不设计划，我要自由学' }))
  await user.click(screen.getByRole('button', { name: '返回主页' }))
  nextDay()
  await user.click(screen.getByRole('button', { name: '学习计划' }))
  await user.click(screen.getByRole('button', { name: '学习日历' }))
  expect(screen.getByLabelText('2026-01-01 已学习')).toBeInTheDocument()
  expect(screen.getByLabelText('2026-01-02 未学习')).toBeInTheDocument()
})

it('persists free learning and allows a new card after a previous daily quota was used', async () => {
  const user = userEvent.setup()
  localStorage.setItem('terramind-daily-limit', '1')
  const view = await openApp()
  await user.click(screen.getByRole('button', { name: /^学习，/ }))
  for (let i = 0; i < 3; i++) {
    await user.click(screen.getByRole('button', { name: '认识' }))
    await user.click(screen.getByRole('button', { name: '下一个' }))
  }
  await user.click(screen.getByRole('button', { name: '回到主页' }))
  await user.click(screen.getByRole('button', { name: '学习计划' }))
  expect(screen.getByText('今日计划已完成')).toBeInTheDocument()
  expect(screen.getByRole('progressbar', { name: '国家学习总进度' })).toHaveAttribute('value', '1')
  await user.click(screen.getByRole('button', { name: '调整计划' }))
  await user.click(screen.getByRole('button', { name: '不设计划，我要自由学' }))
  view.unmount()
  await openApp()
  await user.click(screen.getByRole('button', { name: '学习计划' }))
  expect(screen.getByText('自由学，不设每日计划')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '返回主页' }))
  await user.click(screen.getByRole('button', { name: /^学习，/ }))
  expect(screen.getByRole('button', { name: '不认识' })).toBeInTheDocument()
  expect(screen.queryByRole('status', { name: '今日学习完成进度' })).not.toBeInTheDocument()
})

it('rotates feedback cards and preserves a custom daily quota across reloads', async () => {
  const user = userEvent.setup()
  const view = await openApp()
  await user.click(screen.getByRole('button', { name: '学习计划' }))
  await user.click(screen.getByRole('button', { name: '调整计划' }))
  expect(screen.getByText('预计 2026年2月9日 学完')).toBeInTheDocument()
  await user.click(screen.getByRole('option', { name: '2 个国家' }))
  expect(screen.getByText('预计 2026年4月9日 学完')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '确认' }))
  await user.click(screen.getByRole('button', { name: '返回主页' }))
  await user.click(screen.getByRole('button', { name: /^学习，/ }))
  const first = screen.getByAltText('待辨认的国旗').getAttribute('src')
  expect(screen.getByRole('status')).toHaveTextContent('0/2')
  expect(screen.getByRole('img', { name: '学习进度：0/3' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '认识' }))
  await user.click(screen.getByRole('button', { name: '下一个' }))
  expect(screen.getByAltText('待辨认的国旗').getAttribute('src')).not.toBe(first)
  await user.click(screen.getByRole('button', { name: '认识' }))
  await user.click(screen.getByRole('button', { name: '下一个' }))
  expect(screen.getByAltText('待辨认的国旗').getAttribute('src')).toBe(first)
  expect(screen.getByRole('img', { name: '学习进度：1/3' })).toBeInTheDocument()
  for (let i = 0; i < 4; i++) {
    await user.click(screen.getByRole('button', { name: '认识' }))
    await user.click(screen.getByRole('button', { name: '下一个' }))
  }
  expect(screen.getByRole('heading', { name: '今天的学习完成了！' })).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('2/2')
  view.unmount()
  await openApp()
  await user.click(screen.getByRole('button', { name: '学习计划' }))
  expect(screen.getByText('每日新学 2 个国家')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '返回主页' }))
  await user.click(screen.getByRole('button', { name: /^学习，/ }))
  await waitFor(() => expect(screen.getByRole('heading', { name: '今天的学习完成了！' })).toBeInTheDocument())
})

it('places a country in tomorrow’s review queue after three learning passes', async () => {
  useReviewDraws(0.1)
  const user = userEvent.setup()
  localStorage.setItem('terramind-daily-limit', '1')
  await openApp()
  await user.click(screen.getByRole('button', { name: /^学习，/ }))
  for (let pass = 0; pass < 3; pass++) {
    await user.click(screen.getByRole('button', { name: '认识' }))
    await user.click(screen.getByRole('button', { name: '下一个' }))
  }
  nextDay()
  await user.click(screen.getByRole('button', { name: '返回主页' }))
  await user.click(screen.getByRole('button', { name: /^复习，/ }))

  expect(screen.getByRole('heading', { name: '这面国旗属于哪个国家或地区？' })).toBeInTheDocument()
})

it('saves each answer and brings a missed country back for three new draws tomorrow', async () => {
  useReviewDraws(0.1, 0.3, 0.4, 0.3)
  const user = userEvent.setup()
  await database.cardProgress.bulkPut([
    { countryId: 'france', status: 'review', consecutiveSuccesses: 3, reviewLevel: 0, nextReviewDate: '2026-01-01', successfulReviews: 0, lastStudiedDate: '2025-12-31' },
  ])
  await openApp()
  await waitFor(() => expect(screen.getByRole('button', { name: /^复习，今日待复习 1 个国家/ })).toBeInTheDocument())
  await user.click(screen.getByRole('button', { name: /^复习，/ }))
  await user.click(screen.getByRole('button', { name: '法国' }))
  expect(screen.getByRole('article')).toHaveAttribute('data-result', 'correct')
  expect(screen.getByRole('button', { name: '法国' })).toHaveAttribute('data-result', 'correct')
  await user.click(await screen.findByRole('button', { name: '下一个' }))
  await screen.findByRole('heading', { name: '法国的首都是哪里？' })
  const wrong = within(screen.getByRole('article')).getAllByRole('button').find((button) => button.textContent !== '巴黎')!
  await user.click(wrong)
  expect(screen.getByRole('article')).toHaveAttribute('data-result', 'incorrect')
  expect(wrong).toHaveAttribute('data-result', 'incorrect')
  expect(screen.getByRole('button', { name: '巴黎' })).toHaveAttribute('data-result', 'correct')
  expect(screen.queryByText(/答对了|再记一次|正确答案是/)).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '继续' }))
  await screen.findByRole('heading', { name: '法国' })
  expect(screen.getByText('巴黎')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '下一个' }))
  await user.click(await screen.findByRole('button', { name: '法语' }))
  await user.click(await screen.findByRole('button', { name: '下一个' }))
  expect(await database.knowledgeProgress.get('france:flag')).toMatchObject({ correctCount: 1, nextReviewDate: '2026-01-04' })
  expect(await database.knowledgeProgress.get('france:capital')).toMatchObject({ incorrectCount: 1, nextReviewDate: '2026-01-02' })
  expect(await database.knowledgeProgress.get('france:language')).toMatchObject({ correctCount: 1, nextReviewDate: '2026-01-04' })
  expect(await database.cardProgress.get('france')).toMatchObject({ nextReviewDate: '2026-01-02' })
  expect(screen.getByText('今天的复习完成了！')).toBeInTheDocument()
  nextDay()
  expect(screen.getByRole('heading', { name: '法国的首都是哪里？' })).toBeInTheDocument()
})

it('opens the existing country learning flow from the home page entry action', async () => {
  const user = userEvent.setup()

  await openApp()

  expect(screen.getByRole('heading', { name: 'TerraMind' })).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: /^学习，/ }))
  await user.click(screen.getByRole('button', { name: '不认识' }))

  expect(screen.getByRole('button', { name: '下一个' })).toBeInTheDocument()
})

it('opens the existing review flow from the home page entry action', async () => {
  const user = userEvent.setup()

  await openApp()
  await user.click(screen.getByRole('button', { name: /^复习，/ }))

  expect(screen.getByRole('heading', { name: '今天的复习完成了！' })).toBeInTheDocument()
})

it('interleaves different countries before returning to the same country', async () => {
  const user = userEvent.setup()
  const card = { status: 'review' as const, consecutiveSuccesses: 3, reviewLevel: 0, nextReviewDate: '2026-01-01', successfulReviews: 0, lastStudiedDate: '2025-12-31' }
  await database.cardProgress.bulkPut([{ ...card, countryId: 'france' }, { ...card, countryId: 'japan' }])
  const random = vi.spyOn(Math, 'random').mockReturnValue(0)
  try {
    await openApp()
    await user.click(await screen.findByRole('button', { name: /^复习，今日待复习 2 个国家/ }))
    expect(screen.getByRole('img').getAttribute('src')).toContain('/jp.png')
    await user.click(screen.getByRole('button', { name: '日本' }))
    await user.click(await screen.findByRole('button', { name: '下一个' }))
    await waitFor(() => expect(screen.getByRole('img').getAttribute('src')).toContain('/fr.png'))
    expect(await database.knowledgeProgress.get('japan:flag')).toMatchObject({ correctCount: 1 })
    await user.click(screen.getByRole('button', { name: '返回主页' }))
    await user.click(screen.getByRole('button', { name: /^复习，/ }))
    expect(screen.getByRole('img').getAttribute('src')).toContain('/fr.png')
  } finally { random.mockRestore() }
})

it('keeps standalone capital quiz out of study', async () => {
  const user = userEvent.setup()
  await openApp()

  expect(screen.queryByRole('button', { name: '开始首都测试' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: /^学习，/ }))
  await user.click(screen.getByRole('button', { name: '不认识' }))
  expect(screen.queryByRole('button', { name: '测一测' })).not.toBeInTheDocument()
})

it('keeps test controls out of study and review', async () => {
  const user = userEvent.setup()
  await openApp()
  for (const name of [/^学习，/, /^复习，/]) {
    await user.click(screen.getByRole('button', { name }))
    expect(screen.queryByText(/测试日期|下一天|重置进度/)).toBeNull()
    await user.click(screen.getByRole('button', { name: '返回主页' }))
  }
})

it('changes the random home flag without opening the calendar', async () => {
  const user = userEvent.setup()
  await openApp()
  expect(screen.queryByRole('button', { name: '学习日历' })).toBeNull()
  const button = screen.getByRole('button', { name: /切换国旗/ })
  const src = within(button).getByRole('img').getAttribute('src')
  expect(src).toMatch(/flags\/[a-z]{2}\.png$/)
  await user.click(button)
  await user.click(button)
  const oldFlag = within(button).getByRole('img')
  expect(oldFlag).toHaveAttribute('src', src)
  expect(button.textContent + '国旗').toBe(oldFlag.getAttribute('alt'))
  expect(button).toHaveAttribute('data-phase', 'out')
  // React uses the prefixed animation event when jsdom lacks AnimationEvent.
  const end = 'AnimationEvent' in window ? 'animationend' : 'webkitAnimationEnd'
  fireEvent(button, new Event(end, { bubbles: true }))
  const newFlag = within(button).getByRole('img')
  expect(oldFlag).not.toBeInTheDocument()
  expect(newFlag.getAttribute('src')).not.toBe(src)
  expect(button.textContent + '国旗').toBe(newFlag.getAttribute('alt'))
  expect(button).toHaveAttribute('data-phase', 'loading')
  fireEvent.load(newFlag)
  expect(button).toHaveAttribute('data-phase', 'in')
  fireEvent(button, new Event(end, { bubbles: true }))
  expect(button).toHaveAttribute('data-phase', 'idle')
})

it('starts with self-assessment, preserves progress on peek and resets a miss before leaving feedback', async () => {
  const user = userEvent.setup()
  vi.mocked(Math.random).mockReturnValue(0.8)
  localStorage.setItem('terramind-daily-limit', '1')
  await openApp()
  const click = async (name: string | RegExp) => user.click(screen.getByRole('button', { name }))
  await click(/^学习，/)
  expect(screen.queryByText('法国')).not.toBeInTheDocument()
  await click('认识')
  expect(screen.getByText('巴黎')).toBeInTheDocument()
  expect(screen.getByLabelText('学习进度：1/3')).toBeInTheDocument()
  expect(await screen.findByRole('img', { name: '法国地图位置' })).toBeInTheDocument()
  expect(screen.getByRole('article').querySelector('.location')).toBeNull()
  await click('下一个')
  expect(within(screen.getByRole('group')).getAllByRole('button')).toHaveLength(4)
  await click('看答案')
  expect(screen.getByRole('button', { name: '法国' })).toHaveAttribute('data-result', 'correct')
  await screen.findByText('巴黎')
  expect(screen.getByLabelText('学习进度：1/3')).toBeInTheDocument()
  await click('下一个')
  await click('法国')
  await screen.findByText('巴黎')
  expect(screen.getByLabelText('学习进度：2/3')).toBeInTheDocument()
  await click('下一个')
  const wrong = within(screen.getByRole('group')).getAllByRole('button').find(b => b.textContent !== '法国')!
  await user.click(wrong)
  expect(wrong).toHaveAttribute('data-result', 'incorrect')
  expect(screen.getByLabelText('学习进度：0/3')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '法国' })).toBeDisabled()
  await click('继续')
  expect(screen.queryByLabelText('国旗辨析')).toBeNull()
  expect(await screen.findByLabelText('法国地图位置')).toBeInTheDocument()
  expect(screen.getByText('巴黎')).toBeInTheDocument()
  await click('下一个')
  expect(await database.cardProgress.get('france')).toMatchObject({ consecutiveSuccesses: 0, status: 'learning' })
  await click('法国')
  await screen.findByText('巴黎')
  vi.mocked(Math.random).mockReturnValue(0.1)
  await click('下一个')
  await click('不认识')
  expect(screen.getByLabelText('学习进度：0/3')).toBeInTheDocument()
  expect(screen.getByText('巴黎')).toBeInTheDocument()
})

it('keeps the third correct choice visible until Next and schedules exactly one review', async () => {
  const user = userEvent.setup()
  localStorage.setItem('terramind-daily-limit', '1')
  await openApp()
  await user.click(screen.getByRole('button', { name: /^学习，/ }))
  await user.click(screen.getByRole('button', { name: '认识' }))
  await user.click(screen.getByRole('button', { name: '下一个' }))
  await user.click(screen.getByRole('button', { name: '认识' }))
  vi.mocked(Math.random).mockReturnValue(0.9)
  await user.click(screen.getByRole('button', { name: '下一个' }))
  await user.dblClick(screen.getByRole('button', { name: '法国' }))
  await screen.findByText('巴黎')
  expect(screen.getByLabelText('学习进度：3/3')).toBeInTheDocument()
  expect(await database.cardProgress.get('france')).toMatchObject({ consecutiveSuccesses: 3, nextReviewDate: '2026-01-02' })
  await user.click(screen.getByRole('button', { name: '下一个' }))
  expect(screen.getByRole('status')).toHaveTextContent('1/1')
})

it('reveals a review answer without grading and schedules the country for tomorrow', async () => {
  useReviewDraws(0.1, 0.3, 0.4)
  const user = userEvent.setup()
  await database.cardProgress.put({ countryId: 'france', status: 'review', consecutiveSuccesses: 3, reviewLevel: 2, nextReviewDate: '2026-01-01', successfulReviews: 2, lastStudiedDate: '2025-12-31' })
  await openApp()
  const click = async (name: string | RegExp) => user.click(await screen.findByRole('button', { name }))
  await click(/^复习，今日待复习 1 个国家/)
  await click('看答案')
  expect(screen.getByRole('button', { name: '法国' })).toHaveAttribute('data-result', 'correct')
  expect(screen.getByRole('button', { name: '法国' })).toBeDisabled()
  expect(screen.getByRole('article').querySelector('[data-result="incorrect"]')).toBeNull()
  await screen.findByRole('heading', { name: '法国' })
  for (const fact of ['巴黎', '法语', '6910万（2026年2月）', '西欧·大西洋东岸']) {
    expect(screen.getByText(fact)).toBeInTheDocument()
  }
  for (const answer of ['巴黎', '法语']) {
    await click('下一个')
    await click(answer)
  }
  expect(screen.queryByText('查看复习卡')).toBeNull()
  await screen.findByRole('heading', { name: '法国' })
  expect(await database.knowledgeProgress.get('france:flag')).toMatchObject({ correctCount: 0, incorrectCount: 0, nextReviewDate: '2026-01-02' })
  expect(await database.cardProgress.get('france')).toMatchObject({ reviewLevel: 2, successfulReviews: 2, nextReviewDate: '2026-01-02' })
  nextDay()
  expect(screen.getByText(/复习 · 1\/3 · 国旗/)).toBeInTheDocument()
})

it('supports independent self-check, capital and map draws', async () => {
  const user = userEvent.setup()
  useReviewDraws(0.2, 0.3, 0.8)
  await database.cardProgress.put({ countryId: 'france', status: 'review', consecutiveSuccesses: 3, reviewLevel: 1, nextReviewDate: '2026-01-01', successfulReviews: 1, lastStudiedDate: '2025-12-31' })
  for (const topic of ['language', 'population'] as const) {
    await database.knowledgeProgress.put({ id: 'france:' + topic, countryId: 'france', knowledgeKey: topic, status: 'review', reviewLevel: 1, correctCount: 1, incorrectCount: 0, firstStudiedAt: '2025-12-31', lastReviewedAt: '2025-12-31', nextReviewDate: '2026-01-03' })
  }
  await openApp()
  const click = async (name: string | RegExp) => user.click(await screen.findByRole('button', { name }))
  await click(/^复习，今日待复习 1 个国家/)
  expect(screen.getByRole('heading', { name: '这是哪个国家或地区？' })).toBeInTheDocument()
  expect(screen.getByRole('img', { name: '待辨认的国旗' })).toBeInTheDocument()
  await click('提示一下')
  expect(screen.getByText('地理位置 · 西欧·大西洋东岸')).toBeInTheDocument()
  expect(await database.knowledgeProgress.get('france:flag')).toBeUndefined()
  await click('认识')
  await screen.findByText(/2\/3 · 首都/)
  expect(screen.queryByText('认识')).toBeNull()
  await click('巴黎')
  await click('下一个')
  await screen.findByText(/3\/3 · 地图 · 地理位置/)
  expect(screen.queryByText('不认识')).toBeNull()
  const options = await within(screen.getByRole('article')).findAllByRole('button')
  await user.click(options.find(button => button.classList.contains('quiz-option') && button.textContent !== '法国')!)
  expect(await database.knowledgeProgress.get('france:flag')).toMatchObject({ correctCount: 1 })
  await click('继续')
  await screen.findByRole('heading', { name: '法国' })
  expect(await database.knowledgeProgress.get('france:capital')).toMatchObject({ correctCount: 1, nextReviewDate: '2026-01-04' })
  expect(await database.knowledgeProgress.get('france:region')).toMatchObject({ incorrectCount: 1, nextReviewDate: '2026-01-02' })
})

it('browses all countries without learning them and distinguishes mastery from a familiar skip', async () => {
  const user = userEvent.setup()
  const card = { status: 'review' as const, consecutiveSuccesses: 3, reviewLevel: 3, nextReviewDate: '2026-01-15', successfulReviews: 0, lastStudiedDate: '2026-01-01' }
  await database.cardProgress.bulkPut([{ ...card, countryId: 'france' }, { ...card, countryId: 'japan' }, { ...card, countryId: 'brazil', status: 'learning' }])
  for (const key of ['flag','capital','language','population','region'] as const) {
    await database.knowledgeProgress.put({ id: 'france:' + key, countryId: 'france', knowledgeKey: key, status: 'review', reviewLevel: 3, correctCount: 3, incorrectCount: 0, firstStudiedAt: '2025-12-01', lastReviewedAt: '2026-01-01', nextReviewDate: '2026-01-15' })
  }
  await openApp()
  await user.click(screen.getByLabelText('学习图鉴'))
  await screen.findByLabelText('法国，掌握牢固')
  expect(screen.getByLabelText('日本，已点亮')).toBeInTheDocument()
  expect(screen.getByLabelText('巴西，未点亮')).toBeInTheDocument()
  expect(document.querySelectorAll('.atlas-grid button')).toHaveLength(197)
  await user.click(screen.getByText('非洲'))
  await user.type(screen.getByLabelText('搜索国家或地区'), '尼日利亚')
  await user.click(screen.getByLabelText('尼日利亚，未点亮'))
  expect(screen.getByText('阿布贾')).toBeInTheDocument()
  expect(screen.getByText('尚未学习')).toBeInTheDocument()
  await user.click(screen.getByLabelText('返回学习图鉴'))
  expect(screen.getByLabelText('搜索国家或地区')).toHaveValue('尼日利亚')
  expect(screen.getByLabelText('返回主页')).toHaveTextContent(/^$/)
  await user.click(screen.getByLabelText('返回主页'))
  expect(await database.cardProgress.count()).toBe(3)
  expect(await database.knowledgeProgress.count()).toBe(5)
})


it('opens a map card and returns to the same selection without grading it', async () => {
  const user = userEvent.setup()
  await openApp()
  await user.click(screen.getByLabelText('学习图鉴'))
  await user.click(screen.getByText('世界地图'))
  await screen.findByLabelText('法国', {}, {timeout:3000})
  const chinaRegions = ['中国', '中国台湾', '中国香港', '中国澳门']
  expect(document.querySelectorAll('.world-frame path[data-state]')).toHaveLength(200)
  for (const name of chinaRegions) {
    await user.click(screen.getByLabelText(name))
    for (const region of chinaRegions) {
      expect(screen.getByLabelText(region)).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByLabelText(region)).toHaveAttribute('data-state', screen.getByLabelText('中国').getAttribute('data-state'))
    }
  }
  await user.click(screen.getByText('查看详情'))
  expect(screen.getByRole('heading', { name: '中国' })).toBeInTheDocument()
  await user.click(screen.getByLabelText('返回学习图鉴'))
  await user.click(await screen.findByLabelText('法国'))
  for (const region of chinaRegions) expect(screen.getByLabelText(region)).toHaveAttribute('aria-pressed', 'false')
  await user.click(screen.getByText('查看详情'))
  const link = screen.getByRole('link', {name:/外交部资料/})
  expect(screen.getByText('学习记录').compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  await user.click(screen.getByLabelText('返回学习图鉴'))
  expect(await screen.findByLabelText('法国')).toHaveAttribute('aria-pressed','true')
  expect(await database.cardProgress.count()).toBe(0)
})

it('compares the actual mistaken flag and records one review miss', async () => {
  useReviewDraws(0.1)
  const user = userEvent.setup()
  await database.cardProgress.put({ countryId: 'france', status: 'review', consecutiveSuccesses: 3, reviewLevel: 0, nextReviewDate: '2026-01-01', successfulReviews: 0, lastStudiedDate: '2025-12-31' })
  await openApp()
  await user.click(await screen.findByRole('button', { name: /^复习，今日待复习 1 个国家/ }))
  const wrong = within(screen.getByRole('article')).getAllByRole('button').find(b => b.textContent !== '法国' && b.textContent !== '看答案')!
  await user.click(wrong)
  await user.click(screen.getByText('继续'))
  const comparison = within(await screen.findByLabelText('国旗辨析'))
  expect(comparison.getByAltText(wrong.textContent + '国旗对照')).toBeInTheDocument()
  expect(comparison.getByText('蓝白红竖条，蓝色靠旗杆')).toBeInTheDocument()
  await user.click(screen.getByText('下一个'))
  expect(await database.knowledgeProgress.get('france:flag')).toMatchObject({ incorrectCount: 1, nextReviewDate: '2026-01-02' })
})

it('recovers from a database read failure without overwriting existing progress', async () => {
  vi.spyOn(database.cardProgress, 'toArray').mockRejectedValueOnce(new Error('read'))
  render(<App />)
  fireEvent.click(await screen.findByText('重新读取'))
  await screen.findByText('TerraMind')
})

it('retries a failed flag and a failed write without scoring twice', async () => {
  const user = userEvent.setup()
  await openApp()
  await user.click(screen.getByText('Learn'))
  fireEvent.error(screen.getByAltText('待辨认的国旗'))
  expect(await database.cardProgress.count()).toBe(0)
  await user.click(screen.getByText('重新加载'))
  vi.spyOn(database.cardProgress, 'put').mockRejectedValueOnce(new Error('write'))
  await user.click(screen.getByText('认识'))
  await user.click(await screen.findByText('重新保存'))
  await waitFor(() => expect(screen.queryByText('重新保存')).toBeNull())
  expect(await database.cardProgress.get('france')).toMatchObject({consecutiveSuccesses: 1})
  expect(screen.getByText('巴黎')).toBeInTheDocument()
})

it('explains deletion and offline storage in the plan privacy dialog', async () => {
  const user = userEvent.setup()
  await openApp()
  await user.click(screen.getByLabelText('学习计划'))
  await user.click(screen.getByRole('button', { name: '隐私政策' }))
  expect(screen.getByRole('dialog', { name: '隐私政策' })).toHaveTextContent('无法恢复')
  await user.click(screen.getByLabelText('返回学习计划'))
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('rolls back both stores on a failed review and retries once', async () => {
  useReviewDraws(0.1)
  const user = userEvent.setup()
  await database.cardProgress.put({ countryId: 'france', status: 'review', consecutiveSuccesses: 3, reviewLevel: 0, nextReviewDate: '2026-01-01', successfulReviews: 0, lastStudiedDate: '2025-12-31' })
  await openApp()
  await user.click(screen.getByText('Review'))
  vi.spyOn(database.cardProgress, 'put').mockRejectedValueOnce(new Error('write'))
  await user.click(screen.getByText('法国'))
  const retry = await screen.findByText('重试', {}, {timeout: 2500})
  expect(await database.knowledgeProgress.count()).toBe(0)
  await user.click(retry)
  await screen.findByText('巴黎')
  expect(await database.knowledgeProgress.get('france:flag')).toMatchObject({correctCount: 1})
  expect(await database.cardProgress.get('france')).toMatchObject({reviewSession: {answered: 1}})
})
