import './index.css'
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App_pretty_trigrams'

const container = document.getElementById('root')!
createRoot(container).render(<App />)