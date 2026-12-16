import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { useUiPrefsStore } from '../../state/uiPrefsStore'
import { ValidationLog } from './ValidationLog'

beforeEach(() => {
  useUiPrefsStore.setState({ locale: 'pt-BR' })
})

const compileError = {
  severity: 'error',
  script: '3d.gdl',
  line: 12,
  message: 'FOR/NEXT mismatch',
}

describe('ValidationLog', () => {
  test('renders sections and items when issues are present', () => {
    render(
      <ValidationLog
        parameterIssues={['Missing required parameter']}
        compileIssues={[compileError, { ...compileError, severity: 'warning', message: 'Unused symbol' }]}
        warnings={['Preview may be stale']}
        onIssueSelect={vi.fn()}
        onSelectPanel={vi.fn()}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Parâmetros inválidos' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Erros de compilação' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Avisos' })).toBeTruthy()
    expect(screen.getByText('Missing required parameter')).toBeTruthy()
    expect(screen.getByText('3d.gdl:12 — FOR/NEXT mismatch')).toBeTruthy()
    expect(screen.getByText('Preview may be stale')).toBeTruthy()
  })

  test('renders the empty state when all issue lists are empty', () => {
    render(
      <ValidationLog
        parameterIssues={[]}
        compileIssues={[]}
        warnings={[]}
        onIssueSelect={vi.fn()}
        onSelectPanel={vi.fn()}
      />,
    )

    expect(screen.getByText('Nenhum problema encontrado')).toBeTruthy()
  })

  test('clicking a compile issue selects it through the existing focus callback', () => {
    const onIssueSelect = vi.fn()
    render(
      <ValidationLog
        parameterIssues={[]}
        compileIssues={[compileError]}
        warnings={[]}
        onIssueSelect={onIssueSelect}
        onSelectPanel={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: '3d.gdl:12 — FOR/NEXT mismatch' }))

    expect(onIssueSelect).toHaveBeenCalledWith(compileError)
  })
})
