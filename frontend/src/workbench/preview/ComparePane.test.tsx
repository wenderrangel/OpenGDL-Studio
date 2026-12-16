import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { ComparePane } from './ComparePane'

describe('ComparePane', () => {
  test('renders the reference image when its URL is present', () => {
    render(<ComparePane referenceImageUrl="data:image/png;base64,abc123" />)

    const image = screen.getByRole('img', { name: 'reference' })
    expect(image.getAttribute('src')).toBe('data:image/png;base64,abc123')
  })

  test('renders the empty state when its URL is null', () => {
    render(<ComparePane referenceImageUrl={null} />)

    expect(screen.getByText('Nenhuma imagem de referência')).toBeTruthy()
  })
})
