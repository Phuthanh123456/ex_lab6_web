import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

function App() {
  return (
    <>
      <header><p>Campus <strong>Connect</strong></p></header>
      <main>
        <h1>Campus Media Studio</h1>
        <p>The upload interface is still in development.</p>
      </main>
    </>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Missing React root element.')

createRoot(root).render(<StrictMode><App /></StrictMode>)
