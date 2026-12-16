import { useState } from 'react'
import { fireEvent, render, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import type { AssistantImageAttachment } from '../../api/types'
import { PromptInputArea } from './PromptInputArea'

vi.mock('../../components/ModelPill', () => ({
  ModelPill: () => <div data-testid="model-pill" />,
}))

function renderPrompt(onSubmit = vi.fn()) {
  function Harness() {
    const [attachments, setAttachments] = useState<AssistantImageAttachment[]>([])
    const [prompt, setPrompt] = useState('')
    return (
      <PromptInputArea
        attachments={attachments}
        onAttachmentsChange={setAttachments}
        prompt={prompt}
        onPromptChange={setPrompt}
        llmSettings={{ model: 'test-model', models: [], api_key: '', api_base: '', max_retries: 0, assistant_settings: '' }}
        codex={{ connected: false, models: [], loaded: false }}
        onSwitchModel={async () => {}}
        onResetModel={async () => {}}
        onEditVisibility={() => {}}
        onSubmit={onSubmit}
      />
    )
  }
  return render(<Harness />)
}

function imageFile(name: string) {
  return new File(['image'], name, { type: 'image/png' })
}

describe('PromptInputArea', () => {
  test('accepts multiple images and enables image-only submission', async () => {
    const onSubmit = vi.fn()
    const { container } = renderPrompt(onSubmit)
    const sendButton = container.querySelector('button[type="submit"]') as HTMLButtonElement
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement

    expect(screenModelPill(container)).toBe(true)
    expect(sendButton.disabled).toBe(true)
    fireEvent.change(fileInput, { target: { files: [imageFile('front.png'), imageFile('side.png')] } })

    await waitFor(() => expect(container.querySelectorAll('.assistant-image-chip')).toHaveLength(2))
    expect(sendButton.disabled).toBe(false)
    fireEvent.click(sendButton)
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  test('accepts images pasted into the prompt and dropped into the form', async () => {
    const { container } = renderPrompt()
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement
    const form = container.querySelector('form') as HTMLFormElement
    const pasted = imageFile('pasted.png')
    const dropped = imageFile('dropped.png')

    fireEvent.paste(textarea, {
      clipboardData: {
        items: [{ kind: 'file', type: 'image/png', getAsFile: () => pasted }],
        getData: () => '',
      },
    })
    await waitFor(() => expect(container.querySelectorAll('.assistant-image-chip')).toHaveLength(1))

    fireEvent.drop(form, { dataTransfer: { files: [dropped] } })
    await waitFor(() => expect(container.querySelectorAll('.assistant-image-chip')).toHaveLength(2))
  })
})

function screenModelPill(container: HTMLElement) {
  return container.querySelector('[data-testid="model-pill"]') !== null
}
