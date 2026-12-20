export const statusLabels = {
  implemented: 'Implemented',
  verified: 'Verified',
  planned: 'Planned',
  'not-verified': 'Not verified',
} as const

export type EvidenceStatus = keyof typeof statusLabels
export type StatusFilter = 'all' | EvidenceStatus

type RepositoryPath = `ex${number}/${string}` | `.github/${string}`

interface Evidence {
  readonly id: string
  readonly title: string
  readonly detail: string
  readonly status: EvidenceStatus
  readonly reference: RepositoryPath
}

interface Competency {
  readonly id: string
  readonly title: string
  readonly summary: string
  readonly exercises: readonly string[]
  readonly evidence: readonly Evidence[]
}

// Curated from SKILL_EVIDENCE_MATRIX.md. Each status qualifies one claim.
export const competencies: readonly Competency[] = [
  {
    id: 'typing', title: 'Strict Typing & Runtime Schemas',
    summary: 'Kiểm kiểu ở build time và xác thực dữ liệu từ form, API hoặc realtime tại ranh giới runtime.',
    exercises: ['Ex0.1', 'Ex0.2', 'Ex1.2'],
    evidence: [
      { id: 'schema', title: 'Validation cho form đăng ký', status: 'implemented',
        detail: 'Zod kiểm tên, email, mật khẩu và trường xác nhận.', reference: 'ex0.1/src/features/auth/authSchemas.ts' },
      { id: 'schema-tests', title: 'Kiểm dữ liệu sai trước khi gửi', status: 'verified',
        detail: 'WBS ghi tám test schema và ca trình duyệt chặn request không hợp lệ.', reference: 'ex0.1/task_decomposition.md' },
      { id: 'contracts', title: 'Contract fixtures đa phiên bản', status: 'planned',
        detail: 'Kiểm payload của phiên bản hiện tại và liền trước ở từng boundary.', reference: 'ex3.2/SKILL_EVIDENCE_MATRIX.md' },
    ],
  },
  {
    id: 'components', title: 'Modern Component Architectures',
    summary: 'Quản lý vòng đời subscription, đồng bộ trạng thái và tính dữ liệu dẫn xuất từ cùng một nguồn.',
    exercises: ['Ex0.1', 'Ex0.2', 'Ex3.1'],
    evidence: [
      { id: 'feed', title: 'Ghép snapshot và realtime delta', status: 'implemented',
        detail: 'Reducer giữ delta theo ID trong lúc chờ snapshot.', reference: 'ex0.2/src/features/feed/feedSync.ts' },
      { id: 'sse', title: 'Đồng bộ qua SSE cục bộ', status: 'verified',
        detail: 'Hai phiên Chromium nhận delta và không GET lại feed.', reference: 'ex0.2/task_decomposition.md' },
      { id: 'pusher', title: 'Pusher live', status: 'not-verified',
        detail: 'SDK được kiểm thử bằng mock. Kết quả hai phiên chạy trên SSE local.', reference: 'ex0.2/README.md' },
    ],
  },
  {
    id: 'backend', title: 'Robust Backend & Security',
    summary: 'Đặt quyết định về danh tính, quyền sở hữu và dữ liệu lưu ở phía server.',
    exercises: ['Ex1.1', 'Ex1.2'],
    evidence: [
      { id: 'upload', title: 'Kiểm quyền khi hoàn tất upload', status: 'implemented',
        detail: 'API kiểm owner, thời hạn grant và metadata từ storage trước khi xuất bản bài.', reference: 'ex1.1/server/src/services/publishPost.ts' },
      { id: 'avatar', title: 'Kiểm avatar trên môi trường local', status: 'verified',
        detail: 'Artifact ghi phản hồi 401, 201, 415 và 413 khi chạy với Auth Emulator và storage loopback.', reference: 'ex1.2/docs/avatar-verification.json' },
      { id: 'storage-live', title: 'Dịch vụ cloud live', status: 'not-verified',
        detail: 'Firebase, S3 và R2 live chưa được kiểm thử; lần tích hợp đã lưu dùng RustFS local.', reference: 'ex1.1/README.md' },
    ],
  },
  {
    id: 'quality', title: 'Automated CI/CD & Observability',
    summary: 'Dùng quality gates cho thay đổi và lưu tín hiệu để truy vết hành vi hệ thống.',
    exercises: ['Ex3.1', 'Ex2.2', 'Ex1.1'],
    evidence: [
      { id: 'ci', title: 'Bốn quality gate bắt buộc', status: 'implemented',
        detail: 'Workflow cấu hình TypeScript, ESLint, Vitest và Chromium E2E.', reference: '.github/workflows/lab6-verification.yml' },
      { id: 'e2e', title: 'Playwright trên desktop và mobile', status: 'verified',
        detail: 'Kết quả đã lưu ghi 6/6 E2E đạt tại máy.', reference: 'ex3.1/docs/playwright-results.png' },
      { id: 'remote', title: 'GitHub Actions trên repository đích', status: 'not-verified',
        detail: 'Workflow đã qua actionlint cục bộ. Chưa có GitHub Actions run gắn với commit.', reference: 'ex3.1/task_decomposition.md' },
    ],
  },
  {
    id: 'ai', title: 'AI Verification Discipline',
    summary: 'Giới hạn agent, yêu cầu người duyệt đúng bản vá và kiểm tra lại sau khi áp dụng.',
    exercises: ['Ex2.2', 'Ex3.1'],
    evidence: [
      { id: 'bounded', title: 'Giới hạn vòng lặp của agent', status: 'implemented',
        detail: 'ToolLoopAgent giới hạn 20 bước, có deadline và lưu trace.', reference: 'ex2.2/src/agent.ts' },
      { id: 'approval', title: 'Duyệt và kiểm lại bản vá', status: 'verified',
        detail: 'Với mock model và browser thật, Playwright xác nhận tên truy cập sau khi developer duyệt sửa bản sao tạm.', reference: 'ex2.2/docs/qa-approved.json' },
      { id: 'evaluation', title: 'Đánh giá trên nhiều fixture', status: 'planned',
        detail: 'So sánh đề xuất, timeout và số bước giữa các lần chạy được cấp quyền.', reference: 'ex3.2/CAREER_READINESS.md' },
    ],
  },
  {
    id: 'mcp', title: 'MCP Tooling & Accessibility',
    summary: 'Kết nối công cụ có schema và dùng dữ liệu trình duyệt để kiểm tra hành vi truy cập.',
    exercises: ['Ex2.1', 'Ex2.2', 'Ex0.1', 'Ex3.1'],
    evidence: [
      { id: 'tooling', title: 'Tool đọc workspace với schema', status: 'implemented',
        detail: 'Server đăng ký list, read và inspect với đầu vào và đầu ra có cấu trúc.', reference: 'ex2.1/src/server/workspaceServer.ts' },
      { id: 'protocol', title: 'MCP client trên hai transport', status: 'verified',
        detail: 'Artifact ghi stdio và Streamable HTTP loopback, Origin sai trả 403 và listener được đóng.', reference: 'ex2.1/docs/transport-verification.json' },
      { id: 'nvda', title: 'Kiểm thủ công với NVDA', status: 'planned',
        detail: 'Chạy các luồng dialog và task board, ghi role, tên và focus theo từng bước.', reference: 'ex3.2/CAREER_READINESS.md' },
    ],
  },
]

function forSearch(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replaceAll('đ', 'd')
}

export function filterCompetencies(query: string, status: StatusFilter) {
  const terms = forSearch(query.trim()).split(/\s+/).filter(Boolean)
  return competencies.flatMap((group) => {
    const groupText = [group.title, group.summary, ...group.exercises].join(' ')
    const evidence = group.evidence.filter((entry) => {
      const text = forSearch([groupText, entry.title, entry.detail, entry.reference].join(' '))
      return (status === 'all' || entry.status === status) && terms.every((term) => text.includes(term))
    })
    return evidence.length ? [{ ...group, evidence }] : []
  })
}

export const roadmap = [
  { weeks: 'Tuần 1–2', title: 'Backend security', detail: 'Lập threat model cho upload, kiểm advisory và viết thêm test phân quyền.' },
  { weeks: 'Tuần 3–4', title: 'Testing & accessibility', detail: 'Xác minh CI remote khi có repo, bổ sung contract fixtures và kiểm với NVDA.' },
  { weeks: 'Tuần 5–6', title: 'Production engineering', detail: 'Thực hành staging, trace theo request ID và kiểm quy trình rollback.' },
  { weeks: 'Tuần 7–8', title: 'Agentic AI & MCP', detail: 'Đánh giá QA trên nhiều fixture với trace, bước dừng và phê duyệt từ host.' },
] as const
