import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './App.css'

const rootElement = document.getElementById('app')

if (!rootElement) {
  throw new Error('Không tìm th?y ph?n t? g?c d? mount ?ng d?ng React.')
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
