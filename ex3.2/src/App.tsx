import { useRef, useState } from 'react'
import analysisUrl from '../SKILLS_ANALYSIS.md?url&no-inline'
import matrixUrl from '../SKILL_EVIDENCE_MATRIX.md?url&no-inline'
import careerUrl from '../CAREER_READINESS.md?url&no-inline'
import { competencies, filterCompetencies, roadmap, statusLabels } from './evidence'
import type { StatusFilter } from './evidence'

const statuses = ['all', 'implemented', 'verified', 'planned', 'not-verified'] as const

export function App() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const search = useRef<HTMLInputElement>(null)
  const results = filterCompetencies(query, status)

  return (
    <>
      <a href="#content" className="skip">Đến nội dung chính</a>
      <header className="topbar">
        <div className="frame topbar-inner">
          <a className="brand" href="#content"><span className="brand-mark" aria-hidden="true">CC</span>Campus Connect</a>
          <nav aria-label="Điều hướng chính">
            <a href="#skills">Kỹ năng</a>
            <a href="#roadmap">Lộ trình</a>
            <a href="#resources">Tài liệu</a>
          </nav>
        </div>
      </header>

      <main id="content" className="frame" tabIndex={-1}>
        <section className="hero" aria-labelledby="portfolio-title">
          <div className="hero-copy">
            <p className="eyebrow">UIT · Web Application Development · Lab 6</p>
            <h1 id="portfolio-title" lang="en">Developer Skills<br className="desktop-break" /> Portfolio</h1>
            <p className="hero-summary">Khám phá các kỹ năng qua mã nguồn, kiểm thử và những bước cần thực hành tiếp.</p>
            <a className="hero-link" href="#skills">Xem bằng chứng kỹ năng <span aria-hidden="true">↓</span></a>
          </div>
          <div className="profile" aria-label="Hồ sơ sinh viên">
            <span className="monogram" aria-hidden="true">TP</span>
            <p className="profile-name">Thái Nguyễn Thanh Phú</p>
            <p className="profile-meta">Sinh viên UIT · MSSV 24521364</p>
            <dl>
              <dt>Vị trí mục tiêu</dt>
              <dd>Web Developer Intern</dd>
              <dt>Hướng phát triển</dt>
              <dd>AI-oriented Web Developer</dd>
            </dl>
          </div>
        </section>

        <section id="skills" aria-labelledby="skills-heading">
          <div className="section-heading">
            <div>
              <h2 id="skills-heading">Năng lực kỹ thuật</h2>
              <p>Bằng chứng từ Ex0.1 đến Ex3.1.</p>
            </div>
            <a className="text-link" href={matrixUrl} download>Tải ma trận bằng chứng <span aria-hidden="true">↗</span></a>
          </div>

          <div className="toolbar">
            <fieldset className="filters">
              <legend>Trạng thái bằng chứng</legend>
              <div className="choices">
                {statuses.map((value) => (
                  <label key={value} className="choice">
                    <input type="radio" name="status" value={value} checked={status === value}
                      onChange={() => setStatus(value)} />
                    <span lang={value === 'all' ? 'vi' : 'en'}>{value === 'all' ? 'Tất cả' : statusLabels[value]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="search">
              Tìm kỹ năng hoặc Exercise
              <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                placeholder="Ví dụ: SSE, Ex2.1…" />
            </label>
          </div>
          <p className="result-count" role="status">
            Hiển thị {results.length}/{competencies.length} nhóm kỹ năng
          </p>

          {results.length ? (
            <div className="cards">
              {results.map((group) => (
                <article className="card" key={group.id} aria-labelledby={`skill-${group.id}`}>
                  <header className="card-header">
                    <h3 id={`skill-${group.id}`} lang="en">{group.title}</h3>
                    <p>{group.summary}</p>
                    <ul className="exercise-list" aria-label="Exercise liên quan">
                      {group.exercises.map((exercise) => <li key={exercise}>{exercise}</li>)}
                    </ul>
                  </header>
                  <ul className="evidence-list" aria-label="Bằng chứng">
                    {group.evidence.map((entry) => (
                      <li key={entry.id}>
                        <div className="evidence-title">
                          <h4>{entry.title}</h4>
                          <span className={`status status--${entry.status}`} lang="en">{statusLabels[entry.status]}</span>
                        </div>
                        <p>{entry.detail}</p>
                        <code aria-label={`Đường dẫn repository: ${entry.reference}`}>{entry.reference}</code>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty">
              <p>Không tìm thấy bằng chứng phù hợp.</p>
              <button onClick={() => { setQuery(''); setStatus('all'); search.current?.focus() }} type="button">Xóa bộ lọc</button>
            </div>
          )}
        </section>

        <section id="roadmap" aria-labelledby="roadmap-heading">
          <div className="section-heading">
            <div><h2 id="roadmap-heading">Lộ trình học tập</h2><p>Bốn giai đoạn thực hành trong tám tuần.</p></div>
          </div>
          <ol className="roadmap">
            {roadmap.map((phase) => (
              <li key={phase.weeks}>
                <p className="phase-period">{phase.weeks}</p>
                <h3 lang="en">{phase.title}</h3>
                <p>{phase.detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="resources" id="resources" aria-labelledby="resources-heading">
          <h2 id="resources-heading">Tài liệu phân tích</h2>
          <ul>
            <li><a href={analysisUrl} download>Phân tích kỹ năng</a></li>
            <li><a href={matrixUrl} download>Ma trận bằng chứng</a></li>
            <li><a href={careerUrl} download>Định hướng nghề nghiệp</a></li>
          </ul>
        </section>
      </main>
      <footer className="frame footer">Campus Connect · Lab 6 · Exercise 3.2</footer>
    </>
  )
}
