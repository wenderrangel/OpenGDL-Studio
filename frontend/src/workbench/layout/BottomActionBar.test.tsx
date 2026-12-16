import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { useUiPrefsStore } from '../../state/uiPrefsStore'
import { BottomActionBar, type BottomActionBarProps } from './BottomActionBar'

const initialLocale = useUiPrefsStore.getState().locale

beforeEach(() => {
  useUiPrefsStore.setState({ locale: 'pt-BR' })
})

afterEach(() => {
  useUiPrefsStore.setState({ locale: initialLocale })
})

function renderBar(overrides: Partial<BottomActionBarProps> = {}) {
  const props: BottomActionBarProps = {
    onGenerate: vi.fn(),
    canGenerate: true,
    onCompile: vi.fn(),
    canCompile: true,
    onSendToArchicad: vi.fn(),
    canSendToArchicad: true,
    ...overrides,
  }
  return render(<BottomActionBar {...props} />)
}

describe('BottomActionBar', () => {
  test('renders all three actions with localized labels', () => {
    renderBar()

    expect(screen.getByRole('button', { name: 'Gerar Objeto' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Compilar' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Enviar ao Archicad' })).toBeTruthy()
  })

  test('calls onGenerate when Generate Object is clicked', () => {
    const onGenerate = vi.fn()
    renderBar({ onGenerate })

    fireEvent.click(screen.getByRole('button', { name: 'Gerar Objeto' }))

    expect(onGenerate).toHaveBeenCalledTimes(1)
  })

  test('calls onCompile when Compile is clicked', () => {
    const onCompile = vi.fn()
    renderBar({ onCompile })

    fireEvent.click(screen.getByRole('button', { name: 'Compilar' }))

    expect(onCompile).toHaveBeenCalledTimes(1)
  })

  test('calls onSendToArchicad when Send to Archicad is clicked', () => {
    const onSendToArchicad = vi.fn()
    renderBar({ onSendToArchicad })

    fireEvent.click(screen.getByRole('button', { name: 'Enviar ao Archicad' }))

    expect(onSendToArchicad).toHaveBeenCalledTimes(1)
  })

  test('disables actions when their availability props are false', () => {
    renderBar({ canGenerate: false, canCompile: false, canSendToArchicad: false })

    expect(screen.getByRole('button', { name: 'Gerar Objeto' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: 'Compilar' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: 'Enviar ao Archicad' }).hasAttribute('disabled')).toBe(true)
  })

  test('shows busy labels and disables actions while they are running', () => {
    renderBar({ generateBusy: true, compileBusy: true, sendBusy: true })

    expect(screen.getByRole('button', { name: 'Gerando...' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: 'Compilando...' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: 'Enviando...' }).hasAttribute('disabled')).toBe(true)
  })
})
