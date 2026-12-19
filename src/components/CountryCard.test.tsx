import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { countries } from '../data/countries'
import { CountryCard } from './CountryCard'

it('reveals each review fact separately and waits for Next after a rating', async () => {
  const user = userEvent.setup()
  const onResult = vi.fn()
  const onAdvance = vi.fn()
  render(<CountryCard country={countries[1]} mode="review" onResult={onResult} onAdvance={onAdvance} />)

  expect(screen.getByRole('button', { name: '显示首都答案' })).toBeInTheDocument()
  expect(screen.queryAllByText('点击显示答案')).toHaveLength(0)
  expect(screen.queryByText('东京')).not.toBeInTheDocument()
  expect(screen.queryByText('日语')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '显示首都答案' }))
  expect(screen.getByText('东京')).toBeInTheDocument()
  expect(screen.queryByText('日语')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '模糊' }))
  expect(onResult).toHaveBeenCalledExactlyOnceWith('fuzzy')
  expect(onAdvance).not.toHaveBeenCalled()
  expect(screen.getByRole('heading', { name: '日本' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '下一个' }))
  expect(onAdvance).toHaveBeenCalledOnce()
})
