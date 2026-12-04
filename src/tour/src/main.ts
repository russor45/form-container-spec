import './styles/tokens.css'
import './styles/tour.css'
import './styles/fcs-theme.css'
import '@form-container-spec/lit'
import { html, render } from 'lit'
import './components/index.ts'
import { lessons } from './lessons/index.ts'

render(html`<tour-shell .lessons=${lessons}></tour-shell>`, document.body)
