import type { Post } from '../src/features/feed/postTypes'

export const demoPosts: Post[] = [
  {
    _id: 'library-study',
    author: { name: 'Library Study Group' },
    caption: 'Study session at the library this Thursday. Bring a topic to review or drop by to find a study partner.',
    media: { url: '/media/library-study.webp', alt: 'Open books on a group study table in the campus library' },
    createdAt: '2026-12-18T10:00:00.000Z',
  },
  {
    _id: 'campus-exchange',
    author: { name: 'Campus Exchange Club' },
    caption: 'The student book swap is back next week. Bring a book you’ve finished and pick up something new to read.',
    createdAt: '2026-12-17T09:30:00.000Z',
  },
]
