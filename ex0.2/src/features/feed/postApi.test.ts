import { afterEach, expect, it, vi } from 'vitest'
import { createPost, getPosts } from './postApi'
import { demoPosts } from '../../../server/demoPosts'

afterEach(() => vi.unstubAllGlobals())

it('sends native FormData with caption and optional attachment and no manual headers', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>()
    .mockImplementation(async () => Response.json(demoPosts[0], { status: 201 }))
  vi.stubGlobal('fetch', fetch)
  const attachment = new File(['test bytes'], 'study.png', { type: 'image/png' })
  const signal = new AbortController().signal
  await createPost({ caption: 'Study update', attachment }, signal)
  await createPost({ caption: 'Text-only update' }, signal)

  const first = fetch.mock.calls[0][1]
  expect(first?.method).toBe('POST')
  expect(first?.headers).toBeUndefined()
  expect(first?.body).toBeInstanceOf(FormData)
  if (!(first?.body instanceof FormData)) throw new Error('Expected FormData.')
  expect(first.body.get('caption')).toBe('Study update')
  expect(first.body.get('attachment')).toEqual(attachment)
  const secondBody = fetch.mock.calls[1][1]?.body
  if (!(secondBody instanceof FormData)) throw new Error('Expected FormData.')
  expect(secondBody.has('attachment')).toBe(false)
})

it('rejects invalid API data and surfaces server failure feedback', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(Response.json([{ caption: 'Missing ID' }]))
    .mockResolvedValueOnce(Response.json({ message: 'Demo unavailable.' }, { status: 503 }))
  vi.stubGlobal('fetch', fetch)
  const signal = new AbortController().signal
  await expect(getPosts(signal)).rejects.toThrow('invalid post data')
  await expect(createPost({ caption: 'Update' }, signal)).rejects.toThrow('Demo unavailable.')
})
