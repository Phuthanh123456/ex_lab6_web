import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import type { User } from 'firebase/auth'
import { Check, CloudUpload, FileImage, ImagePlus, LoaderCircle, X } from 'lucide-react'
import { acceptedImages, publishPost, requestUpload, uploadBinary, validateFile } from './uploadApi'
import type { PublishedPost } from './uploadApi'

type Stage = 'idle' | 'presigning' | 'uploading' | 'publishing' | 'published'
const stageLabels = {
  idle: '',
  presigning: 'Requesting an upload link…',
  uploading: 'Uploading bytes directly to storage…',
  publishing: 'Verifying the file and saving post details…',
  published: 'Post published.',
}

function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KiB`
  return `${bytes} B`
}

export function MediaComposer({ user }: { user: User }) {
  const id = useId()
  const picker = useRef<HTMLInputElement>(null)
  const choose = useRef<HTMLButtonElement>(null)
  const activeRequest = useRef<AbortController | null>(null)
  const [selection, setSelection] = useState<{ file: File; preview: string } | null>(null)
  const [caption, setCaption] = useState('')
  const [stage, setStage] = useState<Stage>('idle')
  const [fileError, setFileError] = useState('')
  const [error, setError] = useState('')
  const [uploadedId, setUploadedId] = useState<string>()
  const [published, setPublished] = useState<PublishedPost | null>(null)
  const preview = selection?.preview
  const pending = stage !== 'idle' && stage !== 'published'

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])
  useEffect(() => () => activeRequest.current?.abort(), [])

  function resetSelection() {
    setSelection(null)
    setUploadedId(undefined)
    setStage('idle')
    setError('')
    setFileError('')
    if (picker.current) picker.current.value = ''
  }

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    const problem = validateFile(file)
    if (problem) {
      resetSelection()
      setFileError(problem)
      return
    }
    setUploadedId(undefined)
    setStage('idle')
    setError('')
    setFileError('')
    setSelection({ file, preview: URL.createObjectURL(file) })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selection || stage === 'published' || activeRequest.current) return
    const controller = new AbortController()
    activeRequest.current = controller
    setError('')
    setStage(uploadedId ? 'publishing' : 'presigning')
    try {
      const token = await user.getIdToken()
      controller.signal.throwIfAborted()
      let uploadId = uploadedId
      if (!uploadId) {
        const grant = await requestUpload(selection.file, token, controller.signal)
        setStage('uploading')
        await uploadBinary(selection.file, grant, controller.signal)
        uploadId = grant.uploadId
        setUploadedId(uploadId)
      }
      controller.signal.throwIfAborted()
      setStage('publishing')
      const post = await publishPost(uploadId, caption.trim(), token, controller.signal)
      setPublished(post)
      setStage('published')
      setCaption('')
    } catch (cause) {
      if (!controller.signal.aborted) {
        setStage('idle')
        setError(cause instanceof Error ? cause.message : 'Could not publish the post.')
      }
    } finally {
      activeRequest.current = null
    }
  }

  return (
    <div className="work-area">
      <section className="panel composer" aria-labelledby={`${id}-heading`}>
        <h2 id={`${id}-heading`}>New media post</h2>
        <form onSubmit={submit}>
          <input hidden ref={picker} type="file" aria-label="Media file" accept={acceptedImages}
            disabled={pending} onChange={selectFile} />
          <div className="picker-area">
            {selection ? (
              <>
                <img className="attachment" src={selection.preview} alt="Selected image preview" />
                <div className="file-row">
                  <FileImage aria-hidden="true" size={23} />
                  <div className="file-detail"><strong>{selection.file.name}</strong>
                    <span>{selection.file.type} · {formatSize(selection.file.size)}</span></div>
                  <button className="button quiet" type="button" disabled={pending} onClick={() => {
                    resetSelection()
                    choose.current?.focus()
                  }}>
                    <X size={18} aria-hidden="true" /> Remove
                  </button>
                </div>
              </>
            ) : <ImagePlus className="placeholder-icon" aria-hidden="true" size={28} />}
            <button ref={choose} className="button secondary" type="button" disabled={pending}
              aria-describedby={fileError ? `${id}-file-error` : undefined}
              onClick={() => {
                if (!picker.current) return
                picker.current.value = ''
                picker.current.click()
              }}>
              {selection ? 'Replace image' : 'Choose image'}
            </button>
            {!selection && <p className="muted">JPEG, PNG or WebP · Up to 5 MiB</p>}
          </div>
          {fileError && <p className="feedback error" id={`${id}-file-error`} role="alert">{fileError}</p>}
          <div className="caption-field">
            <label htmlFor={`${id}-caption`}>Caption</label>
            <textarea id={`${id}-caption`} rows={3} maxLength={500} value={caption}
              readOnly={pending} placeholder="Add context for your campus community…"
              onChange={(event) => setCaption(event.target.value)} />
            <span className="muted">{caption.length}/500</span>
          </div>
          {error && <p className="feedback error" role="alert">{error}</p>}
          <div className="composer-footer">
            <p className={stage === 'published' ? 'upload-status success' : 'upload-status'} role="status">
              {pending && <LoaderCircle className="spinner" size={17} aria-hidden="true" />}
              {stage === 'published' && <Check aria-hidden="true" size={17} />}
              {stageLabels[stage]}
            </p>
            <button className="button primary" type="submit" disabled={!selection || pending || stage === 'published'}>
              <CloudUpload size={19} aria-hidden="true" /> {uploadedId && stage === 'idle' ? 'Retry publication' : 'Publish post'}
            </button>
          </div>
        </form>
      </section>

      <aside className="panel published" aria-labelledby={`${id}-published`}>
        <h2 id={`${id}-published`}>Published post</h2>
        {published ? (
          <article>
            <img src={published.mediaUrl} alt="Published media" />
            {published.caption && <p>{published.caption}</p>}
            <time dateTime={published.createdAt} className="muted">
              {new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(published.createdAt))}
            </time>
          </article>
        ) : (
          <p className="muted empty-preview"><FileImage size={26} aria-hidden="true" /> Your post will appear here after publication.</p>
        )}
      </aside>
    </div>
  )
}
