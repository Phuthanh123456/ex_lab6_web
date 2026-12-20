import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { ImagePlus, Send, X } from 'lucide-react'
import { attachmentSchema, captionSchema, imageTypes } from './postSchema'
import type { NewPost } from './postTypes'

export function PostComposer({ ready, publish }: {
  ready: boolean
  publish: (post: NewPost, signal: AbortSignal) => Promise<void>
}) {
  const id = useId()
  const picker = useRef<HTMLInputElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const choosePhoto = useRef<HTMLButtonElement>(null)
  const activeRequest = useRef<AbortController | null>(null)
  const [caption, setCaption] = useState('')
  const [attachment, setAttachment] = useState<{ file: File; url: string } | null>(null)
  const [captionError, setCaptionError] = useState('')
  const [attachmentError, setAttachmentError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)
  const preview = attachment?.url

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])
  useEffect(() => () => activeRequest.current?.abort(), [])

  function removeAttachment() {
    setAttachment(null)
    setAttachmentError('')
    if (picker.current) picker.current.value = ''
  }

  function selectAttachment(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    setNotice('')
    if (!attachmentSchema.safeParse({ type: file.type, size: file.size }).success) {
      removeAttachment()
      setAttachmentError('Choose a non-empty JPEG, PNG or WebP image up to 5 MiB.')
      return
    }
    setAttachmentError('')
    setAttachment({ file, url: URL.createObjectURL(file) })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (activeRequest.current || !ready) return
    setNotice('')
    setSubmitError('')
    const input = captionSchema.safeParse(caption)
    if (!input.success) {
      setCaptionError(input.error.issues[0].message)
      field.current?.focus()
      return
    }
    if (attachmentError) {
      choosePhoto.current?.focus()
      return
    }
    const controller = new AbortController()
    activeRequest.current = controller
    setPending(true)
    try {
      await publish({ caption: input.data, attachment: attachment?.file }, controller.signal)
      if (controller.signal.aborted) return
      setCaption('')
      removeAttachment()
      setNotice('Your post was published.')
    } catch (cause) {
      if (!controller.signal.aborted) {
        setSubmitError(cause instanceof Error ? cause.message : 'Could not publish the post. Try again.')
      }
    } finally {
      activeRequest.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return (
    <section className="panel composer" id="composer" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>Create a post</h2>
      <form onSubmit={submit} noValidate aria-busy={pending}>
        <label className="visually-hidden" htmlFor={`${id}-caption`}>Caption</label>
        <textarea id={`${id}-caption`} ref={field} name="caption" value={caption} maxLength={500}
          required readOnly={pending} aria-invalid={Boolean(captionError)}
          aria-describedby={captionError ? `${id}-caption-error` : undefined}
          onChange={(event) => {
            setCaption(event.target.value)
            setCaptionError('')
            setNotice('')
          }}
          placeholder="What’s happening on campus?" rows={3} />
        {captionError && <p className="inline-error" id={`${id}-caption-error`} role="alert">{captionError}</p>}
        <input ref={picker} type="file" name="attachment" aria-label="Attachment" hidden
          accept={imageTypes.join(',')} onChange={selectAttachment} disabled={pending} />
        {attachment && (
          <div className="preview">
            <img src={attachment.url} alt="Attachment preview" />
            <span>{attachment.file.name}</span>
            <button type="button" className="action" disabled={pending} onClick={() => {
              removeAttachment()
              choosePhoto.current?.focus()
            }}>
              <X size={18} aria-hidden="true" /> Remove
            </button>
          </div>
        )}
        {attachmentError && (
          <p className="inline-error" id={`${id}-attachment-error`} role="alert">
            {attachmentError} <button type="button" className="text-button" onClick={removeAttachment}>Clear</button>
          </p>
        )}
        {submitError && <p className="inline-error" role="alert">{submitError}</p>}
        <div className="composer-actions">
          <button className="action" type="button" ref={choosePhoto} disabled={pending}
            aria-describedby={attachmentError ? `${id}-attachment-error` : undefined}
            onClick={() => picker.current?.click()}>
            <ImagePlus size={19} aria-hidden="true" /> Add photo
          </button>
          <button className="button button-primary" type="submit" disabled={pending || !ready}>
            <Send size={17} aria-hidden="true" /> {pending ? 'Publishing…' : 'Publish post'}
          </button>
        </div>
      </form>
      <p className="success-message" role="status">{notice}</p>
    </section>
  )
}
