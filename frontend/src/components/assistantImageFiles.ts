import type { AssistantImageAttachment } from '../api/types'
import { MAX_ASSISTANT_IMAGES, validateAssistantImageFile } from './assistantImage'

export async function readAssistantImageFiles(
  files: File[] | null,
  existingCount: number,
): Promise<{ attachments: AssistantImageAttachment[]; error: string | null }> {
  if (!files?.length) return { attachments: [], error: null }

  const room = MAX_ASSISTANT_IMAGES - existingCount
  if (files.length > room) {
    return {
      attachments: [],
      error: `最多 ${MAX_ASSISTANT_IMAGES} 张图片（已有 ${existingCount} 张，最多再添 ${room} 张）。`,
    }
  }

  const attachments: AssistantImageAttachment[] = []
  let error: string | null = null
  for (const file of files) {
    const validationError = validateAssistantImageFile(file)
    if (validationError) {
      error = `${file.name}: ${validationError}`
      continue
    }
    const attachment = await readFileAsAttachment(file)
    if (attachment) attachments.push(attachment)
    else error = 'Image read failed'
  }
  return { attachments, error }
}

export function getPastedImageFiles(items: DataTransferItemList | null | undefined): File[] {
  const files: File[] = []
  if (!items) return files
  for (const item of items) {
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (file) files.push(file)
    }
  }
  return files
}

export function getDroppedFiles(dataTransfer: DataTransfer | null): File[] {
  return Array.from(dataTransfer?.files ?? [])
}

function readFileAsAttachment(file: File): Promise<AssistantImageAttachment | null> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result || '')
      const comma = result.indexOf(',')
      resolve({
        name: file.name,
        mime: file.type || 'image/png',
        b64: comma >= 0 ? result.slice(comma + 1) : result,
      })
    }
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(file)
  })
}
